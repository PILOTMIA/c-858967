ALTER TABLE public.journal_accounts
  ADD COLUMN broker_server text CHECK (broker_server IS NULL OR char_length(broker_server) <= 120),
  ADD COLUMN broker_utc_offset_minutes integer CHECK (broker_utc_offset_minutes IS NULL OR broker_utc_offset_minutes BETWEEN -840 AND 840),
  ADD COLUMN last_sync_error text CHECK (last_sync_error IS NULL OR char_length(last_sync_error) <= 300),
  ADD COLUMN last_sync_error_at timestamptz;

ALTER TABLE public.journal_account_trades
  ADD COLUMN close_reason text CHECK (close_reason IS NULL OR close_reason IN ('stop', 'target', 'manual')),
  ADD COLUMN scaled_in boolean,
  ADD COLUMN original_stop numeric CHECK (original_stop IS NULL OR original_stop > 0),
  ADD COLUMN original_target numeric CHECK (original_target IS NULL OR original_target > 0),
  ADD COLUMN plan_stop numeric CHECK (plan_stop IS NULL OR (plan_stop > 0 AND plan_stop <= 1000000000)),
  ADD COLUMN plan_target numeric CHECK (plan_target IS NULL OR (plan_target > 0 AND plan_target <= 1000000000)),
  ADD COLUMN broker_deal_id text CHECK (broker_deal_id IS NULL OR char_length(broker_deal_id) <= 100),
  ADD COLUMN broker_position_id text CHECK (broker_position_id IS NULL OR char_length(broker_position_id) <= 100),
  ADD COLUMN source text CHECK (source IS NULL OR source IN ('ea_sync', 'csv_import')),
  ADD COLUMN replay_ready boolean NOT NULL DEFAULT false;
GRANT UPDATE (plan_stop, plan_target) ON public.journal_account_trades TO authenticated;

ALTER TABLE public.journal_balance_snapshots
  ADD COLUMN currency text CHECK (currency IS NULL OR currency ~ '^[A-Z]{3,6}$');

CREATE TABLE public.journal_trade_candles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trade_id uuid NOT NULL REFERENCES public.journal_account_trades(id) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES public.journal_accounts(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('life', 'context')),
  timeframe text NOT NULL CHECK (timeframe ~ '^(M[0-9]{1,2}|H[0-9]{1,2}|D1|W1|MN1)$'),
  candles jsonb NOT NULL CHECK (jsonb_typeof(candles) = 'array'),
  candle_count integer NOT NULL CHECK (candle_count BETWEEN 0 AND 6000),
  before_count integer NOT NULL DEFAULT 0 CHECK (before_count >= 0),
  after_count integer NOT NULL DEFAULT 0 CHECK (after_count >= 0),
  complete boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (trade_id, kind)
);
CREATE INDEX journal_trade_candles_account_idx ON public.journal_trade_candles (account_id);
GRANT SELECT ON public.journal_trade_candles TO authenticated;
GRANT ALL ON public.journal_trade_candles TO service_role;
ALTER TABLE public.journal_trade_candles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read own trade candles" ON public.journal_trade_candles FOR SELECT TO authenticated
  USING (account_id IN (SELECT id FROM public.journal_accounts WHERE user_id = (select auth.uid())));

CREATE TABLE public.journal_cash_operations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES public.journal_accounts(id) ON DELETE CASCADE,
  ticket text NOT NULL CHECK (char_length(ticket) BETWEEN 1 AND 100),
  type text NOT NULL CHECK (type IN ('deposit', 'withdrawal')),
  amount numeric NOT NULL CHECK (amount >= 0),
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3,6}$'),
  occurred_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (account_id, ticket)
);
CREATE INDEX journal_cash_operations_account_time_idx ON public.journal_cash_operations (account_id, occurred_at DESC);
GRANT SELECT ON public.journal_cash_operations TO authenticated;
GRANT ALL ON public.journal_cash_operations TO service_role;
ALTER TABLE public.journal_cash_operations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read own cash operations" ON public.journal_cash_operations FOR SELECT TO authenticated
  USING (account_id IN (SELECT id FROM public.journal_accounts WHERE user_id = (select auth.uid())));

