import { ArrowDownLeft, ArrowUpRight, Receipt, ShoppingBag, type LucideIcon } from 'lucide-react'
import type { LanguageCode, TransactionType } from '../types'

export interface LanguageOption {
  code: LanguageCode
  label: string
  english: string
  short: string
  example: string
}

export const LANGUAGES: LanguageOption[] = [
  {
    code: 'bn-IN',
    label: 'বাংলা',
    english: 'Bengali',
    short: 'বাং',
    example: 'আজ ৫০০ টাকার জিনিস বেচা',
  },
  {
    code: 'hi-IN',
    label: 'हिन्दी',
    english: 'Hindi',
    short: 'हि',
    example: 'आज 500 रुपये का सामान बेचा',
  },
  {
    code: 'en-IN',
    label: 'English',
    english: 'English',
    short: 'EN',
    example: 'Aaj 500 rupaye ka saman becha',
  },
]

export function languageOption(code: LanguageCode): LanguageOption {
  return LANGUAGES.find((language) => language.code === code) ?? LANGUAGES[2]
}

export interface TypeMeta {
  label: string
  shortLabel: string
  description: string
  icon: LucideIcon
  /** +1 for money coming in, -1 for money going out. */
  sign: 1 | -1
  chip: string
  iconWrap: string
  bar: string
}

export const TYPE_META: Record<TransactionType, TypeMeta> = {
  sale: {
    label: 'Sale',
    shortLabel: 'Sale',
    description: 'Money received from selling goods',
    icon: ShoppingBag,
    sign: 1,
    chip: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
    iconWrap: 'bg-emerald-50 text-emerald-700',
    bar: 'bg-emerald-500',
  },
  expense: {
    label: 'Business expense',
    shortLabel: 'Expense',
    description: 'Money spent on the shop',
    icon: Receipt,
    sign: -1,
    chip: 'bg-orange-50 text-orange-700 ring-orange-100',
    iconWrap: 'bg-orange-50 text-orange-700',
    bar: 'bg-orange-400',
  },
  credit: {
    label: 'Udhaar given',
    shortLabel: 'Udhaar',
    description: 'Credit given to a customer',
    icon: ArrowUpRight,
    sign: -1,
    chip: 'bg-amber-50 text-amber-700 ring-amber-100',
    iconWrap: 'bg-amber-50 text-amber-700',
    bar: 'bg-amber-400',
  },
  repayment: {
    label: 'Udhaar repayment',
    shortLabel: 'Repayment',
    description: 'Customer paid back udhaar',
    icon: ArrowDownLeft,
    sign: 1,
    chip: 'bg-teal-50 text-teal-700 ring-teal-100',
    iconWrap: 'bg-teal-50 text-teal-700',
    bar: 'bg-teal-400',
  },
}

export const TRANSACTION_TYPES: TransactionType[] = ['sale', 'expense', 'credit', 'repayment']
