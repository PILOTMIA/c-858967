CREATE TABLE public.journal_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  nickname text NOT NULL CHECK (char_length(nickname) BETWEEN 1 AND 80),
  platform text NOT NULL CHECK (platform IN ('MT4', 'MT5')),
  broker_name text NOT NULL CHECK (char_length(broker_name) BETWEEN 1 AND 120),
  account_number text NOT NULL CHECK (char_length(account_number) BETWEEN 1 AND 80),
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  api_key_hash text NOT NULL UNIQUE CHECK (char_length(api_key_hash) = 64),
  last_synced_at timestamptz,
  share_enabled boolean NOT NULL DEFAULT false,
  share_token uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.journal_accounts TO authenticated;
GRANT ALL ON public.journal_accounts TO service_role;
ALTER TABLE public.journal_accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read own connected accounts" ON public.journal_accounts FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Members create own connected accounts" ON public.journal_accounts FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Members update own connected accounts" ON public.journal_accounts FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Members delete own connected accounts" ON public.journal_accounts FOR DELETE TO authenticated USING (user_id = (select auth.uid()));
CREATE INDEX journal_accounts_user_created_idx ON public.journal_accounts (user_id, created_at DESC);

CREATE TABLE public.journal_account_trades (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES public.journal_accounts(id) ON DELETE CASCADE,
  ticket text NOT NULL CHECK (char_length(ticket) BETWEEN 1 AND 100),
  symbol text NOT NULL CHECK (char_length(symbol) BETWEEN 1 AND 40),
  direction text NOT NULL CHECK (direction IN ('long', 'short')),
  volume numeric NOT NULL CHECK (volume > 0),
  open_time timestamptz NOT NULL,
  close_time timestamptz NOT NULL,
  open_price numeric NOT NULL CHECK (open_price >= 0),
  close_price numeric NOT NULL CHECK (close_price >= 0),
  sl numeric,
  tp numeric,
  profit numeric NOT NULL DEFAULT 0,
  commission numeric NOT NULL DEFAULT 0,
  swap numeric NOT NULL DEFAULT 0,
  magic_number text NOT NULL DEFAULT '',
  comment text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '' CHECK (char_length(notes) <= 5000),
  tags text[] NOT NULL DEFAULT '{}' CHECK (cardinality(tags) <= 20),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (account_id, ticket),
  CHECK (close_time >= open_time)
);
GRANT SELECT ON public.journal_account_trades TO authenticated;
GRANT UPDATE (notes, tags) ON public.journal_account_trades TO authenticated;
GRANT ALL ON public.journal_account_trades TO service_role;
ALTER TABLE public.journal_account_trades ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read own account trades" ON public.journal_account_trades FOR SELECT TO authenticated USING (account_id IN (SELECT id FROM public.journal_accounts WHERE user_id = (select auth.uid())));
CREATE POLICY "Members annotate own account trades" ON public.journal_account_trades FOR UPDATE TO authenticated USING (account_id IN (SELECT id FROM public.journal_accounts WHERE user_id = (select auth.uid()))) WITH CHECK (account_id IN (SELECT id FROM public.journal_accounts WHERE user_id = (select auth.uid())));
CREATE INDEX journal_account_trades_account_close_idx ON public.journal_account_trades (account_id, close_time DESC);
CREATE INDEX journal_account_trades_symbol_idx ON public.journal_account_trades (symbol);

CREATE TABLE public.journal_balance_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES public.journal_accounts(id) ON DELETE CASCADE,
  balance numeric NOT NULL,
  equity numeric NOT NULL,
  synced_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (account_id, synced_at)
);
GRANT SELECT ON public.journal_balance_snapshots TO authenticated;
GRANT ALL ON public.journal_balance_snapshots TO service_role;
ALTER TABLE public.journal_balance_snapshots ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read own balance snapshots" ON public.journal_balance_snapshots FOR SELECT TO authenticated USING (account_id IN (SELECT id FROM public.journal_accounts WHERE user_id = (select auth.uid())));
CREATE INDEX journal_balance_snapshots_account_time_idx ON public.journal_balance_snapshots (account_id, synced_at);