import type { Customer, Transaction } from '../types'
import { addDays, dayKey, formatDateLong, todayKey, weekdayShort } from './format'

export interface DayTotals {
  sales: number
  expenses: number
  credit: number
  repayment: number
  count: number
  salesCount: number
  net: number
}

export function emptyTotals(): DayTotals {
  return { sales: 0, expenses: 0, credit: 0, repayment: 0, count: 0, salesCount: 0, net: 0 }
}

function addToTotals(totals: DayTotals, transaction: Transaction): void {
  totals.count += 1
  switch (transaction.type) {
    case 'sale':
      totals.sales += transaction.amount
      totals.salesCount += 1
      break
    case 'expense':
      totals.expenses += transaction.amount
      break
    case 'credit':
      totals.credit += transaction.amount
      break
    case 'repayment':
      totals.repayment += transaction.amount
      break
  }
}

export function totalsForDay(transactions: Transaction[], key: string): DayTotals {
  const totals = emptyTotals()
  for (const transaction of transactions) {
    if (dayKey(transaction.date) === key) addToTotals(totals, transaction)
  }
  totals.net = totals.sales - totals.expenses
  return totals
}

export function totalsForRange(
  transactions: Transaction[],
  days: number,
  end: Date = new Date(),
): DayTotals {
  const totals = emptyTotals()
  const keys = new Set<string>()
  for (let i = days - 1; i >= 0; i -= 1) keys.add(dayKey(addDays(end, -i)))
  for (const transaction of transactions) {
    if (keys.has(dayKey(transaction.date))) addToTotals(totals, transaction)
  }
  totals.net = totals.sales - totals.expenses
  return totals
}

export interface DayPoint {
  key: string
  label: string
  fullLabel: string
  sales: number
  expenses: number
}

export function dailySeries(
  transactions: Transaction[],
  days: number,
  end: Date = new Date(),
): DayPoint[] {
  const points: DayPoint[] = []
  for (let i = days - 1; i >= 0; i -= 1) {
    const date = addDays(end, -i)
    const key = dayKey(date)
    const totals = totalsForDay(transactions, key)
    points.push({
      key,
      label: days > 7 ? String(date.getDate()) : weekdayShort(date),
      fullLabel: formatDateLong(date),
      sales: Math.round(totals.sales * 100) / 100,
      expenses: Math.round(totals.expenses * 100) / 100,
    })
  }
  return points
}

export function balanceForCustomer(
  transactions: Transaction[],
  customerId: string,
  excludeTransactionId?: string,
): number {
  let balance = 0
  for (const transaction of transactions) {
    if (transaction.customerId !== customerId) continue
    if (excludeTransactionId && transaction.id === excludeTransactionId) continue
    if (transaction.type === 'credit') balance += transaction.amount
    if (transaction.type === 'repayment') balance -= transaction.amount
  }
  return Math.round(balance * 100) / 100
}

export interface CustomerLedger {
  customer: Customer
  given: number
  repaid: number
  balance: number
  entryCount: number
  lastActivity?: string
  transactions: Transaction[]
}

export function customerLedger(
  customers: Customer[],
  transactions: Transaction[],
): CustomerLedger[] {
  return customers.map((customer) => {
    const entries = transactions
      .filter((transaction) => transaction.customerId === customer.id)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    let given = 0
    let repaid = 0
    for (const entry of entries) {
      if (entry.type === 'credit') given += entry.amount
      if (entry.type === 'repayment') repaid += entry.amount
    }
    return {
      customer,
      given: Math.round(given * 100) / 100,
      repaid: Math.round(repaid * 100) / 100,
      balance: Math.round((given - repaid) * 100) / 100,
      entryCount: entries.length,
      lastActivity: entries[0]?.date,
      transactions: entries,
    }
  })
}

export function totalOutstanding(ledgers: CustomerLedger[]): number {
  return Math.round(ledgers.reduce((sum, ledger) => sum + Math.max(ledger.balance, 0), 0) * 100) / 100
}

export function customerNameFor(transaction: Transaction, customers: Customer[]): string | undefined {
  if (!transaction.customerId) return undefined
  return customers.find((customer) => customer.id === transaction.customerId)?.name
}

export function sortedByNewest(transactions: Transaction[]): Transaction[] {
  return [...transactions].sort((a, b) => {
    const byDate = new Date(b.date).getTime() - new Date(a.date).getTime()
    if (byDate !== 0) return byDate
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  })
}

export interface BusinessSummary {
  todaySales: number
  todayExpenses: number
  todayNet: number
  todayCount: number
  todaySalesCount: number
  todayCredit: number
  todayRepayment: number
  totalOutstanding: number
  debtorCount: number
  debtors: Array<{ name: string; balance: number }>
  weekSales: number
  weekExpenses: number
  weekNet: number
}

export function summarize(
  customers: Customer[],
  transactions: Transaction[],
  now: Date = new Date(),
): BusinessSummary {
  const today = totalsForDay(transactions, todayKey())
  const week = totalsForRange(transactions, 7, now)
  const ledgers = customerLedger(customers, transactions)
  const debtors = ledgers
    .filter((ledger) => ledger.balance > 0)
    .sort((a, b) => b.balance - a.balance)
    .map((ledger) => ({ name: ledger.customer.name, balance: ledger.balance }))

  return {
    todaySales: today.sales,
    todayExpenses: today.expenses,
    todayNet: today.net,
    todayCount: today.count,
    todaySalesCount: today.salesCount,
    todayCredit: today.credit,
    todayRepayment: today.repayment,
    totalOutstanding: totalOutstanding(ledgers),
    debtorCount: debtors.length,
    debtors,
    weekSales: week.sales,
    weekExpenses: week.expenses,
    weekNet: week.net,
  }
}
