import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type {
  AppData,
  Customer,
  NewTransactionInput,
  Settings,
  Transaction,
} from '../types'
import { balanceForCustomer } from '../lib/analytics'
import { formatINR, isoFromDateKey, uid } from '../lib/format'
import { createSeedData, DATA_VERSION, DEFAULT_SETTINGS, STORAGE_KEY } from '../lib/seed'

interface StoreValue {
  data: AppData
  customerById: (id?: string) => Customer | undefined
  addTransaction: (input: NewTransactionInput) => Transaction
  updateTransaction: (id: string, input: NewTransactionInput) => Transaction
  deleteTransaction: (id: string) => void
  addCustomer: (name: string, phone?: string) => Customer
  renameCustomer: (id: string, name: string) => void
  deleteCustomer: (id: string) => { ok: boolean; reason?: string }
  updateSettings: (patch: Partial<Settings>) => void
  resetDemoData: () => void
  clearAllData: () => void
}

const StoreContext = createContext<StoreValue | null>(null)

function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, ' ')
}

function sameName(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase()
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100
}

function loadData(): AppData {
  if (typeof window === 'undefined') return createSeedData()
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return createSeedData()
    const parsed = JSON.parse(raw) as Partial<AppData> | null
    if (!parsed || !Array.isArray(parsed.transactions) || !Array.isArray(parsed.customers)) {
      return createSeedData()
    }
    return {
      version: DATA_VERSION,
      transactions: parsed.transactions,
      customers: parsed.customers,
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
      },
    }
  } catch {
    return createSeedData()
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(loadData)
  const dataRef = useRef(data)

  const commit = useCallback((next: AppData) => {
    dataRef.current = next
    setData(next)
  }, [])

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    } catch {
      /* storage can be full or blocked; the app keeps working in memory */
    }
  }, [data])

  const customerById = useCallback((id?: string) => {
    if (!id) return undefined
    return dataRef.current.customers.find((customer) => customer.id === id)
  }, [])

  const addCustomer = useCallback(
    (name: string, phone?: string): Customer => {
      const cleanName = normalizeName(name)
      if (cleanName.length < 2) throw new Error('Enter a customer name with at least 2 characters.')
      const current = dataRef.current
      if (current.customers.some((customer) => sameName(customer.name, cleanName))) {
        throw new Error('A customer with this name already exists.')
      }
      const customer: Customer = {
        id: uid('cust'),
        name: cleanName,
        phone: phone?.trim() ? phone.trim() : undefined,
        createdAt: new Date().toISOString(),
      }
      commit({ ...current, customers: [...current.customers, customer] })
      return customer
    },
    [commit],
  )

  const renameCustomer = useCallback(
    (id: string, name: string) => {
      const cleanName = normalizeName(name)
      if (cleanName.length < 2) throw new Error('Enter a customer name with at least 2 characters.')
      const current = dataRef.current
      if (current.customers.some((customer) => customer.id !== id && sameName(customer.name, cleanName))) {
        throw new Error('Another customer already uses this name.')
      }
      commit({
        ...current,
        customers: current.customers.map((customer) =>
          customer.id === id ? { ...customer, name: cleanName } : customer,
        ),
      })
    },
    [commit],
  )

  const deleteCustomer = useCallback(
    (id: string) => {
      const current = dataRef.current
      const hasEntries = current.transactions.some((transaction) => transaction.customerId === id)
      if (hasEntries) {
        return {
          ok: false,
          reason: 'This customer has udhaar entries. Delete or reassign those entries first.',
        }
      }
      commit({ ...current, customers: current.customers.filter((customer) => customer.id !== id) })
      return { ok: true }
    },
    [commit],
  )

  const addTransaction = useCallback(
    (input: NewTransactionInput): Transaction => {
      const current = dataRef.current
      const amount = roundMoney(input.amount)
      if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error('Enter an amount greater than zero.')
      }

      let customers = current.customers
      let customerId: string | undefined

      if (input.type === 'credit' || input.type === 'repayment') {
        const name = normalizeName(input.customerName ?? '')
        const existing = input.customerId
          ? customers.find((customer) => customer.id === input.customerId)
          : customers.find((customer) => sameName(customer.name, name))

        if (existing) {
          customerId = existing.id
        } else if (name.length >= 2) {
          const created: Customer = {
            id: uid('cust'),
            name,
            createdAt: new Date().toISOString(),
          }
          customers = [...customers, created]
          customerId = created.id
        } else {
          throw new Error('Add the customer name so the khata stays correct.')
        }
      }

      if (input.type === 'repayment' && customerId) {
        const pending = balanceForCustomer(current.transactions, customerId)
        if (amount > pending && !input.allowNegativeBalance) {
          throw new Error(
            `This repayment is ${formatINR(amount)} but pending udhaar is ${formatINR(pending)}. Confirm "record anyway" to save it as an advance.`,
          )
        }
      }

      const now = new Date()
      const transaction: Transaction = {
        id: uid('tx'),
        type: input.type,
        amount,
        customerId,
        description: input.description.trim().slice(0, 80),
        date: isoFromDateKey(input.date),
        createdAt: now.toISOString(),
        source: input.source,
        rawText: input.rawText,
      }

      commit({
        ...current,
        customers,
        transactions: [transaction, ...current.transactions],
      })
      return transaction
    },
    [commit],
  )

  const updateTransaction = useCallback(
    (id: string, input: NewTransactionInput): Transaction => {
      const current = dataRef.current
      const existing = current.transactions.find((transaction) => transaction.id === id)
      if (!existing) throw new Error('That transaction no longer exists.')

      const amount = roundMoney(input.amount)
      if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error('Enter an amount greater than zero.')
      }

      let customers = current.customers
      let customerId: string | undefined

      if (input.type === 'credit' || input.type === 'repayment') {
        const name = normalizeName(input.customerName ?? '')
        const match = input.customerId
          ? customers.find((customer) => customer.id === input.customerId)
          : customers.find((customer) => sameName(customer.name, name))
        if (match) {
          customerId = match.id
        } else if (name.length >= 2) {
          const created: Customer = { id: uid('cust'), name, createdAt: new Date().toISOString() }
          customers = [...customers, created]
          customerId = created.id
        } else {
          throw new Error('Add the customer name so the khata stays correct.')
        }
      }

      if (input.type === 'repayment' && customerId) {
        const pending = balanceForCustomer(current.transactions, customerId, id)
        if (amount > pending && !input.allowNegativeBalance) {
          throw new Error(
            `This repayment is ${formatINR(amount)} but pending udhaar is ${formatINR(pending)}. Confirm "record anyway" to save it as an advance.`,
          )
        }
      }

      const updated: Transaction = {
        ...existing,
        type: input.type,
        amount,
        customerId,
        description: input.description.trim().slice(0, 80),
        date: isoFromDateKey(input.date),
        source: input.source,
        rawText: input.rawText ?? existing.rawText,
      }

      commit({
        ...current,
        customers,
        transactions: current.transactions.map((transaction) => (transaction.id === id ? updated : transaction)),
      })
      return updated
    },
    [commit],
  )

  const deleteTransaction = useCallback(
    (id: string) => {
      const current = dataRef.current
      commit({
        ...current,
        transactions: current.transactions.filter((transaction) => transaction.id !== id),
      })
    },
    [commit],
  )

  const updateSettings = useCallback(
    (patch: Partial<Settings>) => {
      const current = dataRef.current
      commit({ ...current, settings: { ...current.settings, ...patch } })
    },
    [commit],
  )

  const resetDemoData = useCallback(() => {
    commit(createSeedData())
  }, [commit])

  const clearAllData = useCallback(() => {
    const current = dataRef.current
    commit({ ...current, transactions: [], customers: [] })
  }, [commit])

  const value = useMemo<StoreValue>(
    () => ({
      data,
      customerById,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      addCustomer,
      renameCustomer,
      deleteCustomer,
      updateSettings,
      resetDemoData,
      clearAllData,
    }),
    [
      data,
      customerById,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      addCustomer,
      renameCustomer,
      deleteCustomer,
      updateSettings,
      resetDemoData,
      clearAllData,
    ],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): StoreValue {
  const context = useContext(StoreContext)
  if (!context) throw new Error('useStore must be used inside <StoreProvider>')
  return context
}
