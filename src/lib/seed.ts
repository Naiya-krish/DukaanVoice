import type { AppData, Customer, Settings, Transaction, TransactionType } from '../types'
import { uid } from './format'

export const STORAGE_KEY = 'dukaanvoice:data:v1'
export const DATA_VERSION = 1

export const DEFAULT_SETTINGS: Settings = {
  shopName: 'Ramesh Kirana Store',
  ownerName: 'Ramesh',
  language: 'en-IN',
  speakReplies: false,
}

interface SeedEntry {
  daysAgo: number
  hour: number
  minute: number
  type: TransactionType
  amount: number
  description: string
  customer?: 'sunita' | 'karim' | 'anjali'
}

/**
 * Sample history lives on the previous six days only, so "today" starts empty
 * and the live demo (and its numbers) stays clean.
 */
const SEED_ENTRIES: SeedEntry[] = [
  { daysAgo: 6, hour: 10, minute: 15, type: 'sale', amount: 980, description: 'Chawal 10kg' },
  { daysAgo: 6, hour: 17, minute: 40, type: 'expense', amount: 220, description: 'Shop cleaning' },
  { daysAgo: 5, hour: 9, minute: 55, type: 'sale', amount: 1320, description: 'Chawal 10kg' },
  { daysAgo: 5, hour: 12, minute: 20, type: 'sale', amount: 460, description: 'Tel & masala' },
  { daysAgo: 5, hour: 18, minute: 5, type: 'credit', amount: 800, description: 'Monthly grocery', customer: 'sunita' },
  { daysAgo: 4, hour: 11, minute: 10, type: 'sale', amount: 1680, description: 'Monthly grocery' },
  { daysAgo: 4, hour: 14, minute: 30, type: 'expense', amount: 340, description: 'Electricity bill' },
  { daysAgo: 4, hour: 19, minute: 15, type: 'repayment', amount: 150, description: 'Part payment', customer: 'karim' },
  { daysAgo: 3, hour: 8, minute: 45, type: 'sale', amount: 1120, description: 'Doodh packets' },
  { daysAgo: 3, hour: 13, minute: 5, type: 'expense', amount: 260, description: 'Transport' },
  { daysAgo: 3, hour: 16, minute: 25, type: 'credit', amount: 700, description: 'Atta & chini', customer: 'sunita' },
  { daysAgo: 3, hour: 18, minute: 50, type: 'credit', amount: 600, description: 'Biscuits & tea', customer: 'karim' },
  { daysAgo: 2, hour: 10, minute: 35, type: 'sale', amount: 1940, description: 'Rice & flour' },
  { daysAgo: 2, hour: 15, minute: 0, type: 'expense', amount: 410, description: 'Wholesaler payment' },
  { daysAgo: 2, hour: 17, minute: 20, type: 'repayment', amount: 300, description: 'Khata payment', customer: 'sunita' },
  { daysAgo: 1, hour: 9, minute: 20, type: 'sale', amount: 1560, description: 'Kirana items' },
  { daysAgo: 1, hour: 12, minute: 40, type: 'sale', amount: 640, description: 'Snacks & cold drinks' },
  { daysAgo: 1, hour: 14, minute: 10, type: 'expense', amount: 300, description: 'Milk bill' },
  { daysAgo: 1, hour: 16, minute: 5, type: 'credit', amount: 400, description: 'Rice & oil', customer: 'anjali' },
  { daysAgo: 1, hour: 18, minute: 30, type: 'repayment', amount: 400, description: 'Full settlement', customer: 'anjali' },
]

export function createSeedData(now: Date = new Date()): AppData {
  const customers: Customer[] = [
    { id: 'cust_sunita', name: 'Sunita Devi', phone: '9830012345', createdAt: new Date(now.getTime() - 86400000 * 40).toISOString() },
    { id: 'cust_karim', name: 'Karim Sheikh', phone: '9830076543', createdAt: new Date(now.getTime() - 86400000 * 30).toISOString() },
    { id: 'cust_anjali', name: 'Anjali Das', phone: '', createdAt: new Date(now.getTime() - 86400000 * 20).toISOString() },
  ]

  const transactions: Transaction[] = SEED_ENTRIES.map((entry) => {
    const date = new Date(now)
    date.setDate(date.getDate() - entry.daysAgo)
    date.setHours(entry.hour, entry.minute, 0, 0)
    const customerId =
      entry.customer === 'sunita' ? 'cust_sunita' : entry.customer === 'karim' ? 'cust_karim' : entry.customer === 'anjali' ? 'cust_anjali' : undefined
    return {
      id: uid('tx'),
      type: entry.type,
      amount: entry.amount,
      customerId,
      description: entry.description,
      date: date.toISOString(),
      createdAt: date.toISOString(),
      source: 'manual' as const,
    }
  })

  return {
    version: DATA_VERSION,
    transactions,
    customers,
    settings: { ...DEFAULT_SETTINGS },
  }
}
