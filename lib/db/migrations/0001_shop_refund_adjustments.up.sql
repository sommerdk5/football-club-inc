-- 0001_shop_refund_adjustments (up)
-- Refund clawback / refund-reversal restoration ledger for claimed cash credits.
-- Additive and backward compatible: a new table only; no existing table, column
-- or row is changed. Idempotent: safe to run more than once.
-- Must match lib/db/src/schema/club-shop.ts (checked by
-- scripts/check-migrations.mjs against a throw-away database).
-- Runbook: artifacts/club-empire/docs/payments-migration-runbook.md

BEGIN;

CREATE TABLE IF NOT EXISTS club_empire_shop_adjustments (
  id varchar(48) PRIMARY KEY NOT NULL,
  transaction_id varchar(255) NOT NULL,
  app_user_id varchar(180) NOT NULL,
  product_id varchar(200) NOT NULL,
  kind varchar(10) NOT NULL,
  cycle integer NOT NULL,
  requested_amount integer NOT NULL,
  applied_amount integer,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  withdrawn_at timestamp with time zone,
  acknowledged_at timestamp with time zone
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'club_empire_shop_adjustments_app_user_id_club_empire_shop_walle'
  ) THEN
    ALTER TABLE club_empire_shop_adjustments
      ADD CONSTRAINT club_empire_shop_adjustments_app_user_id_club_empire_shop_walle
      FOREIGN KEY (app_user_id) REFERENCES public.club_empire_shop_wallets(app_user_id)
      ON DELETE NO ACTION ON UPDATE NO ACTION;
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS club_empire_shop_adjustments_cycle_unique
  ON club_empire_shop_adjustments USING btree (transaction_id, kind, cycle);
CREATE INDEX IF NOT EXISTS club_empire_shop_adjustments_pending_idx
  ON club_empire_shop_adjustments USING btree (app_user_id, acknowledged_at);

COMMIT;
