import type { LanguageCode, Transaction, TransactionType } from '../types'
import type { BusinessSummary, CustomerLedger } from './analytics'
import { formatINR } from './format'

export const EXAMPLE_COMMANDS: Record<LanguageCode, string[]> = {
  'bn-IN': [
    'আজ ৫০০ টাকার জিনিস বেচা',
    'আজ ২০০ টাকার তেল কেনা',
    'রাহুল ৩০০ টাকা ধার নিয়েছে',
    'রাহুল ১০০ টাকা ফিরিয়ে দিয়েছে',
    'আজ কত বিক্রি হয়েছে?',
    'মোট বাকি কত?',
  ],
  'hi-IN': [
    'आज 500 रुपये का सामान बेचा',
    'आज 200 रुपये का तेल खरीदा',
    'राहुल ने 300 रुपये उधार लिया',
    'राहुल ने 100 रुपये वापस दिए',
    'आज कितनी बिक्री हुई?',
    'मेरा कुल उधार कितना है?',
  ],
  'en-IN': [
    'Aaj 500 rupaye ka saman becha',
    'Aaj 200 rupaye ka tel kharida',
    'Rahul ne 300 rupaye udhaar liya',
    'Rahul ne 100 rupaye wapas diye',
    'Aaj kitni sale hui?',
    'Mera total udhaar kitna hai?',
  ],
}

export function greetingMessage(lang: LanguageCode): string {
  switch (lang) {
    case 'bn-IN':
      return 'নমস্কার! মাইকে চাপ দিন আর বলুন — বিক্রি, খরচ বা ধার। আমি বুঝে নিয়ে সেভ করার আগে জিজ্ঞাসা করব।'
    case 'hi-IN':
      return 'नमस्ते! माइक दबाइए और बोलिए — बिक्री, खर्च या उधार। मैं समझकर सेव करने से पहले पूछूँगा।'
    default:
      return 'Namaste! Tap the microphone and tell me about a sale, an expense or udhaar. I will repeat what I understood before saving.'
  }
}

export function typeLabelFor(type: TransactionType, lang: LanguageCode): string {
  const labels: Record<TransactionType, Record<LanguageCode, string>> = {
    sale: { 'bn-IN': 'বিক্রি', 'hi-IN': 'बिक्री', 'en-IN': 'sale' },
    expense: { 'bn-IN': 'খরচ', 'hi-IN': 'खर्च', 'en-IN': 'expense' },
    credit: { 'bn-IN': 'ধার', 'hi-IN': 'उधार', 'en-IN': 'udhaar' },
    repayment: { 'bn-IN': 'ফেরত', 'hi-IN': 'वापसी', 'en-IN': 'repayment' },
  }
  return labels[type][lang]
}

interface IntentLike {
  type: TransactionType | null
  amount: number | null
  customerName: string | null
  description: string
}

export function intentMessage(intent: IntentLike, lang: LanguageCode): string {
  const amount = intent.amount !== null ? formatINR(intent.amount) : ''
  const desc = intent.description ? ` (${intent.description})` : ''
  const name = intent.customerName ?? ''

  if (!intent.type) {
    return lang === 'bn-IN'
      ? 'টাকার পরিমাণ বুঝেছি, কিন্তু এটি বিক্রি, খরচ, ধার না ফেরত — বুঝতে পারিনি। নিচে বেছে নিন।'
      : lang === 'hi-IN'
        ? 'राशि समझ गया, लेकिन यह बिक्री, खर्च, उधार या वापसी है — समझ नहीं पाया। नीचे चुनिए।'
        : 'I caught the amount, but I am not sure whether this was a sale, an expense, udhaar or a repayment. Please choose below.'
  }

  switch (intent.type) {
    case 'sale':
      if (lang === 'bn-IN') return `আমি ${amount}${desc} বিক্রি বুঝেছি। লেনদেনটি সেভ করব?`
      if (lang === 'hi-IN') return `मैंने ${amount}${desc} की बिक्री समझी। क्या यह लेनदेन सेव करूँ?`
      return `I understood a sale of ${amount}${desc}. Should I save this transaction?`
    case 'expense':
      if (lang === 'bn-IN') return `আমি ${amount}${desc} খরচ বুঝেছি। লেনদেনটি সেভ করব?`
      if (lang === 'hi-IN') return `मैंने ${amount}${desc} का खर्च समझा। क्या यह लेनदेन सेव करूँ?`
      return `I understood a business expense of ${amount}${desc}. Should I save this transaction?`
    case 'credit':
      if (lang === 'bn-IN') return `${name}-কে ${amount} ধার দিয়েছেন। সেভ করব?`
      if (lang === 'hi-IN') return `${name} को ${amount} उधार दिया। क्या सेव करूँ?`
      return `I understood ${amount} credit given to ${name}. Should I save this transaction?`
    case 'repayment':
      if (lang === 'bn-IN') return `${name} ${amount} ফেরত দিয়েছেন। সেভ করব?`
      if (lang === 'hi-IN') return `${name} ने ${amount} वापस दिए। क्या सेव करूँ?`
      return `I understood a repayment of ${amount} from ${name}. Should I save this repayment?`
  }
}

