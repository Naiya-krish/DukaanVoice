import type { TransactionType } from '../types'
import { titleCaseWord } from './format'

export type QueryKind =
  | 'today_sales'
  | 'today_expenses'
  | 'balance'
  | 'total_udhaar'
  | 'transaction_count'
  | 'customer_dues'
  | 'help'

export interface TransactionIntent {
  kind: 'transaction'
  type: TransactionType | null
  amount: number | null
  customerName: string | null
  description: string
  rawText: string
}

export interface QueryIntent {
  kind: 'query'
  query: QueryKind
  customerName: string | null
  rawText: string
}

export interface UnknownIntent {
  kind: 'unknown'
  amount: number | null
  rawText: string
}

export type ParseResult = TransactionIntent | QueryIntent | UnknownIntent

const BN_DIGITS = '০১২৩৪৫৬৭৮৯'
const HI_DIGITS = '०१२३४५६७८९'

const NUMBER_WORDS: Record<string, number> = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
  ek: 1,
  ekti: 1,
  ekta: 1,
  do: 2,
  dui: 2,
  teen: 3,
  tin: 3,
  char: 4,
  chaar: 4,
  panch: 5,
  paanch: 5,
  pach: 5,
  chhe: 6,
  chhah: 6,
  che: 6,
  choy: 6,
  sat: 7,
  saat: 7,
  aath: 8,
  ath: 8,
  nau: 9,
  noy: 9,
  das: 10,
  dosh: 10,
  bees: 20,
  bish: 20,
  kuri: 20,
  pachaas: 50,
  pachas: 50,
  pachash: 50,
  ponchash: 50,
  sattor: 70,
  assi: 80,
  ashi: 80,
  nobboi: 90,
}

const MULTIPLIERS: Record<string, number> = {
  hundred: 100,
  hundreds: 100,
  sau: 100,
  so: 100,
  shô: 100,
  sho: 100,
  শ: 100,
  শো: 100,
  सौ: 100,
  thousand: 1000,
  thousands: 1000,
  hazaar: 1000,
  hazar: 1000,
  hajar: 1000,
  hajaar: 1000,
  হাজার: 1000,
  হাযার: 1000,
  हज़ार: 1000,
  हजार: 1000,
  lakh: 100000,
  lakhs: 100000,
  lac: 100000,
  লাখ: 100000,
  लाख: 100000,
}

const CURRENCY_PATTERN =
  /^(₹|rs\.?|inr|rupees?|rupaye|rupaya|rupiya|rupiye|rupai|taka|tak|tk|poisa|paisa|paise|টাকা|টাকার|রুপি|রুপী|रुपये|रुपया|रुपए|पैसा|পয়সা)$/u

interface Token {
  raw: string
  clean: string
  currency: boolean
}

function stripToken(raw: string): string {
  // Combining marks (matras) are part of the word in Devanagari/Bengali, so keep \p{M}.
  return raw.replace(/^[^\p{L}\p{N}\p{M}]+|[^\p{L}\p{N}\p{M}]+$/gu, '').toLowerCase()
}

export function normalizeText(input: string): string {
  const withDigits = input
    .replace(/[০-৯]/g, (char) => String(BN_DIGITS.indexOf(char)))
    .replace(/[०-९]/g, (char) => String(HI_DIGITS.indexOf(char)))
  return withDigits
    .replace(/[₹]/g, ' ₹ ')
    .replace(/(\d),(?=\d)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}

function tokenize(text: string): Token[] {
  return text
    .split(' ')
    .filter(Boolean)
    .map((raw) => {
      const clean = stripToken(raw)
      return {
        raw,
        clean,
        currency: raw.includes('₹') || CURRENCY_PATTERN.test(clean),
      }
    })
}

interface AmountCandidate {
  value: number
  score: number
  startIndex: number
}

/** Finds the most likely rupee amount in an utterance, or null when none is stated. */
export function extractAmount(tokens: Token[]): number | null {
  const candidates: AmountCandidate[] = []

  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i]
    if (!token.clean) continue

    if (/^\d+(?:\.\d+)?$/.test(token.clean)) {
      let value = Number(token.clean)
      let end = i + 1
      const next = tokens[i + 1]
      if (next && MULTIPLIERS[next.clean] !== undefined) {
        value *= MULTIPLIERS[next.clean]
        end = i + 2
      }
      const adjacentCurrency = Boolean(token.currency || tokens[i - 1]?.currency || tokens[end]?.currency)
      candidates.push({ value, score: 2 + (adjacentCurrency ? 4 : 0), startIndex: i })
      i = end - 1
      continue
    }

    if (NUMBER_WORDS[token.clean] !== undefined || MULTIPLIERS[token.clean] !== undefined) {
      let index = i
      let total = 0
      let current = 0
      let sawNumber = false
      while (index < tokens.length) {
        const currentToken = tokens[index].clean
        if (NUMBER_WORDS[currentToken] !== undefined) {
          current += NUMBER_WORDS[currentToken]
          sawNumber = true
        } else if (MULTIPLIERS[currentToken] !== undefined) {
          current = (current || 1) * MULTIPLIERS[currentToken]
          total += current
          current = 0
          sawNumber = true
        } else {
          break
        }
        index += 1
      }
      const value = total + current
      if (sawNumber && value > 0) {
        const adjacentCurrency = Boolean(tokens[i - 1]?.currency || tokens[index]?.currency)
        candidates.push({ value, score: 1 + (adjacentCurrency ? 4 : 0), startIndex: i })
      }
      i = index - 1
    }
  }

  const usable = candidates.filter((candidate) => candidate.value > 0 && candidate.value < 100000000)
  if (usable.length === 0) return null
  usable.sort((a, b) => b.score - a.score || b.value - a.value || a.startIndex - b.startIndex)
  return Math.round(usable[0].value * 100) / 100
}

