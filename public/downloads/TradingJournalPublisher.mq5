//+------------------------------------------------------------------+
//| TradingJournalPublisher.mq5                                      |
//| Sends closed trades + balance/equity to your journal endpoint.   |
//| Uses an API key only. Never needs the trading password.          |
//+------------------------------------------------------------------+
#property copyright "Trading Journal"
#property version   "1.01"
#property strict

input string   ApiKey         = "";                  // API key from your journal's Accounts page
input string   EndpointURL    = "";                  // Your ingest-trades edge function URL
input int      PublishSeconds = 60;                  // How often to publish
input datetime StartDate      = D'2020.01.01 00:00'; // Ignore trades before this date
input int      BatchSize      = 100;                 // Trades per request

string g_gv;   // global variable name that remembers last successful sync

//+------------------------------------------------------------------+
int OnInit()
  {
   if(StringLen(ApiKey) < 20 || StringFind(EndpointURL, "https://") != 0 || BatchSize < 1 || BatchSize > 1000)
     {
      Comment("Trading Journal: enter your connection key, an HTTPS EndpointURL, and BatchSize between 1 and 1000.");
      return(INIT_PARAMETERS_INCORRECT);
     }
   // Scope progress to this connection without storing any part of the key in the variable name.
   uint connectionHash = 2166136261;
   string scope = EndpointURL + ApiKey;
   for(int i = 0; i < StringLen(scope); i++)
      connectionHash = (connectionHash ^ (uint)StringGetCharacter(scope, i)) * 16777619;
   g_gv = "TJ_last_" + IntegerToString((long)AccountInfoInteger(ACCOUNT_LOGIN)) + "_" + IntegerToString((long)connectionHash);
   EventSetTimer(MathMax(PublishSeconds, 15));
   Publish();
   return(INIT_SUCCEEDED);
  }

void OnDeinit(const int reason)
  {
   EventKillTimer();
   Comment("");
  }

void OnTimer() { Publish(); }

//+------------------------------------------------------------------+
string JsonEscape(string s)
  {
   StringReplace(s, "\\", "\\\\");
   StringReplace(s, "\"", "\\\"");
   StringReplace(s, "\r", " ");
   StringReplace(s, "\n", " ");
   StringReplace(s, "\t", " ");
   return s;
  }

// Convert broker server time to approximate UTC ISO-8601
string IsoTime(datetime t)
  {
   datetime utc = t - (TimeCurrent() - TimeGMT());
   string s = TimeToString(utc, TIME_DATE | TIME_SECONDS);
   StringReplace(s, ".", "-");
   StringReplace(s, " ", "T");
   return s + "Z";
  }

bool IsPositionOpen(ulong pid)
  {
   for(int i = 0; i < PositionsTotal(); i++)
     {
      ulong tk = PositionGetTicket(i);
      if(tk == 0) continue;
      if((ulong)PositionGetInteger(POSITION_IDENTIFIER) == pid) return true;
     }
   return false;
  }