CREATE TABLE public.app_settings (
  key text PRIMARY KEY CHECK (char_length(key) BETWEEN 1 AND 80),
  value jsonb NOT NULL,
  description text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.app_settings TO service_role;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.app_settings IS 'Server-only settings. No client policies: read by edge functions with the service role.';
INSERT INTO public.app_settings (key, value, description) VALUES
  ('replay_context_before', '100'::jsonb, 'Context candles the publisher saves before entry (1-300).'),
  ('replay_context_after', '20'::jsonb, 'Context candles the publisher saves after exit (1-300). Applies to trades synced after the change.');

CREATE TYPE public.app_role AS ENUM ('admin', 'member');
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE roles && array['public', 'anon']::name[] AND concat(qual, ' ', with_check) ~ '(^|[^A-Za-z0-9_.]|public\.)has_role\(') THEN
    RAISE EXCEPTION 'a policy that calls has_role still applies to anon: add to authenticated before this revoke';
  END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.grant_owner_admin_role()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  -- Never block sign-up or email confirmation if the role grant fails.
  BEGIN
    IF NEW.email_confirmed_at IS NOT NULL AND lower(NEW.email) = 'meninactionllc@gmail.com' THEN
      INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin')
      ON CONFLICT (user_id, role) DO NOTHING;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'owner role grant skipped: %', SQLERRM;
  END;
  RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.grant_owner_admin_role() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER on_auth_user_confirmed_owner_role
  AFTER INSERT OR UPDATE OF email_confirmed_at ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.grant_owner_admin_role();
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'::public.app_role FROM auth.users
WHERE lower(email) = 'meninactionllc@gmail.com' AND email_confirmed_at IS NOT NULL
ON CONFLICT (user_id, role) DO NOTHING;

CREATE TABLE public.owner_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL,
  action text NOT NULL CHECK (char_length(action) BETWEEN 1 AND 120),
  target_user_id uuid,
  target_account_id uuid,
  details jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(details) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX owner_audit_logs_created_idx ON public.owner_audit_logs (created_at DESC);
GRANT SELECT ON public.owner_audit_logs TO authenticated;
GRANT SELECT, INSERT ON public.owner_audit_logs TO service_role;
ALTER TABLE public.owner_audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read the audit log" ON public.owner_audit_logs FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE OR REPLACE FUNCTION public.owner_audit_logs_immutable()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  RAISE EXCEPTION 'Audit log entries cannot be changed or removed';
END; $$;
CREATE TRIGGER owner_audit_logs_no_change BEFORE UPDATE OR DELETE ON public.owner_audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.owner_audit_logs_immutable();

CREATE OR REPLACE FUNCTION public.ingest_journal_sync(
  _account_id uuid,
  _balance numeric,
  _equity numeric,
  _synced_at timestamptz,
  _trades jsonb,
  _cash jsonb,
  _meta jsonb
) RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _count integer;
  _currency text;
  _snapshot_currency text := NULLIF(upper(COALESCE(_meta ->> 'currency', '')), '');