function hasAny(text: string, words: string[]): boolean {
  return words.some((word) => text.includes(word))
}

const REPAYMENT_WORDS = [
  'wapas',
  'wapes',
  'wapis',
  'wapasi',
  'firta',
  'fert',
  'ফিরি',
  'ফিরে',
  'ফেরত',
  'শোধ',
  'फिरता',
  'वापस',
  'लौटा',
  'चुका',
  'repay',
  'repaid',
  'paid back',
  'pay back',
  'returned',
  'return ',
  'settled',
]

const CREDIT_WORDS = [
  'udhaar',
  'udhar',
  'udhari',
  'udhaari',
  'baki',
  'বাকি',
  'বাকী',
  'ধার',
  'উধার',
  'उधार',
  'उधारी',
  'बाकी',
  'credit',
  'khata',
  'on account',
  'লিয়েছে',
  'নিয়েছে',
  'লিয়েছে',
  'लिया',
  'liya',
]

const EXPENSE_WORDS = [
  'kharid',
  'kharida',
  'kharidlam',
  'kina',
  'kena',
  'kinlam',
  'kinlam',
  'kharach',
  'kharcha',
  'khoroch',
  'খরচ',
  'কিন',
  'কেনা',
  'কিনলাম',
  'কিনেছি',
  'ক্রয়',
  'খরিদ',
  'खर्च',
  'खरीद',
  'expense',
  'expenses',
  'spent',
  'spend',
  'bought',
  'buy',
  'purchase',
]

const SALE_WORDS = [
  'becha',
  'bechi',
  'bechlam',
  'beche',
  'bech',
  'bikri',
  'bikroy',
  'bikri',
  'বিক্রি',
  'বেচা',
  'বেচ',
  'বিক্রয়',
  'बेचा',
  'बेच',
  'बिक्री',
  'sold',
  'sell',
  'sale',
  'sales',
  'revenue',
]

export function detectTransactionType(text: string): TransactionType | null {
  if (hasAny(text, REPAYMENT_WORDS)) return 'repayment'
  if (hasAny(text, CREDIT_WORDS)) return 'credit'
  if (hasAny(text, EXPENSE_WORDS)) return 'expense'
  if (hasAny(text, SALE_WORDS)) return 'sale'
  return null
}

const QUESTION_WORDS = [
  'kitni',
  'kitna',
  'kitne',
  'koto',
  'কত',
  'कितनी',
  'कितना',
  'कितने',
  'how much',
  'how many',
  'what is',
  "what's",
  'batao',
  'bata',
  'bataye',
  'bolo',
  'বল',
  'বলো',
  'बताओ',
  'बताइए',
  'hisaab',
  'hisab',
  'hisheb',
  'হিসাব',
  'হিসেব',
  'हिसाब',
  'summary',
  'janna',
  'জানতে',
  'जानना',
]

