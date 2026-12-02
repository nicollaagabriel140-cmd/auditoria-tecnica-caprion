import { index, integer, pgTable, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core'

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
