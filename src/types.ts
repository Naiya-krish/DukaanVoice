export type TransactionType = 'sale' | 'expense' | 'credit' | 'repayment'

export type LanguageCode = 'bn-IN' | 'hi-IN' | 'en-IN'

export type TransactionSource = 'voice' | 'manual'

export interface Customer {
  id: string
  name: string
  phone?: string
  createdAt: string
}

export interface Transaction {
  id: string
  type: TransactionType
  amount: number
  customerId?: string
  description: string
  /** ISO timestamp of when the transaction happened (used for the day grouping). */
  date: string
  createdAt: string
  source: TransactionSource
  rawText?: string
}

export interface Settings {
  shopName: string
  ownerName: string
  language: LanguageCode
  speakReplies: boolean
}

export interface AppData {
  version: number
  transactions: Transaction[]
  customers: Customer[]
  settings: Settings
}

export interface NewTransactionInput {
  type: TransactionType
  amount: number
  customerId?: string
  customerName?: string
  description: string
  /** Local date key: YYYY-MM-DD. */
  date: string
  source: TransactionSource
  rawText?: string
  allowNegativeBalance?: boolean
}