export function detectQuery(text: string): QueryKind | null {
  const asksQuestion = hasAny(text, QUESTION_WORDS) || text.includes('?')
  if (text.includes('what can you do') || text.includes('help me')) return 'help'
  if (!asksQuestion) return null

  const aboutUdhaar = hasAny(text, ['udhaar', 'udhar', 'baki', 'বাকি', 'ধার', 'उधार', 'बाकी', 'credit', 'khata'])
  const aboutSales = hasAny(text, ['sale', 'sales', 'bikri', 'bikroy', 'বিক্রি', 'বিক্রয়', 'बिक्री', 'becha', 'বেচা'])
  const aboutExpenses = hasAny(text, ['kharach', 'kharcha', 'খরচ', 'खर्च', 'expense'])
  const aboutBalance = hasAny(text, [
    'balance',
    'hisaab',
    'hisab',
    'hisheb',
    'হিসাব',
    'হিসেব',
    'हिसाब',
    'kamaya',
    'কমাই',
    'कमाया',
    'earn',
    'earned',
    'make',
    'made',
    'profit',
    'labh',
    'লাভ',
    'लाभ',
    'bacha',
    'minus',
    'net',
  ])

  if (aboutBalance) return 'balance'
  if (aboutUdhaar) return 'total_udhaar'
  if (aboutSales) return 'today_sales'
  if (aboutExpenses) return 'today_expenses'
  if (hasAny(text, ['transaction', 'len den', 'লেনদেন', 'लेनदेन', 'entry', 'bill'])) {
    return 'transaction_count'
  }
  if (hasAny(text, ['customer', 'kake', 'কাকে', 'কতজন', 'किसको', 'कौन'])) return 'customer_dues'
  return null
}

const ITEM_MAP: Record<string, string> = {
  tel: 'Oil',
  তেল: 'Oil',
  तेल: 'Oil',
  saman: 'Goods',
  সामान: 'Goods',
  সামান: 'Goods',
  सामान: 'Goods',
  jinis: 'Goods',
  jinish: 'Goods',
  জিনিস: 'Goods',
  चीज़: 'Goods',
  chawal: 'Rice',
  chal: 'Rice',
  চাল: 'Rice',
  चावल: 'Rice',
  doodh: 'Milk',
  dudh: 'Milk',
  দুধ: 'Milk',
  दूध: 'Milk',
  chini: 'Sugar',
  চিনি: 'Sugar',
  चीनी: 'Sugar',
  ata: 'Flour',
  atta: 'Flour',
  আটা: 'Flour',
  आटा: 'Flour',
  maida: 'Flour',
  sabun: 'Soap',
  সাবান: 'Soap',
  साबुन: 'Soap',
  cha: 'Tea',
  chai: 'Tea',
  চা: 'Tea',
  चाय: 'Tea',
  biscuit: 'Biscuits',
  biskut: 'Biscuits',
  বিস্কুট: 'Biscuits',
  बिस्कुट: 'Biscuits',
  dal: 'Lentils',
  ডাল: 'Lentils',
  दाल: 'Lentils',
  ghee: 'Ghee',
  ঘি: 'Ghee',
  घी: 'Ghee',
  masala: 'Spices',
  মসলা: 'Spices',
  मसाला: 'Spices',
  dim: 'Eggs',
  ডিম: 'Eggs',
  अंडा: 'Eggs',
  alu: 'Potatoes',
  আলু: 'Potatoes',
  आलू: 'Potatoes',
  peyaj: 'Onions',
  পেঁয়াজ: 'Onions',
  प्याज: 'Onions',
  ruti: 'Bread',
  রুটি: 'Bread',
  रोटी: 'Bread',
  sabji: 'Vegetables',
  সবজি: 'Vegetables',
  सब्जी: 'Vegetables',
}

const ITEM_WORDS = new Set(Object.keys(ITEM_MAP))

const NAME_STOPWORDS = new Set([
  'aaj',
  'aj',
  'kal',
  'today',
  'yesterday',
  'the',
  'a',
  'an',
  'of',
  'for',
  'from',
  'to',
  'and',
  'on',
  'in',
  'at',
  'my',
  'me',
  'i',
  'mera',
  'meri',
  'mere',
  'amar',
  'ami',
  'main',
  'mujhe',
  'shop',
  'dukaan',
  'dukan',
  'store',
  'customer',
  'grahak',
  'গ্রাহক',
  'ग्राहक',
  'আজ',
  'আমার',
  'আমি',
  'आज',
  'मेरा',
  'मैं',
  'दुकान',
  'का',
  'की',
  'के',
  'को',
  'ने',
  'से',
  'में',
  'पर',
  'है',
  'हैं',
  'था',
  'थी',
  'হয়েছে',
  'हुआ',
  'हुई',
  'লिया',
  'लिया',
  'दिया',
  'দিয়া',
  'दिए',
  'दी',
  'নিলাম',
  'নিয়েছে',
  'নিয়েছি',
  'লিয়েছে',
  'দিয়েছে',
  'দিয়েছি',
  'দিলাম',
  'फिरিय়ে',
  'ফিরিয়ে',
  'ফিরিয়েছে',
  'শোধ',
  'টাকা',
  'টাকার',
  'ধার',
  'বাকি',
  'রুপি',
  'रुपये',
  'रुपया',
  'रुपए',
  'उधार',
  'बाकी',
  'খরচ',
  'खर्च',
  'खरीदा',
  'বেচা',
  'बेचा',
  'দিলাম',
  'केना',
  'কেনা',
])

