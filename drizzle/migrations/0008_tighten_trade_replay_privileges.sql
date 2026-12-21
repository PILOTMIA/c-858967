REVOKE ALL ON public.journal_account_trades FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.journal_account_trades FROM authenticated;
GRANT UPDATE (notes, tags, plan_stop, plan_target) ON public.journal_account_trades TO authenticated;

REVOKE ALL ON public.journal_trade_candles, public.journal_cash_operations, public.user_roles, public.owner_audit_logs, public.app_settings FROM anon, authenticated;
GRANT SELECT ON public.journal_trade_candles, public.journal_cash_operations, public.user_roles, public.owner_audit_logs TO authenticated;