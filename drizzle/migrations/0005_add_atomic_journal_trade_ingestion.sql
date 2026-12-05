CREATE OR REPLACE FUNCTION public.ingest_journal_account(
  _account_id uuid,
  _balance numeric,
  _equity numeric,
  _synced_at timestamptz,
  _trades jsonb
) RETURNS integer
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
    INSERT INTO public.journal_account_trades (
      account_id, ticket, symbol, direction, volume, open_time, close_time,
      open_price, close_price, sl, tp, profit, commission, swap, magic_number, comment, updated_at
    )
    SELECT
      _account_id, ticket, symbol, direction, volume, open_time, close_time,
      open_price, close_price, sl, tp, profit, commission, swap, magic_number, comment, _synced_at
    FROM jsonb_to_recordset(_trades) AS x(
      ticket text, symbol text, direction text, volume numeric,
      open_time timestamptz, close_time timestamptz, open_price numeric,
      close_price numeric, sl numeric, tp numeric, profit numeric,
      commission numeric, swap numeric, magic_number text, comment text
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
      updated_at = EXCLUDED.updated_at
    RETURNING id
  )
  SELECT count(*) INTO _count FROM incoming;

  INSERT INTO public.journal_balance_snapshots (account_id, balance, equity, synced_at)
  VALUES (_account_id, _balance, _equity, _synced_at)
  ON CONFLICT (account_id, synced_at) DO UPDATE SET balance = EXCLUDED.balance, equity = EXCLUDED.equity;

  UPDATE public.journal_accounts SET last_synced_at = _synced_at, updated_at = _synced_at WHERE id = _account_id;
  RETURN _count;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.ingest_journal_account(uuid, numeric, numeric, timestamptz, jsonb) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ingest_journal_account(uuid, numeric, numeric, timestamptz, jsonb) TO service_role;