const DESCRIPTION_STOPWORDS = new Set([
  ...NAME_STOPWORDS,
  'was',
  'were',
  'is',
  'are',
  'gave',
  'give',
  'gives',
  'took',
  'take',
  'borrowed',
  'paid',
  'pay',
  'repay',
  'repaid',
  'returned',
  'settled',
  'sold',
  'sell',
  'sale',
  'sales',
  'expense',
  'expenses',
  'spent',
  'spend',
  'bought',
  'buy',
  'purchase',
  'kharid',
  'kharida',
  'kharidlam',
  'kina',
  'kena',
  'kinlam',
  'kharach',
  'kharcha',
  'khoroch',
  'udhaar',
  'udhar',
  'udhari',
  'udhaari',
  'baki',
  'credit',
  'khata',
  'liya',
  'liye',
  'diya',
  'diye',
  'dilam',
  'dilo',
  'nilam',
  'niyechhe',
  'liyechhe',
  'wapas',
  'wapes',
  'wapis',
  'wapasi',
  'firta',
  'fert',
  'return',
  'rupaye',
  'rupaya',
  'rupee',
  'rupees',
  'taka',
  'takar',
  'tk',
  'rs',
  'inr',
  'poisa',
  'paisa',
  'paise',
  'ka',
  'ke',
  'ki',
  'ko',
  'ne',
  'se',
  'theke',
  'par',
  'pe',
  'some',
  'bech',
  'becha',
  'bechi',
  'bechlam',
  'beche',
  'bikri',
  'bikroy',
  'বিক্রি',
  'বেচা',
  'বেচ',
  'বিক্রয়',
  'बेचा',
  'बेच',
  'बिक्री',
  'খরচ',
  'কিন',
  'ক্রয়',
  'খরিদ',
  'खर्च',
  'खरीद',
  'বাকি',
  'বাকী',
  'ধার',
  'উধার',
  'उधार',
  'उधारी',
  'बाकी',
  'ফিরি',
  'ফিরে',
  'ফেরত',
  'শোধ',
  'वापस',
  'लौटा',
  'चुका',
  'টাকা',
  'টাকার',
  'রুপি',
  'रुपये',
  'रुपया',
  'रुपए',
  'পয়সা',
  'পैসা',
  'পैসা',
])