//+------------------------------------------------------------------+
// Build the JSON object for one fully closed position
bool BuildTrade(ulong pid, string &json)
  {
   if(!HistorySelectByPosition(pid)) return false;

   int n = HistoryDealsTotal();
   string symbol = "", comment = "", type = "buy";
   long   magic = 0;
   double volume = 0, openPrice = 0, closePrice = 0;
   double entryValue = 0, exitValue = 0, exitVolume = 0;
   double profit = 0, commission = 0, swap = 0, sl = 0, tp = 0;
   datetime openTime = 0, closeTime = 0;
   bool hasIn = false, hasOut = false;

   for(int i = 0; i < n; i++)
     {
      ulong  t     = HistoryDealGetTicket(i);
      long   dtype = HistoryDealGetInteger(t, DEAL_TYPE);
      long   entry = HistoryDealGetInteger(t, DEAL_ENTRY);
      if(dtype != DEAL_TYPE_BUY && dtype != DEAL_TYPE_SELL) continue;

      // Reversals mix two directions in one position ID; do not report misleading aggregates.
      if(entry == DEAL_ENTRY_INOUT)
        {
         Comment("Trading Journal: reversal history requires CSV import; sync paused.");
         return false;
        }
      datetime dt = (datetime)HistoryDealGetInteger(t, DEAL_TIME);
      profit     += HistoryDealGetDouble(t, DEAL_PROFIT);
      commission += HistoryDealGetDouble(t, DEAL_COMMISSION) + HistoryDealGetDouble(t, DEAL_FEE);
      swap       += HistoryDealGetDouble(t, DEAL_SWAP);

      if(entry == DEAL_ENTRY_IN)
        {
         if(!hasIn)
           {
            hasIn     = true;
            openTime  = dt;
            openPrice = HistoryDealGetDouble(t, DEAL_PRICE);
            type      = (dtype == DEAL_TYPE_BUY) ? "buy" : "sell";
            symbol    = HistoryDealGetString(t, DEAL_SYMBOL);
            magic     = HistoryDealGetInteger(t, DEAL_MAGIC);
            comment   = HistoryDealGetString(t, DEAL_COMMENT);
           }
         double dealVolume = HistoryDealGetDouble(t, DEAL_VOLUME);
         volume += dealVolume;
         entryValue += dealVolume * HistoryDealGetDouble(t, DEAL_PRICE);
        }
      else if(entry == DEAL_ENTRY_OUT || entry == DEAL_ENTRY_OUT_BY)
        {
         hasOut = true;
         double dealVolume = HistoryDealGetDouble(t, DEAL_VOLUME);
         exitVolume += dealVolume;
         exitValue += dealVolume * HistoryDealGetDouble(t, DEAL_PRICE);
         if(dt >= closeTime)
           {
            closeTime  = dt;
            closePrice = HistoryDealGetDouble(t, DEAL_PRICE);
            sl         = HistoryDealGetDouble(t, DEAL_SL);
            tp         = HistoryDealGetDouble(t, DEAL_TP);
            if(symbol == "") symbol = HistoryDealGetString(t, DEAL_SYMBOL);
           }
        }
     }

   if(!hasIn || !hasOut || volume <= 0 || exitVolume <= 0 || MathAbs(volume - exitVolume) > 0.0000001)
     {
      Comment("Trading Journal: incomplete position history; sync paused. Use CSV import or load full history.");
      return false;
     }
   openPrice = entryValue / volume;
   closePrice = exitValue / exitVolume;

   int digits = (int)SymbolInfoInteger(symbol, SYMBOL_DIGITS);
   if(digits <= 0) digits = 5;

   json = "{"
          "\"ticket\":\""       + IntegerToString((long)pid) + "\","
          "\"symbol\":\""       + JsonEscape(symbol) + "\","
          "\"type\":\""         + type + "\","
          "\"volume\":"         + DoubleToString(volume, 8) + ","
          "\"open_time\":\""    + IsoTime(openTime) + "\","
          "\"close_time\":\""   + IsoTime(closeTime) + "\","
          "\"open_price\":"     + DoubleToString(openPrice, digits) + ","
          "\"close_price\":"    + DoubleToString(closePrice, digits) + ","
          "\"sl\":"             + DoubleToString(sl, digits) + ","
          "\"tp\":"             + DoubleToString(tp, digits) + ","
          "\"profit\":"         + DoubleToString(profit, 2) + ","
          "\"commission\":"     + DoubleToString(commission, 2) + ","
          "\"swap\":"           + DoubleToString(swap, 2) + ","
          "\"magic_number\":"   + IntegerToString(magic) + ","
          "\"comment\":\""      + JsonEscape(comment) + "\""
          "}";
   return true;
  }

