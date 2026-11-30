import type { Customer, NewTransactionInput, Transaction, TransactionSource, TransactionType } from '../types'
import { balanceForCustomer } from './analytics'
import { dayKey, parseAmountInput, todayKey } from './format'

export interface Draft {
  type: TransactionType | ''
  amount: string
  customerName: string
  description: string
  /** Local YYYY-MM-DD. */
  date: string
}

export type DraftField = 'type' | 'amount' | 'customer' | 'description' | 'form'

export type DraftErrors = Partial<Record<DraftField, string>>

export interface ValidationResult {
  errors: DraftErrors
  amount: number
  customer?: Customer
  balance: number
  /** True when a repayment is larger than the customer's pending udhaar. */
  overpay: boolean
}

export const MAX_AMOUNT = 10000000

export function emptyDraft(overrides: Partial<Draft> = {}): Draft {
  return {
    type: '',
    amount: '',
    customerName: '',
    description: '',
    date: todayKey(),
    ...overrides,
  }
}

export function draftFromTransaction(transaction: Transaction, customers: Customer[]): Draft {
  const customer = customers.find((entry) => entry.id === transaction.customerId)
  return {
    type: transaction.type,
    amount: String(transaction.amount),
    customerName: customer?.name ?? '',
    description: transaction.description,
    date: dayKey(transaction.date),
  }
}

export function isLedgerType(type: TransactionType | ''): boolean {
  return type === 'credit' || type === 'repayment'
}

export function findCustomerByName(customers: Customer[], name: string): Customer | undefined {
  const needle = name.trim().toLowerCase().replace(/\s+/g, ' ')
  if (!needle) return undefined
  return customers.find((customer) => customer.name.trim().toLowerCase().replace(/\s+/g, ' ') === needle)
}

export function validateDraft(
  draft: Draft,
  context: { customers: Customer[]; transactions: Transaction[]; excludeTransactionId?: string },
): ValidationResult {
  const errors: DraftErrors = {}
  const amount = parseAmountInput(draft.amount)
  const type = draft.type
  const customer = isLedgerType(type) ? findCustomerByName(context.customers, draft.customerName) : undefined
  const balance = customer
    ? balanceForCustomer(context.transactions, customer.id, context.excludeTransactionId)
    : 0

  if (!type) {
    errors.type = 'Choose whether this is a sale, expense, udhaar or repayment.'
  }

  if (!draft.amount.trim()) {
    errors.amount = 'Enter the amount.'
  } else if (!Number.isFinite(amount) || amount <= 0) {
    errors.amount = 'Enter an amount greater than ₹0.'
  } else if (amount > MAX_AMOUNT) {
    errors.amount = 'That amount looks too large. Please check it.'
  }

  if (isLedgerType(type) && !draft.customerName.trim()) {
    errors.customer = 'Add the customer name so the khata stays correct.'
  }

  if (draft.description.length > 80) {
    errors.description = 'Keep the note under 80 characters.'
  }

  const overpay =
    type === 'repayment' && Boolean(customer) && Number.isFinite(amount) && amount > balance && balance >= 0

  return { errors, amount, customer, balance, overpay }
}

export function draftToInput(
  draft: Draft,
  options: {
    customers: Customer[]
    source: TransactionSource
    rawText?: string
    allowNegativeBalance?: boolean
  },
): NewTransactionInput {
  const amount = parseAmountInput(draft.amount)
  const ledger = isLedgerType(draft.type)
  const customer = ledger ? findCustomerByName(options.customers, draft.customerName) : undefined
  return {
    type: draft.type as TransactionType,
    amount,
    customerId: customer?.id,
    customerName: ledger ? draft.customerName.trim() : undefined,
    description: draft.description.trim(),
    date: draft.date,
    source: options.source,
    rawText: options.rawText,
    allowNegativeBalance: options.allowNegativeBalance,
  }
}
