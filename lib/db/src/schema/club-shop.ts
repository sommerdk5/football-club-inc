import { sql } from 'drizzle-orm';
import { index, integer, pgTable, text, timestamp, uniqueIndex, varchar } from 'drizzle-orm/pg-core';

export const clubEmpireShopWallets = pgTable('club_empire_shop_wallets', {
  appUserId: varchar('app_user_id', { length: 180 }).primaryKey(),
  tokenHash: varchar('token_hash', { length: 64 }).notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  /**
   * 'SANDBOX' or 'PRODUCTION': bound server-side by the first verified
   * RevenueCat purchase event for this wallet (never by the client). A sandbox
   * wallet is the isolated test economy (App Review, TestFlight); sandbox
   * events never credit a PRODUCTION wallet. NULL = no verified purchase yet.
   */
  environment: varchar('environment', { length: 20 }),
});

export const clubEmpireShopWebhookSecrets = pgTable('club_empire_shop_webhook_secrets', {
  provider: varchar('provider', { length: 40 }).primaryKey(),
  tokenHash: varchar('token_hash', { length: 64 }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const clubEmpireShopQuotes = pgTable(
  'club_empire_shop_quotes',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    appUserId: varchar('app_user_id', { length: 180 })
      .notNull()
      .references(() => clubEmpireShopWallets.appUserId),
    productId: varchar('product_id', { length: 200 }).notNull(),
    cashAmount: integer('cash_amount').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    attemptedAt: timestamp('attempted_at', { withTimezone: true }),
    consumedAt: timestamp('consumed_at', { withTimezone: true }),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
  },
  (table) => [
    index('club_empire_shop_quotes_user_idx').on(table.appUserId, table.createdAt),
    uniqueIndex('club_empire_shop_quotes_open_idx')
      .on(table.appUserId, table.productId)
      .where(sql`${table.consumedAt} is null and ${table.cancelledAt} is null`),
  ],
);

export const clubEmpireShopTransactions = pgTable(
  'club_empire_shop_transactions',
  {
    eventId: varchar('event_id', { length: 180 }).primaryKey(),
    transactionId: varchar('transaction_id', { length: 255 }).notNull().unique(),
    appUserId: varchar('app_user_id', { length: 180 })
      .notNull()
      .references(() => clubEmpireShopWallets.appUserId),
    productId: varchar('product_id', { length: 200 }).notNull(),
    cashAmount: integer('cash_amount').notNull(),
    quoteId: varchar('quote_id', { length: 36 }).references(() => clubEmpireShopQuotes.id),
    lastEventAt: timestamp('last_event_at', { withTimezone: true }),
    reversedAt: timestamp('reversed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    acknowledgedAt: timestamp('acknowledged_at', { withTimezone: true }),
  },
  (table) => [
    index('club_empire_shop_pending_idx').on(table.appUserId, table.acknowledgedAt),
    uniqueIndex('club_empire_shop_transactions_quote_unique')
      .on(table.quoteId)
      .where(sql`${table.quoteId} is not null`),
  ],
);

export const clubEmpireShopWebhookEvents = pgTable('club_empire_shop_webhook_events', {
  eventId: varchar('event_id', { length: 180 }).primaryKey(),
  transactionId: varchar('transaction_id', { length: 255 }).notNull(),
  appUserId: varchar('app_user_id', { length: 180 }).notNull(),
  productId: varchar('product_id', { length: 200 }).notNull(),
  eventType: varchar('event_type', { length: 40 }).notNull(),
  environment: varchar('environment', { length: 20 }).notNull(),
  store: varchar('store', { length: 30 }).notNull(),
  appId: varchar('app_id', { length: 180 }).notNull(),
  occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull(),
  receivedAt: timestamp('received_at', { withTimezone: true }).notNull().defaultNow(),
  /** Remove Ads only: `${environment}:${original_transaction_id ?? transaction_id}` (the purchaser). */
  purchaserKey: varchar('purchaser_key', { length: 300 }),
}, (table) => [
  index('club_empire_shop_webhook_events_transaction_idx')
    .on(table.transactionId, table.occurredAt, table.receivedAt),
  index('club_empire_shop_webhook_events_purchaser_idx').on(table.purchaserKey, table.occurredAt),
]);

export const clubEmpireShopAdClaims = pgTable(
  'club_empire_shop_ad_claims',
  {
    transactionId: varchar('transaction_id', { length: 255 }).primaryKey(),
    appUserId: varchar('app_user_id', { length: 180 })
      .notNull()
      .references(() => clubEmpireShopWallets.appUserId),
    cashAmount: integer('cash_amount').notNull(),
    rewardDay: varchar('reward_day', { length: 10 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    acknowledgedAt: timestamp('acknowledged_at', { withTimezone: true }),
    /** Ad-free sponsor bonus only: the Remove Ads purchaser (one bonus per purchaser per day). */
    purchaserKey: varchar('purchaser_key', { length: 300 }),
  },
  (table) => [
    index('club_empire_shop_ad_claims_user_idx').on(table.appUserId, table.createdAt),
    uniqueIndex('club_empire_shop_ad_claims_daily_idx').on(table.appUserId, table.rewardDay),
    uniqueIndex('club_empire_shop_ad_claims_purchaser_daily_idx').on(table.purchaserKey, table.rewardDay),
  ],
);

export const clubEmpireShopAdNonces = pgTable(
  'club_empire_shop_ad_nonces',
  {
    nonce: text('nonce').primaryKey(),
    appUserId: varchar('app_user_id', { length: 180 })
      .notNull()
      .references(() => clubEmpireShopWallets.appUserId),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    consumedAt: timestamp('consumed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('club_empire_shop_ad_nonces_user_idx').on(table.appUserId, table.expiresAt)],
);

/**
 * Append-only ledger of refund adjustments to cash credits the client had
 * already claimed (see docs/payments-refund-state-machine.md).
 * kind 'clawback': remove up to requested_amount (client reports the amount
 * it actually removed, clamped at 0, in applied_amount). kind 'restore':
 * give back exactly the applied_amount of the clawback with the same cycle
 * after a refund was reversed. At most one open clawback (no restore of the
 * same cycle) exists per transaction; the webhook advisory lock serialises it.
 */
export const clubEmpireShopAdjustments = pgTable(
  'club_empire_shop_adjustments',
  {
    id: varchar('id', { length: 48 }).primaryKey(),
    transactionId: varchar('transaction_id', { length: 255 }).notNull(),
    appUserId: varchar('app_user_id', { length: 180 })
      .notNull()
      .references(() => clubEmpireShopWallets.appUserId),
    productId: varchar('product_id', { length: 200 }).notNull(),
    kind: varchar('kind', { length: 10 }).notNull(),
    cycle: integer('cycle').notNull(),
    requestedAmount: integer('requested_amount').notNull(),
    appliedAmount: integer('applied_amount'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    withdrawnAt: timestamp('withdrawn_at', { withTimezone: true }),
    acknowledgedAt: timestamp('acknowledged_at', { withTimezone: true }),
  },
  (table) => [
    uniqueIndex('club_empire_shop_adjustments_cycle_unique')
      .on(table.transactionId, table.kind, table.cycle),
    index('club_empire_shop_adjustments_pending_idx').on(table.appUserId, table.acknowledgedAt),
  ],
);

/**
 * Current owner wallet of each Remove Ads purchase (purchaser). Set by the
 * verified purchase event; moved only by a verified RevenueCat TRANSFER event
 * (restore on another App User ID), never by a client request. Never crosses
 * environments. See docs/payments-app-review-and-activation.md.
 */
export const clubEmpireShopAdFreeOwners = pgTable(
  'club_empire_shop_ad_free_owners',
  {
    purchaserKey: varchar('purchaser_key', { length: 300 }).primaryKey(),
    appUserId: varchar('app_user_id', { length: 180 })
      .notNull()
      .references(() => clubEmpireShopWallets.appUserId),
    environment: varchar('environment', { length: 20 }).notNull(),
    productId: varchar('product_id', { length: 200 }).notNull(),
    /** Wallet of the verified purchase event; start of the TRANSFER replay. */
    originalAppUserId: varchar('original_app_user_id', { length: 180 }).notNull(),
    purchasedAt: timestamp('purchased_at', { withTimezone: true }).notNull(),
    ownerSince: timestamp('owner_since', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('club_empire_shop_ad_free_owners_user_idx').on(table.appUserId)],
);

/** Idempotency/audit log of verified RevenueCat TRANSFER events. */
export const clubEmpireShopOwnershipTransfers = pgTable(
  'club_empire_shop_ownership_transfers',
  {
    eventId: varchar('event_id', { length: 180 }).primaryKey(),
    environment: varchar('environment', { length: 20 }).notNull(),
    /** JSON array of RevenueCat `transferred_from` App User IDs. */
    fromAppUserIds: text('from_app_user_ids').notNull(),
    /** The single known destination wallet, or null when the event was not applicable. */
    toAppUserId: varchar('to_app_user_id', { length: 180 }),
    moved: integer('moved').notNull(),
    occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull(),
    receivedAt: timestamp('received_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('club_empire_shop_ownership_transfers_env_idx').on(table.environment, table.occurredAt)],
);

/**
 * Owner-only activation record for live purchases (set by
 * artifacts/api-server/scripts/shop-activation.mjs, never by the API).
 * Live purchases need this row (not revoked) IN ADDITION to
 * ENABLE_APPLE_PRODUCTION_PURCHASES=true and REVENUECAT_PRODUCTION_WEBHOOK_SECRET.
 */
export const clubEmpireShopActivation = pgTable('club_empire_shop_activation', {
  environment: varchar('environment', { length: 20 }).primaryKey(),
  minAppVersion: varchar('min_app_version', { length: 20 }).notNull(),
  activatedAt: timestamp('activated_at', { withTimezone: true }).notNull(),
  activatedBy: varchar('activated_by', { length: 120 }).notNull(),
  revokedAt: timestamp('revoked_at', { withTimezone: true }),
  revokedBy: varchar('revoked_by', { length: 120 }),
});

/** Proof that RevenueCat reaches this server per environment (dashboard TEST event / real events). */
export const clubEmpireShopWebhookHealth = pgTable('club_empire_shop_webhook_health', {
  environment: varchar('environment', { length: 20 }).primaryKey(),
  lastTestAt: timestamp('last_test_at', { withTimezone: true }),
  lastEventAt: timestamp('last_event_at', { withTimezone: true }),
});
