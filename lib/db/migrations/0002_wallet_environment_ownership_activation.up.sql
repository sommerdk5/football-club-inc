-- 0002_wallet_environment_ownership_activation (up)
-- App Review / sandbox isolation (wallet environment), Remove Ads ownership
-- across wallets (verified RevenueCat TRANSFER), one sponsor bonus per
-- purchaser per day, and the owner-only live-purchase activation record.
-- Additive and backward compatible: new nullable columns and new tables; the
-- backfill only fills NULLs. Idempotent: safe to run more than once.
-- Must match lib/db/src/schema/club-shop.ts (scripts/check-migrations.mjs).
-- Runbook: artifacts/club-empire/docs/payments-migration-runbook.md

BEGIN;

ALTER TABLE club_empire_shop_wallets ADD COLUMN IF NOT EXISTS environment varchar(20);
ALTER TABLE club_empire_shop_webhook_events ADD COLUMN IF NOT EXISTS purchaser_key varchar(300);
ALTER TABLE club_empire_shop_ad_claims ADD COLUMN IF NOT EXISTS purchaser_key varchar(300);

CREATE INDEX IF NOT EXISTS club_empire_shop_webhook_events_purchaser_idx
  ON club_empire_shop_webhook_events USING btree (purchaser_key, occurred_at);
CREATE UNIQUE INDEX IF NOT EXISTS club_empire_shop_ad_claims_purchaser_daily_idx
  ON club_empire_shop_ad_claims USING btree (purchaser_key, reward_day);

CREATE TABLE IF NOT EXISTS club_empire_shop_ad_free_owners (
  purchaser_key varchar(300) PRIMARY KEY NOT NULL,
  app_user_id varchar(180) NOT NULL,
  environment varchar(20) NOT NULL,
  product_id varchar(200) NOT NULL,
  original_app_user_id varchar(180) NOT NULL,
  purchased_at timestamp with time zone NOT NULL,
  owner_since timestamp with time zone NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'club_empire_shop_ad_free_owners_app_user_id_club_empire_shop_wa'
  ) THEN
    ALTER TABLE club_empire_shop_ad_free_owners
      ADD CONSTRAINT club_empire_shop_ad_free_owners_app_user_id_club_empire_shop_wa
      FOREIGN KEY (app_user_id) REFERENCES public.club_empire_shop_wallets(app_user_id)
      ON DELETE NO ACTION ON UPDATE NO ACTION;
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS club_empire_shop_ad_free_owners_user_idx
  ON club_empire_shop_ad_free_owners USING btree (app_user_id);

CREATE TABLE IF NOT EXISTS club_empire_shop_ownership_transfers (
  event_id varchar(180) PRIMARY KEY NOT NULL,
  environment varchar(20) NOT NULL,
  from_app_user_ids text NOT NULL,
  to_app_user_id varchar(180),
  moved integer NOT NULL,
  occurred_at timestamp with time zone NOT NULL,
  received_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS club_empire_shop_ownership_transfers_env_idx
  ON club_empire_shop_ownership_transfers USING btree (environment, occurred_at);

CREATE TABLE IF NOT EXISTS club_empire_shop_activation (
  environment varchar(20) PRIMARY KEY NOT NULL,
  min_app_version varchar(20) NOT NULL,
  activated_at timestamp with time zone NOT NULL,
  activated_by varchar(120) NOT NULL,
  revoked_at timestamp with time zone,
  revoked_by varchar(120)
);

CREATE TABLE IF NOT EXISTS club_empire_shop_webhook_health (
  environment varchar(20) PRIMARY KEY NOT NULL,
  last_test_at timestamp with time zone,
  last_event_at timestamp with time zone
);

-- Backfill (only NULLs). A wallet with any verified PRODUCTION event is
-- PRODUCTION; otherwise one with SANDBOX events is SANDBOX (test economy).
UPDATE club_empire_shop_wallets AS w
SET environment = CASE
  WHEN EXISTS (SELECT 1 FROM club_empire_shop_webhook_events e
               WHERE e.app_user_id = w.app_user_id AND e.environment = 'PRODUCTION') THEN 'PRODUCTION'
  ELSE 'SANDBOX' END
WHERE w.environment IS NULL
  AND EXISTS (SELECT 1 FROM club_empire_shop_webhook_events e WHERE e.app_user_id = w.app_user_id);

UPDATE club_empire_shop_webhook_events
SET purchaser_key = environment || ':' || transaction_id
WHERE purchaser_key IS NULL
  AND product_id IN ('dk.asstudio.footballclubinc.remove_ads', 'club_empire_remove_ads_v1');

INSERT INTO club_empire_shop_ad_free_owners
  (purchaser_key, app_user_id, environment, product_id, original_app_user_id, purchased_at, owner_since)
SELECT DISTINCT ON (e.purchaser_key) e.purchaser_key, e.app_user_id, e.environment, e.product_id,
  e.app_user_id, e.occurred_at, e.occurred_at
FROM club_empire_shop_webhook_events e
JOIN club_empire_shop_wallets w ON w.app_user_id = e.app_user_id
WHERE e.purchaser_key IS NOT NULL
  AND e.event_type IN ('INITIAL_PURCHASE', 'NON_RENEWING_PURCHASE')
ORDER BY e.purchaser_key, e.occurred_at, e.received_at
ON CONFLICT (purchaser_key) DO NOTHING;

COMMIT;
