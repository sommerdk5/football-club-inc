-- 0002_wallet_environment_ownership_activation (down / rollback)
-- Idempotent. WARNING: deletes wallet environment binding, Remove Ads
-- ownership after transfers, the activation record and webhook health.
-- Roll back the backend first; export the tables first (runbook "Rollback").
-- Rolling back while live purchases are active also removes the activation
-- record, which switches live purchases OFF (fail closed).

BEGIN;
DROP TABLE IF EXISTS club_empire_shop_webhook_health;
DROP TABLE IF EXISTS club_empire_shop_activation;
DROP TABLE IF EXISTS club_empire_shop_ownership_transfers;
DROP TABLE IF EXISTS club_empire_shop_ad_free_owners;
DROP INDEX IF EXISTS club_empire_shop_ad_claims_purchaser_daily_idx;
DROP INDEX IF EXISTS club_empire_shop_webhook_events_purchaser_idx;
ALTER TABLE club_empire_shop_ad_claims DROP COLUMN IF EXISTS purchaser_key;
ALTER TABLE club_empire_shop_webhook_events DROP COLUMN IF EXISTS purchaser_key;
ALTER TABLE club_empire_shop_wallets DROP COLUMN IF EXISTS environment;
COMMIT;