export type ClarifyField = 'amount' | 'type' | 'customer'

export function clarifyMessage(field: ClarifyField, lang: LanguageCode): string {
  if (field === 'amount') {
    if (lang === 'bn-IN') return 'কত টাকা? অনুগ্রহ করে টাকার পরিমাণ বলুন, যেমন "৫০০ টাকা"।'
    if (lang === 'hi-IN') return 'कितने रुपये? कृपया राशि बताइए, जैसे "500 रुपये"।'
    return 'How much was this for? Please say the amount, for example "500 rupees".'
  }
  if (field === 'customer') {
    if (lang === 'bn-IN') return 'এটি কার ধার? গ্রাহকের নাম বলুন।'
    if (lang === 'hi-IN') return 'यह किसका उधार है? ग्राहक का नाम बताइए।'
    return 'Whose udhaar is this? Please tell me the customer name.'
  }
  if (lang === 'bn-IN') return 'এটি বিক্রি, খরচ, ধার না ফেরত — নিচে বেছে নিন।'
  if (lang === 'hi-IN') return 'यह बिक्री, खर्च, उधार या वापसी है? नीचे चुनिए।'
  return 'Was this a sale, an expense, udhaar or a repayment? Please choose below.'
}

export function unknownMessage(lang: LanguageCode, amount: number | null): string {
  const amountPart = amount !== null ? ` ${formatINR(amount)}` : ''
  if (lang === 'bn-IN') {
    return `আমি${amountPart} বুঝেছি, কিন্তু কী লেনদেন তা বুঝতে পারিনি। বলুন যেমন "আজ ৫০০ টাকার জিনিস বেচা" বা "রাহুল ৩০০ টাকা ধার নিয়েছে"।`
  }
  if (lang === 'hi-IN') {
    return `मैंने${amountPart} सुना, लेकिन लेनदेन समझ नहीं पाया। ऐसे कहिए: "आज 500 रुपये का सामान बेचा" या "राहुल ने 300 रुपये उधार लिया"।`
  }
  return `I heard${amountPart}, but I could not tell what kind of entry it was. Try: "Aaj 500 rupaye ka saman becha" or "Rahul ne 300 rupaye udhaar liya".`
}

export interface QueryContext {
  summary: BusinessSummary
  ledgers: CustomerLedger[]
}