function validName(candidate: string): string | null {
  const cleaned = candidate.replace(/[.,!?;:"'()]/g, ' ').replace(/\s+/g, ' ').trim()
  if (cleaned.length < 2 || cleaned.length > 30) return null
  const tokens = cleaned.split(' ').filter(Boolean)
  const filtered = tokens.filter((token) => {
    const lower = token.toLowerCase()
    if (NAME_STOPWORDS.has(lower)) return false
    if (NUMBER_WORDS[lower] !== undefined || MULTIPLIERS[lower] !== undefined) return false
    if (CURRENCY_PATTERN.test(lower) || ITEM_WORDS.has(lower)) return false
    if (REPAYMENT_WORDS.includes(lower) || CREDIT_WORDS.includes(lower)) return false
    if (EXPENSE_WORDS.includes(lower) || SALE_WORDS.includes(lower)) return false
    return true
  })
  if (filtered.length === 0) return null
  return filtered
    .slice(0, 2)
    .map((token) => titleCaseWord(token))
    .join(' ')
}

const NATIVE_NAME_PATTERNS = [
  /([\u0980-\u09FF][\u0980-\u09FF\s]{0,24}?)\s*কে/u,
  /([\u0980-\u09FF][\u0980-\u09FF\s]{0,24}?)\s*থেকে/u,
  /([\u0900-\u097F][\u0900-\u097F\s]{0,24}?)\s*ने/u,
  /([\u0900-\u097F][\u0900-\u097F\s]{0,24}?)\s*को/u,
  /([\u0900-\u097F][\u0900-\u097F\s]{0,24}?)\s*से/u,
]

const LATIN_NAME_PATTERNS = [
  /\b([A-Za-z][A-Za-z.]*(?:\s+[A-Za-z][A-Za-z.]*)?)\s+(?:ne|ko|ke|se|theke)\b/i,
  /\b(?:gave|give|gives|paid|lent|to|from)\s+([A-Za-z][A-Za-z.]*(?:\s+[A-Za-z][A-Za-z.]*)?)\b/i,
  /\b([A-Za-z][A-Za-z.]*(?:\s+[A-Za-z][A-Za-z.]*)?)\s+(?:took|borrowed|owes?|repaid|paid)\b/i,
]

export function extractCustomerName(rawText: string, forType: TransactionType | null): string | null {
  if (forType !== 'credit' && forType !== 'repayment' && forType !== null) return null
  const text = normalizeText(rawText)

  for (const pattern of NATIVE_NAME_PATTERNS) {
    const match = text.match(pattern)
    if (match?.[1]) {
      const name = validName(match[1])
      if (name) return name
    }
  }

  for (const pattern of LATIN_NAME_PATTERNS) {
    const match = text.match(pattern)
    if (match?.[1]) {
      const name = validName(match[1])
      if (name) return name
    }
  }

  // Native-script fallback: first meaningful word (names are not capitalised in these scripts).
  for (const token of text.split(' ')) {
    if (!/[\u0980-\u09FF\u0900-\u097F]/.test(token)) continue
    const name = validName(token)
    if (name) return name
  }

  // Latin fallback: only clearly capitalised words, so "aaj 500 ka saman" cannot invent a name.
  const capitalised = rawText.match(/\b[A-Z][a-z]{1,20}\b/g)
  if (capitalised) {
    for (const word of capitalised) {
      const name = validName(word)
      if (name) return name
    }
  }

  return null
}

export function extractDescription(normalized: string, customerName: string | null): string {
  const customerTokens = new Set((customerName ?? '').toLowerCase().split(/\s+/).filter(Boolean))
  const words = normalized
    .split(' ')
    .map((word) => stripToken(word))
    .filter(Boolean)
  const kept: string[] = []
  const isCustomerToken = (word: string) => {
    if (customerTokens.has(word)) return true
    // Bengali/Hindi suffixes attach to the name: রাহুলকে, देवीको...
    return Array.from(customerTokens).some((token) => token.length >= 2 && word.startsWith(token))
  }
  for (const word of words) {
    if (/^\d+(?:\.\d+)?$/.test(word)) continue
    if (NUMBER_WORDS[word] !== undefined || MULTIPLIERS[word] !== undefined) continue
    if (DESCRIPTION_STOPWORDS.has(word)) continue
    if (isCustomerToken(word)) continue
    if (CURRENCY_PATTERN.test(word)) continue
    if (word.length < 2) continue
    kept.push(word)
  }
  const unique = Array.from(new Set(kept)).slice(0, 4)
  return unique.map((word) => ITEM_MAP[word] ?? titleCaseWord(word)).join(' ').slice(0, 60)
}

export function parseUtterance(input: string): ParseResult {
  const rawText = input.trim()
  if (!rawText) return { kind: 'unknown', amount: null, rawText }

  const normalized = normalizeText(rawText)
  const lower = normalized.toLowerCase()
  const tokens = tokenize(normalized)
  const amount = extractAmount(tokens)

  const query = detectQuery(lower)
  if (query && (amount === null || query === 'balance' || query === 'total_udhaar' || query === 'help')) {
    const wantsCustomer = query === 'total_udhaar' || query === 'customer_dues'
    const customerName = wantsCustomer ? extractCustomerName(rawText, 'credit') : null
    return { kind: 'query', query, customerName, rawText }
  }

  const type = detectTransactionType(lower)
  if (!type) return { kind: 'unknown', amount, rawText }

  const customerName = type === 'credit' || type === 'repayment' ? extractCustomerName(rawText, type) : null
  const description = extractDescription(normalized, customerName)
  return { kind: 'transaction', type, amount, customerName, description, rawText }
}

/** Detects the customer a question is about, e.g. "Rahul ka udhaar kitna hai". */
export function extractQueryCustomer(rawText: string): string | null {
  const text = normalizeText(rawText)
  const patterns = [
    /([A-Za-z][A-Za-z.]*)\s+(?:ka|ki|ke|er)\s+(?:udhaar|udhar|baki|balance|credit)/i,
    /([\u0900-\u097F]{2,})\s*(?:का|की|के)\s*(?:उधार|उधारी|बाकी|हिसाब)/u,
    /([\u0980-\u09FF]{2,}?)\s*(?:এর|র)\s*(?:ধার|বাকি|হিসাব)/u,
  ]
  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match?.[1]) {
      const name = validName(match[1])
      if (name) return name
    }
  }
  return null
}
