import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TrendingUp, TrendingDown, Minus, Calendar, AlertCircle, FileText, ExternalLink, ChevronDown, ChevronUp } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { CENTRAL_BANK_VERIFIED_AS_OF, VERIFIED_CENTRAL_BANKS, type PolicyBias } from "@/lib/centralBankData";

interface MeetingMinutes {
  date: string;
  title: string;
  summary: string;
  keyTakeaways: string[];
  link: string;
  tone: 'hawkish' | 'dovish' | 'neutral';
}

interface CentralBankData {
  country: string;
  currency: string;
  centralBank: string;
  currentRate: number;
  website: string;
  lastUpdate: string;
  nextMeeting: string | null;
  nextMeetingNote?: string;
  rateLabel: string;
  calendarUrl: string;
  bias: PolicyBias;
  guidance: string;
  recentChanges: Array<{ date: string; change: number; rate: number }>;
  seasonality: {
    q1: 'bullish' | 'bearish' | 'neutral';
    q2: 'bullish' | 'bearish' | 'neutral';
    q3: 'bullish' | 'bearish' | 'neutral';
    q4: 'bullish' | 'bearish' | 'neutral';
  };
  latestMinutes: MeetingMinutes;
}

const SEASONALITY: Record<string, CentralBankData["seasonality"]> = {
  USD: { q1: 'neutral', q2: 'neutral', q3: 'bearish', q4: 'neutral' },
  GBP: { q1: 'bearish', q2: 'bearish', q3: 'neutral', q4: 'bullish' },
  EUR: { q1: 'bearish', q2: 'bearish', q3: 'neutral', q4: 'neutral' },
  AUD: { q1: 'neutral', q2: 'neutral', q3: 'bearish', q4: 'bullish' },
  NZD: { q1: 'bullish', q2: 'neutral', q3: 'bearish', q4: 'neutral' },
  CAD: { q1: 'neutral', q2: 'bearish', q3: 'bearish', q4: 'neutral' },
  CHF: { q1: 'neutral', q2: 'neutral', q3: 'bearish', q4: 'bullish' },
  JPY: { q1: 'bullish', q2: 'neutral', q3: 'bullish', q4: 'neutral' },
};

const fetchCentralBankData = async (): Promise<CentralBankData[]> =>
  VERIFIED_CENTRAL_BANKS.map((b) => ({
    ...b,
    website: b.decisionsUrl,
    lastUpdate: b.latest.date,
    seasonality: SEASONALITY[b.currency] ?? { q1: 'neutral', q2: 'neutral', q3: 'neutral', q4: 'neutral' },
    latestMinutes: {
      date: b.latest.date,
      title: b.latest.title,
      summary: b.guidance + (b.latest.vote ? ` Vote: ${b.latest.vote}.` : ''),
      keyTakeaways: b.latest.keyPoints,
      link: b.latest.link,
      tone: b.latest.tone,
    },
  }));

const getTrendIcon = (direction: 'up' | 'down' | 'hold') => {
  switch (direction) {
    case 'up': return <TrendingUp className="h-4 w-4 text-green-400" />;
    case 'down': return <TrendingDown className="h-4 w-4 text-red-400" />;
    case 'hold': return <Minus className="h-4 w-4 text-yellow-400" />;
  }
};

const getSeasonalityColor = (sentiment: 'bullish' | 'bearish' | 'neutral') => {
  switch (sentiment) {
    case 'bullish': return 'text-green-400';
    case 'bearish': return 'text-red-400';
    case 'neutral': return 'text-yellow-400';
  }
};

const getToneBadge = (tone: 'hawkish' | 'dovish' | 'neutral') => {
  switch (tone) {
    case 'hawkish': return <Badge className="bg-green-900/50 text-green-400 border-green-700">HAWKISH</Badge>;
    case 'dovish': return <Badge className="bg-red-900/50 text-red-400 border-red-700">DOVISH</Badge>;
    case 'neutral': return <Badge className="bg-yellow-900/50 text-yellow-400 border-yellow-700">NEUTRAL</Badge>;
  }
};

