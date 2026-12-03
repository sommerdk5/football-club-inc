-- 0001_shop_refund_adjustments (down / rollback)
-- Removes the refund adjustment ledger. Idempotent.
-- WARNING: deletes the record of pending and applied clawbacks/restorations.
-- Only roll back after the backend that uses it has been rolled back, and
-- export the table first (see payments-migration-runbook.md, "Rollback").

BEGIN;
DROP TABLE IF EXISTS club_empire_shop_adjustments;
COMMIT;