export function answerQuery(
  query: string,
  context: QueryContext,
  lang: LanguageCode,
  customerName?: string | null,
): string {
  const { summary, ledgers } = context
  const customer = customerName
    ? ledgers.find((ledger) => ledger.customer.name.toLowerCase() === customerName.toLowerCase())
    : undefined

  if (customerName && !customer && query === 'total_udhaar') {
    if (lang === 'bn-IN') return `${customerName}-এর নামে কোনো বাকি নেই।`
    if (lang === 'hi-IN') return `${customerName} के नाम पर कोई उधार नहीं है।`
    return `I could not find any pending udhaar for ${customerName}.`
  }

  switch (query) {
    case 'today_sales': {
      if (summary.todaySalesCount === 0) {
        if (lang === 'bn-IN') return 'আজ এখনও কোনো বিক্রি রেকর্ড হয়নি।'
        if (lang === 'hi-IN') return 'आज अभी कोई बिक्री दर्ज नहीं हुई है।'
        return 'No sales recorded today yet.'
      }
      if (lang === 'bn-IN') {
        return `আজকের মোট বিক্রি ${formatINR(summary.todaySales)}, ${summary.todaySalesCount}টি বিক্রি রেকর্ড হয়েছে।`
      }
      if (lang === 'hi-IN') {
        return `आज की कुल बिक्री ${formatINR(summary.todaySales)} है, ${summary.todaySalesCount} बिक्री दर्ज हुई।`
      }
      return `Today's sales are ${formatINR(summary.todaySales)} from ${summary.todaySalesCount} recorded sale${
        summary.todaySalesCount === 1 ? '' : 's'
      }.`
    }
    case 'today_expenses': {
      if (lang === 'bn-IN') return `আজকের রেকর্ড করা খরচ ${formatINR(summary.todayExpenses)}।`
      if (lang === 'hi-IN') return `आज का दर्ज खर्च ${formatINR(summary.todayExpenses)} है।`
      return `Today's recorded business expenses are ${formatINR(summary.todayExpenses)}.`
    }
    case 'balance': {
      if (summary.todayCount === 0) {
        if (lang === 'bn-IN') return 'আজ কোনো লেনদেন নেই, তাই হিসাব শূন্য।'
        if (lang === 'hi-IN') return 'आज कोई लेनदेन नहीं है, इसलिए हिसाब शून्य है।'
        return 'Nothing is recorded today yet, so the figure is ₹0.'
      }
      if (lang === 'bn-IN') {
        return `আজকের বিক্রি ${formatINR(summary.todaySales)}, রেকর্ড করা খরচ ${formatINR(
          summary.todayExpenses,
        )}। বিক্রি বাদ খরচ = ${formatINR(summary.todayNet)}। এটি অ্যাকাউন্টিং লাভ নয়।`
      }
      if (lang === 'hi-IN') {
        return `आज की बिक्री ${formatINR(summary.todaySales)}, दर्ज खर्च ${formatINR(
          summary.todayExpenses,
        )}। बिक्री में से खर्च घटाने पर ${formatINR(summary.todayNet)} बचते हैं। यह अकाउंटिंग मुनाफ़ा नहीं है।`
      }
      return `Today's sales are ${formatINR(summary.todaySales)} and recorded expenses are ${formatINR(
        summary.todayExpenses,
      )}. Sales minus recorded expenses is ${formatINR(summary.todayNet)}. This is not accounting profit.`
    }
    case 'total_udhaar': {
      if (customer) {
        if (lang === 'bn-IN') return `${customer.customer.name}-এর কাছে ${formatINR(customer.balance)} বাকি আছে।`
        if (lang === 'hi-IN') return `${customer.customer.name} पर ${formatINR(customer.balance)} उधार बाकी है।`
        return `${customer.customer.name} has ${formatINR(customer.balance)} pending udhaar.`
      }
      if (lang === 'bn-IN') {
        return `মোট বাকি ${formatINR(summary.totalOutstanding)}, ${summary.debtorCount} জন গ্রাহকের কাছে।`
      }
      if (lang === 'hi-IN') {
        return `कुल बकाया उधार ${formatINR(summary.totalOutstanding)} है, ${summary.debtorCount} ग्राहकों के नाम पर।`
      }
      return `Total pending udhaar is ${formatINR(summary.totalOutstanding)} across ${summary.debtorCount} customer${
        summary.debtorCount === 1 ? '' : 's'
      }.`
    }
    case 'transaction_count': {
      if (lang === 'bn-IN') return `আজ ${summary.todayCount}টি লেনদেন রেকর্ড হয়েছে।`
      if (lang === 'hi-IN') return `आज ${summary.todayCount} लेनदेन दर्ज हुए हैं।`
      return `You have ${summary.todayCount} transaction${summary.todayCount === 1 ? '' : 's'} recorded today.`
    }
    case 'customer_dues': {
      if (summary.debtors.length === 0) {
        if (lang === 'bn-IN') return 'সব গ্রাহকের বাকি শোধ হয়ে গেছে।'
        if (lang === 'hi-IN') return 'सभी ग्राहकों का उधार चुका दिया गया है।'
        return 'All customer udhaar is settled.'
      }
      const list = summary.debtors
        .slice(0, 3)
        .map((debtor) => `${debtor.name} ${formatINR(debtor.balance)}`)
        .join(', ')
      if (lang === 'bn-IN') return `বাকি আছে: ${list}।`
      if (lang === 'hi-IN') return `बकाया है: ${list}।`
      return `Pending udhaar: ${list}.`
    }
    case 'help':
      if (lang === 'bn-IN') {
        return 'আপনি বলতে পারেন: "আজ ৫০০ টাকার জিনিস বেচা", "২০০ টাকার তেল কেনা", "রাহুল ৩০০ টাকা ধার নিয়েছে", "রাহুল ১০০ টাকা ফিরিয়ে দিয়েছে"।'
      }
      if (lang === 'hi-IN') {
        return 'आप कह सकते हैं: "आज 500 रुपये का सामान बेचा", "200 रुपये का तेल खरीदा", "राहुल ने 300 रुपये उधार लिया", "राहुल ने 100 रुपये वापस दिए"।'
      }
      return 'You can say: "Aaj 500 rupaye ka saman becha", "Aaj 200 rupaye ka tel kharida", "Rahul ne 300 rupaye udhaar liya", or "Rahul ne 100 rupaye wapas diye".'
    default:
      return unknownMessage(lang, null)
  }
}

export function savedMessage(
  transaction: Transaction,
  customerName: string | null | undefined,
  lang: LanguageCode,
): string {
  const amount = formatINR(transaction.amount)
  const label = typeLabelFor(transaction.type, lang)
  if (lang === 'bn-IN') {
    return `সেভ হয়েছে — ${amount} ${label}${customerName ? ` (${customerName})` : ''}।`
  }
  if (lang === 'hi-IN') {
    return `सेव हो गया — ${amount} ${label}${customerName ? ` (${customerName})` : ''}।`
  }
  return `Saved — ${amount} ${label}${customerName ? ` for ${customerName}` : ''} recorded.`
}