const CentralBankRates = () => {
  const [selectedBank, setSelectedBank] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'rates' | 'minutes'>('rates');
  const [expandedMinutes, setExpandedMinutes] = useState<string | null>(null);

  const { data: bankData, isLoading, error } = useQuery({
    queryKey: ['centralBankRates'],
    queryFn: fetchCentralBankData,
    staleTime: 1000 * 60 * 60 * 24 * 90,
    refetchInterval: 1000 * 60 * 60 * 24 * 90,
  });

  const sortedData = bankData?.slice().sort((a, b) => b.currentRate - a.currentRate);
  const filteredData = selectedBank === 'all' 
    ? sortedData 
    : sortedData?.filter(bank => bank.currency === selectedBank);

  if (isLoading) {
    return (
      <Card className="bg-card border-border text-card-foreground">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-blue-400" />
            Central Bank Policy Rates
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-48 bg-muted" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="bg-card border-border text-card-foreground">
        <CardContent className="flex items-center justify-center p-8">
          <div className="text-center">
            <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <p className="text-destructive">Failed to load central bank data</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-card border-border text-card-foreground">
      <CardHeader>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <CardTitle className="flex items-center gap-2 font-extrabold text-xl">
              <Calendar className="h-5 w-5 text-blue-400" />
              Central Bank Policy Rates
            </CardTitle>
            <p className="text-sm text-muted-foreground font-medium mt-1 flex items-center gap-2">
              Verified against each bank's official website on {new Date(`${CENTRAL_BANK_VERIFIED_AS_OF}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}. Not a forecast.
            </p>
          </div>
          <div className="flex gap-2">
            <Select value={selectedBank} onValueChange={setSelectedBank}>
              <SelectTrigger className="w-32 bg-card border-border text-foreground">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-card border-border text-foreground z-50">
                <SelectItem value="all">All Banks</SelectItem>
                <SelectItem value="USD">USD (Fed)</SelectItem>
                <SelectItem value="EUR">EUR (ECB)</SelectItem>
                <SelectItem value="GBP">GBP (BoE)</SelectItem>
                <SelectItem value="JPY">JPY (BoJ)</SelectItem>
                <SelectItem value="CAD">CAD (BoC)</SelectItem>
                <SelectItem value="AUD">AUD (RBA)</SelectItem>
                <SelectItem value="NZD">NZD (RBNZ)</SelectItem>
                <SelectItem value="CHF">CHF (SNB)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {/* Main tabs: Rates vs Meeting Minutes */}
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'rates' | 'minutes')} className="mb-6">
          <TabsList className="bg-muted border-border">
            <TabsTrigger value="rates" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">
              <TrendingUp className="h-4 w-4 mr-1" /> Policy Rates
            </TabsTrigger>
            <TabsTrigger value="minutes" className="data-[state=active]:bg-purple-600 data-[state=active]:text-white">
              <FileText className="h-4 w-4 mr-1" /> Meeting Minutes
            </TabsTrigger>
          </TabsList>

          <TabsContent value="rates">

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredData?.map((bank) => (
                <Card key={bank.currency} className="bg-muted/50 border-border hover:border-blue-500 transition-colors">
                  <CardHeader className="pb-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <a href={bank.website} target="_blank" rel="noopener noreferrer"
                          className="font-bold text-lg text-foreground hover:text-blue-400 transition-colors">
                          {bank.currency}
                        </a>
                        <a href={bank.website} target="_blank" rel="noopener noreferrer"
                          className="text-sm text-muted-foreground hover:text-blue-400 transition-colors block">
                          {bank.centralBank}
                        </a>
                      </div>
                      <Badge variant="outline" className="border-blue-500 text-blue-400">
                        {bank.currentRate}%
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {(() => {
                      const lastMove = bank.recentChanges.find(c => c.change !== 0);
                      const priorRate = lastMove ? +(lastMove.rate - lastMove.change).toFixed(2) : bank.currentRate;
                      const delta = +(bank.currentRate - priorRate).toFixed(2);
                      return (
                        <div className="grid grid-cols-2 gap-2">
                          <div className="rounded-lg border border-border bg-background/60 p-3">
                            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Current</p>
                            <p className="text-lg font-bold text-foreground">{bank.currentRate}%</p>
                          </div>
                          <div className="rounded-lg border border-border bg-background/60 p-3">
                            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Prior</p>
                            <div className="flex items-baseline gap-1.5">
                              <p className="text-lg font-bold text-muted-foreground line-through decoration-1">{priorRate}%</p>
                              <span className={`text-[11px] font-semibold ${delta > 0 ? 'text-green-400' : delta < 0 ? 'text-red-400' : 'text-yellow-400'}`}>
                                {delta > 0 ? '▲ +' : delta < 0 ? '▼ ' : '● '}{delta !== 0 ? `${delta}%` : 'no change'}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Next Meeting:</span>
                      <span className="text-foreground text-right">{bank.nextMeeting ? new Date(`${bank.nextMeeting}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : (bank.nextMeetingNote ?? 'See official calendar')}</span>
                    </div>


                    <div className="border-t border-border pt-3">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-muted-foreground">Official stance</span>
                        <Badge variant="secondary" className="capitalize">{bank.bias}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">{bank.rateLabel}. {bank.guidance}</p>
                    </div>

                    <div className="border-t border-border pt-3">
                      <h4 className="text-sm font-medium text-muted-foreground mb-2">Seasonal Bias</h4>
                      <div className="grid grid-cols-4 gap-1 text-xs">
                        {(['q1', 'q2', 'q3', 'q4'] as const).map(q => (
                          <div key={q} className="text-center">
                            <div className="text-muted-foreground">{q.toUpperCase()}</div>
                            <div className={getSeasonalityColor(bank.seasonality[q])}>
                              {bank.seasonality[q].toUpperCase()}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="border-t border-border pt-3">
                      <h4 className="text-sm font-medium text-muted-foreground mb-2">Rate History</h4>
                      <div className="space-y-1">
                        {bank.recentChanges.map((change, index) => (
                          <div key={index} className="flex justify-between text-xs">
                            <span className="text-muted-foreground">{new Date(change.date).toLocaleDateString()}</span>
                            <span className={change.change > 0 ? 'text-green-400' : change.change < 0 ? 'text-red-400' : 'text-yellow-400'}>
                              {change.change > 0 ? '+' : ''}{change.change}% → {change.rate}%
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>


                    <div className="border-t border-border pt-3 flex flex-wrap gap-3 text-xs">
                      <a href={bank.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-blue-400 hover:underline">
                        Official decisions <ExternalLink className="h-3 w-3" />
                      </a>
                      <a href={bank.calendarUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-blue-400 hover:underline">
                        Meeting calendar <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="minutes">
            <div className="space-y-4">
              <div className="p-4 bg-purple-900/20 border border-purple-700/50 rounded-lg">
                <h3 className="text-lg font-bold text-foreground flex items-center gap-2 mb-1">
                  <FileText className="h-5 w-5 text-purple-400" />
                  Latest Central Bank Meeting Minutes & Statements
                </h3>
                <p className="text-sm text-muted-foreground">
                  Summaries of the most recent policy decisions with key takeaways for traders. Click any entry to expand details.
                </p>
              </div>

              {filteredData?.sort((a, b) => new Date(b.latestMinutes.date).getTime() - new Date(a.latestMinutes.date).getTime()).map((bank) => (
                <Card 
                  key={bank.currency} 
                  className={`bg-muted/50 border-border transition-all cursor-pointer hover:border-purple-500 ${expandedMinutes === bank.currency ? 'border-purple-500' : ''}`}
                  onClick={() => setExpandedMinutes(expandedMinutes === bank.currency ? null : bank.currency)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-purple-900/50 flex items-center justify-center text-purple-400 font-bold text-sm">
                          {bank.currency}
                        </div>
                        <div>
                          <h4 className="font-semibold text-foreground text-sm">{bank.latestMinutes.title}</h4>
                          <p className="text-xs text-muted-foreground">
                            {new Date(bank.latestMinutes.date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                            {' • '}{bank.centralBank}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {getToneBadge(bank.latestMinutes.tone)}
                        <Badge variant="outline" className="border-blue-500 text-blue-400">{bank.currentRate}%</Badge>
                        {expandedMinutes === bank.currency ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
                      </div>
                    </div>

                    {expandedMinutes === bank.currency && (
                      <div className="mt-4 space-y-4 animate-fade-in">
                        <div className="p-3 bg-background/50 rounded-lg border border-border">
                          <h5 className="text-sm font-semibold text-foreground mb-2">Summary</h5>
                          <p className="text-sm text-muted-foreground leading-relaxed">{bank.latestMinutes.summary}</p>
                        </div>

                        <div className="p-3 bg-background/50 rounded-lg border border-border">
                          <h5 className="text-sm font-semibold text-foreground mb-2">Key Takeaways</h5>
                          <ul className="space-y-1.5">
                            {bank.latestMinutes.keyTakeaways.map((takeaway, idx) => (
                              <li key={idx} className="text-sm text-muted-foreground flex items-start gap-2">
                                <span className="text-purple-400 mt-0.5">▸</span>
                                {takeaway}
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Calendar className="h-3 w-3" />
                            Next Meeting: {bank.nextMeeting ? new Date(`${bank.nextMeeting}T12:00:00`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : (bank.nextMeetingNote ?? 'See official calendar')}
                          </div>
                          <a 
                            href={bank.latestMinutes.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Button variant="outline" size="sm" className="text-xs gap-1">
                              <ExternalLink className="h-3 w-3" />
                              Read Full Minutes
                            </Button>
                          </a>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>

        {/* Strategy Guide */}
        <div className="mt-8 p-6 bg-gradient-to-r from-blue-900/20 to-purple-900/20 border border-blue-700/50 rounded-xl">
          <h3 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
            <AlertCircle className="h-6 w-6 text-blue-400" />
            Master Trading Strategy Guide
          </h3>
          <div className="grid md:grid-cols-2 gap-4 text-sm text-muted-foreground">
            <div className="space-y-2">
              <p><strong className="text-blue-400">Rate Differentials:</strong> Widening spreads = stronger carry trades. Track rate differential changes between currency pairs.</p>
              <p><strong className="text-blue-400">Forward Guidance:</strong> Central bank communication often signals policy shifts weeks ahead. Read meeting minutes carefully.</p>
            </div>
            <div className="space-y-2">
              <p><strong className="text-purple-400">Seasonal Patterns:</strong> Quarterly bias data reveals historical trends. Align positions with seasonal strength periods.</p>
              <p><strong className="text-purple-400">Meeting Volatility:</strong> Major swings occur around rate decisions. Manage position sizing and stops accordingly.</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default CentralBankRates;