//+------------------------------------------------------------------+
bool SendBatch(string &trades[], int from, int to)
  {
   string body = "{\"api_key\":\"" + JsonEscape(ApiKey) + "\","
                 "\"balance\":" + DoubleToString(AccountInfoDouble(ACCOUNT_BALANCE), 2) + ","
                 "\"equity\":"  + DoubleToString(AccountInfoDouble(ACCOUNT_EQUITY), 2) + ","
                 "\"trades\":[";
   for(int i = from; i < to; i++)
     {
      if(i > from) body += ",";
      body += trades[i];
     }
   body += "]}";

   char data[], result[];
   int size = StringToCharArray(body, data, 0, WHOLE_ARRAY, CP_UTF8);
   if(size > 0) ArrayResize(data, size - 1); // Strip the terminating null, preserve all UTF-8 bytes.

   string headers = "Content-Type: application/json\r\n";
   string resHeaders;
   ResetLastError();
   int code = WebRequest("POST", EndpointURL, headers, 15000, data, result, resHeaders);

   if(code == -1)
     {
      Comment("Trading Journal: WebRequest failed (error ", GetLastError(),
              "). Add the endpoint URL under Tools > Options > Expert Advisors > Allow WebRequest.");
      return false;
     }
   if(code < 200 || code >= 300)
     {
      // Do not display response bodies or connection keys in terminal diagnostics.
      Comment("Trading Journal: sync rejected (HTTP ", code, "). Check your connection settings and retry.");
      return false;
     }
   return true;
  }

//+------------------------------------------------------------------+
void Publish()
  {
   datetime now  = TimeCurrent();
   datetime from = StartDate;
   if(GlobalVariableCheck(g_gv))
      from = (datetime)MathMax((double)StartDate, GlobalVariableGet(g_gv) - 86400.0); // 1 day overlap, upsert handles dupes

   if(!HistorySelect(from, now + 86400))
     {
      Comment("Trading Journal: could not load history.");
      return;
     }

   // Pass 1: find positions that have a closing deal in range
   ulong pids[];
   int total = HistoryDealsTotal();
   for(int i = 0; i < total; i++)
     {
      ulong t = HistoryDealGetTicket(i);
      long dtype = HistoryDealGetInteger(t, DEAL_TYPE);
      long entry = HistoryDealGetInteger(t, DEAL_ENTRY);
      if(dtype != DEAL_TYPE_BUY && dtype != DEAL_TYPE_SELL) continue;
      if(entry != DEAL_ENTRY_OUT && entry != DEAL_ENTRY_INOUT && entry != DEAL_ENTRY_OUT_BY) continue;

      ulong pid = (ulong)HistoryDealGetInteger(t, DEAL_POSITION_ID);
      bool found = false;
      for(int k = 0; k < ArraySize(pids); k++)
         if(pids[k] == pid) { found = true; break; }
      if(!found)
        {
         ArrayResize(pids, ArraySize(pids) + 1);
         pids[ArraySize(pids) - 1] = pid;
        }
     }

   // Pass 2: build trades (skips positions still partly open)
   string trades[];
   for(int k = 0; k < ArraySize(pids); k++)
     {
      if(IsPositionOpen(pids[k])) continue;
      string js;
      if(!BuildTrade(pids[k], js)) return; // Never advance the cursor after an incomplete trade.
      {
         ArrayResize(trades, ArraySize(trades) + 1);
         trades[ArraySize(trades) - 1] = js;
        }
     }

   // Send in batches. Always send at least once so balance/equity updates.
   int count = ArraySize(trades);
   bool ok = true;
   if(count == 0)
      ok = SendBatch(trades, 0, 0);
   else
      for(int s = 0; s < count && ok; s += BatchSize)
         ok = SendBatch(trades, s, MathMin(s + BatchSize, count));

   if(ok)
     {
      GlobalVariableSet(g_gv, (double)now);
      Comment("Trading Journal: connected. Last sync ", TimeToString(now, TIME_DATE | TIME_SECONDS),
              " | trades sent: ", count);
     }
  }
//+------------------------------------------------------------------+