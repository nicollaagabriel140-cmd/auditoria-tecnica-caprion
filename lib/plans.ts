export const FREE_MESSAGE_LIMIT = 12
export const PRO_MESSAGE_LIMIT = 80

export const PRO_PLAN = {
  id: 'pro',
  name: 'Pro',
  amountCents: 3000,
  billingPeriod: 'monthly',
  durationDays: 30,
} as const

export const ANNUAL_PLAN = {
  id: 'annual',
  name: 'Anual',
  amountCents: 30000,
  billingPeriod: 'annual',
  durationDays: 365,
} as const

export const LIFETIME_PLAN = {
  id: 'lifetime',
  name: 'Vitalício',
  amountCents: 90000,
  billingPeriod: 'one_time',
  durationDays: null,
} as const
