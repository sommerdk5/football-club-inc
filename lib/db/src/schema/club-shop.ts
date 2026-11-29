import { sql } from 'drizzle-orm';
import { index, integer, pgTable, text, timestamp, uniqueIndex, varchar } from 'drizzle-orm/pg-core';

export const clubEmpireShopWallets = pgTable('club_empire_shop_wallets', {
  appUserId: varchar('app_user_id', { length: 180 }).primaryKey(),
  tokenHash: varchar('token_hash', { length: 64 }).notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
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
    uniqueIndex('club_empire_shop_quotes_active_idx')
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
  },
  (table) => [
    index('club_empire_shop_ad_claims_user_idx').on(table.appUserId, table.createdAt),
    uniqueIndex('club_empire_shop_ad_claims_daily_idx').on(table.appUserId, table.rewardDay),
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