BEGIN
  SELECT currency INTO _currency FROM public.journal_accounts WHERE id = _account_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Connected account not found';
  END IF;

  WITH incoming AS (
    INSERT INTO public.journal_account_trades AS t (
      account_id, ticket, symbol, direction, volume, open_time, close_time,
      open_price, close_price, sl, tp, profit, commission, swap, magic_number, comment,
      close_reason, scaled_in, original_stop, original_target, broker_deal_id, broker_position_id, source, updated_at
    )
    SELECT
      _account_id, ticket, symbol, direction, volume, open_time, close_time,
      open_price, close_price, sl, tp, profit, commission, swap, magic_number, comment,
      close_reason, scaled_in, original_stop, original_target, broker_deal_id, broker_position_id, source, _synced_at
    FROM jsonb_to_recordset(COALESCE(_trades, '[]'::jsonb)) AS x(
      ticket text, symbol text, direction text, volume numeric,
      open_time timestamptz, close_time timestamptz, open_price numeric,
      close_price numeric, sl numeric, tp numeric, profit numeric,
      commission numeric, swap numeric, magic_number text, comment text,
      close_reason text, scaled_in boolean, original_stop numeric, original_target numeric,
      broker_deal_id text, broker_position_id text, source text
    )
    ON CONFLICT (account_id, ticket) DO UPDATE SET
      symbol = EXCLUDED.symbol,
      direction = EXCLUDED.direction,
      volume = EXCLUDED.volume,
      open_time = EXCLUDED.open_time,
      close_time = EXCLUDED.close_time,
      open_price = EXCLUDED.open_price,
      close_price = EXCLUDED.close_price,
      sl = EXCLUDED.sl,
      tp = EXCLUDED.tp,
      profit = EXCLUDED.profit,
      commission = EXCLUDED.commission,
      swap = EXCLUDED.swap,
      magic_number = EXCLUDED.magic_number,
      comment = EXCLUDED.comment,
      -- A later import without these details (for example a CSV) keeps what the publisher reported.
      close_reason = COALESCE(EXCLUDED.close_reason, t.close_reason),
      scaled_in = COALESCE(EXCLUDED.scaled_in, t.scaled_in),
      original_stop = COALESCE(EXCLUDED.original_stop, t.original_stop),
      original_target = COALESCE(EXCLUDED.original_target, t.original_target),
      broker_deal_id = COALESCE(EXCLUDED.broker_deal_id, t.broker_deal_id),
      broker_position_id = COALESCE(EXCLUDED.broker_position_id, t.broker_position_id),
      source = COALESCE(t.source, EXCLUDED.source),
      updated_at = EXCLUDED.updated_at
    RETURNING id
  )
  SELECT count(*) INTO _count FROM incoming;

  INSERT INTO public.journal_cash_operations (account_id, ticket, type, amount, currency, occurred_at)
  SELECT _account_id, ticket, type, amount, COALESCE(_snapshot_currency, _currency), occurred_at
  FROM jsonb_to_recordset(COALESCE(_cash, '[]'::jsonb)) AS x(ticket text, type text, amount numeric, occurred_at timestamptz)
  ON CONFLICT (account_id, ticket) DO UPDATE SET
    type = EXCLUDED.type, amount = EXCLUDED.amount, currency = EXCLUDED.currency, occurred_at = EXCLUDED.occurred_at;

  INSERT INTO public.journal_balance_snapshots (account_id, balance, equity, synced_at, currency)
  VALUES (_account_id, _balance, _equity, _synced_at, _snapshot_currency)
  ON CONFLICT (account_id, synced_at) DO UPDATE SET balance = EXCLUDED.balance, equity = EXCLUDED.equity, currency = EXCLUDED.currency;

  UPDATE public.journal_accounts SET
    last_synced_at = _synced_at,
    updated_at = _synced_at,
    broker_server = COALESCE(NULLIF(left(COALESCE(_meta ->> 'server', ''), 120), ''), broker_server),
    broker_utc_offset_minutes = COALESCE((_meta ->> 'broker_utc_offset_minutes')::integer, broker_utc_offset_minutes),
    last_sync_error = NULL,
    last_sync_error_at = NULL
  WHERE id = _account_id;
  RETURN _count;
END;
$$;
REVOKE ALL ON FUNCTION public.ingest_journal_sync(uuid, numeric, numeric, timestamptz, jsonb, jsonb, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ingest_journal_sync(uuid, numeric, numeric, timestamptz, jsonb, jsonb, jsonb) TO service_role;

CREATE OR REPLACE FUNCTION public.ingest_journal_candles(_account_id uuid, _sets jsonb)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _count integer;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.journal_accounts WHERE id = _account_id) THEN
    RAISE EXCEPTION 'Connected account not found';
  END IF;

  WITH incoming AS (
    SELECT t.id AS trade_id, x.kind, x.timeframe, x.candles, x.before_count, x.after_count, x.complete
    FROM jsonb_to_recordset(COALESCE(_sets, '[]'::jsonb)) AS x(
      ticket text, kind text, timeframe text, candles jsonb, before_count integer, after_count integer, complete boolean
    )
    JOIN public.journal_account_trades t ON t.account_id = _account_id AND t.ticket = x.ticket
  ), saved AS (
    INSERT INTO public.journal_trade_candles AS c (
      trade_id, account_id, kind, timeframe, candles, candle_count, before_count, after_count, complete, updated_at
    )
    SELECT trade_id, _account_id, kind, timeframe, candles, jsonb_array_length(candles),
      COALESCE(before_count, 0), COALESCE(after_count, 0), COALESCE(complete, true), now()
    FROM incoming
    ON CONFLICT (trade_id, kind) DO UPDATE SET
      timeframe = EXCLUDED.timeframe,
      candles = EXCLUDED.candles,
      candle_count = EXCLUDED.candle_count,
      before_count = EXCLUDED.before_count,
      after_count = EXCLUDED.after_count,
      complete = EXCLUDED.complete,
      updated_at = EXCLUDED.updated_at
    -- A finished set is never replaced by an earlier, unfinished one.
    WHERE (NOT c.complete) OR EXCLUDED.complete
    RETURNING trade_id, kind
  ), marked AS (
    UPDATE public.journal_account_trades SET replay_ready = true
    WHERE id IN (SELECT trade_id FROM saved WHERE kind = 'life') AND NOT replay_ready
    RETURNING 1
  )
  SELECT count(*) INTO _count FROM saved;
  RETURN _count;
END;
$$;
REVOKE ALL ON FUNCTION public.ingest_journal_candles(uuid, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ingest_journal_candles(uuid, jsonb) TO service_role;