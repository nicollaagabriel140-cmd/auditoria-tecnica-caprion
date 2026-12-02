import { date, index, integer, jsonb, pgTable, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core'

export const paymentOrders = pgTable(
  'payment_orders',
  {
    id: text('id').primaryKey(),
    userId: text('userId').notNull(),
    plan: text('plan').notNull(),
    billingPeriod: text('billingPeriod').notNull(),
    amountCents: integer('amountCents').notNull(),
    status: text('status').notNull().default('pending'),
    externalId: text('externalId').notNull(),
    providerPaymentId: text('providerPaymentId'),
    providerEventId: text('providerEventId'),
    currency: text('currency').notNull().default('BRL'),
    pixCode: text('pixCode'),
    qrCodeUrl: text('qrCodeUrl'),
    expiresAt: timestamp('expiresAt').notNull(),
    createdAt: timestamp('createdAt').notNull().defaultNow(),
    updatedAt: timestamp('updatedAt').notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('payment_orders_external_id_key').on(table.externalId),
    uniqueIndex('payment_orders_provider_payment_id_key').on(table.providerPaymentId),
    index('payment_orders_user_status_created_idx').on(
      table.userId,
      table.status,
      table.createdAt,
    ),
  ],
)

export const chatUsage = pgTable('chat_usage', {
  userId: text('userId').primaryKey(),
  freeMessages: integer('freeMessages').notNull().default(0),
  proDate: date('proDate', { mode: 'string' }).notNull().defaultNow(),
  proMessages: integer('proMessages').notNull().default(0),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const chatConversations = pgTable(
  'chat_conversations',
  {
    id: text('id').primaryKey(),
    userId: text('userId').notNull(),
    title: text('title').notNull(),
    messages: jsonb('messages').notNull().default([]),
    createdAt: timestamp('createdAt').notNull().defaultNow(),
    updatedAt: timestamp('updatedAt').notNull().defaultNow(),
  },
  (table) => [index('chat_conversations_user_updated_idx').on(table.userId, table.updatedAt)],
)

export const authRateLimitBuckets = pgTable(
  'auth_rate_limit_buckets',
  {
    bucketKey: text('bucket_key').primaryKey(),
    attempts: integer('attempts').notNull(),
    windowStartedAt: timestamp('window_started_at', { withTimezone: true }).notNull(),
    blockedUntil: timestamp('blocked_until', { withTimezone: true }),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('auth_rate_limit_buckets_updated_idx').on(table.updatedAt)],
)

export const userEntitlements = pgTable(
  'user_entitlements',
  {
    userId: text('userId').primaryKey(),
    plan: text('plan').notNull(),
    startsAt: timestamp('startsAt').notNull().defaultNow(),
    expiresAt: timestamp('expiresAt'),
    lifetimeSlot: integer('lifetimeSlot'),
    paymentOrderId: text('paymentOrderId').notNull(),
    updatedAt: timestamp('updatedAt').notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('user_entitlements_lifetime_slot_key').on(table.lifetimeSlot),
    uniqueIndex('user_entitlements_payment_order_id_key').on(table.paymentOrderId),
  ],
)
