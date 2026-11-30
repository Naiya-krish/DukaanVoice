# DukaanVoice

**Your Smart Voice-First Shop Assistant**
_Manage your business. Just speak._

DukaanVoice is a mobile-first web app that lets small Indian shopkeepers record sales,
expenses, customer credit (udhaar) and repayments by speaking naturally in **Bengali,
Hindi or English** — instead of typing into complicated accounting software.

This is a working prototype built for the **Scaler × Wispr India voice-first challenge**.
It runs completely locally: no paid AI API, no `.env` file, no account.

---

## 1. What actually works

- **Voice-first entry** using the browser Web Speech API (`bn-IN`, `hi-IN`, `en-IN`), with live
  interim transcription and a full typed-input fallback when the microphone or API is unavailable.
- **Local rule-based intent parser** that extracts transaction type, amount, customer name and
  description from natural Bengali/Hindi/English phrases, and asks for clarification instead of
  inventing missing details.
- **Confirmation before saving**: preview card → Confirm / Edit details / Cancel.
- **Dashboard** with today's sales, expenses, sales-minus-recorded-expenses, pending udhaar,
  transaction counts, 7/30-day sales vs expense chart and recent activity.
- **Udhaar manager** with customers, credit, repayments, per-customer balances, history, search,
  rename and delete safeguards.
- **Transactions page** with filters, search, grouped day totals, edit and delete (with confirmation).
- **Persistence** in `localStorage` — survives refresh and browser restart.
- **Sample data** on the previous six days so today starts empty and the demo flow is clean.
- **Assistant questions** answered from stored records ("Aaj kitni sale hui?", "Mera total udhaar kitna hai?").
- Optional **spoken confirmations** (off by default) in the selected language.

Nothing is faked: every figure and chart is derived from the transactions that are actually stored.

---

## 2. Run it

### Option A — Docker (recommended, matches submission requirements)

```bash
docker compose up --build
```

Open <http://localhost:3000>. Port 3000 serves the production build of the real app.
No API keys or `.env` file are needed.

### Option B — Local Node

```bash
npm install
npm run dev          # http://localhost:3000
```

Production build:

```bash
npm run build        # typecheck + Vite production build
npm start            # serves dist/ on http://localhost:3000
```

`npm start` uses the dependency-free `server.mjs` static server (SPA fallback included), which is
the exact command the Docker runtime uses.

### Browser notes for voice

- Chrome or Edge desktop/Android give the best Bengali, Hindi and English recognition.
- Safari supports it with mixed reliability; Firefox currently does not expose the API.
- Speech recognition in Chrome uses an online recogniser, so the mic needs internet access.
- If permission is denied, unsupported, or the device has no microphone, the app shows a clear
  message and the Voice page still accepts typed phrases.

---

## 3. Demo script

Use **Restore demo data** in Settings first if you want the exact numbers below.

1. Open **Dashboard** — today's sales are ₹0 and previous days are already charted.
2. Choose **বাংলা / हिन्दी / English** from the language selector.
3. Press the big microphone on **Voice**.
4. Say: **“Aaj 500 rupaye ka saman becha.”**
5. The transcript and a preview appear: _sale, ₹500, note “Goods”_. The assistant asks to confirm.
6. Press **Confirm transaction** — today's sales become ₹500 and the success card updates.
7. Say or type: **“Aaj 200 rupaye ka tel kharida.”** → confirm the expense.
8. Ask: **“Aaj ka hisaab batao”** or **“How much did I earn from sales minus expenses?”**
   → “Sales ₹500, expenses ₹200, sales minus recorded expenses ₹300. This is not accounting profit.”
9. Say: **“Rahul ne 300 rupaye udhaar liya.”** → confirm. Rahul is auto-created in the khata.
10. Say: **“Rahul ne 100 rupaye wapas diye.”** → confirm the repayment.
11. Open **Khata** — Rahul's outstanding is **₹200**.
12. Refresh the page — every record is still there and the dashboard recalculates.

More supported phrases:

| Language | Phrase | Result |
| --- | --- | --- |
| Any | `Aaj 500 rupaye ka saman becha` | Sale ₹500, note “Goods” |
| Any | `Aaj 200 rupaye ka tel kharida` | Expense ₹200, note “Oil” |
| Any | `Rahul ne 300 rupaye udhaar liya` | Udhaar ₹300 for Rahul |
| Any | `Rahul ne 100 rupaye wapas diye` | Repayment ₹100 from Rahul |
| Any | `Aaj kitni sale hui?` | Today's sales answer |
| Any | `Mera total udhaar kitna hai?` | Pending udhaar answer |
| हिन्दी | `आज 500 रुपये का सामान बेचा` | Sale ₹500 |
| हिन्दी | `राहुल ने 300 रुपये उधार लिया` | Udhaar ₹300 for राहुल |
| বাংলা | `আজ ৫০০ টাকার জিনিস বেচা` | Sale ₹500 |
| বাংলা | `রাহুল ৩০০ টাকা ধার নিয়েছে` | Udhaar ₹300 for রাহুল |
| বাংলা | `আজ কত বিক্রি হয়েছে?` | Today's sales answer |

Digits in Bengali (৫০০) and Devanagari (५००) are understood too.

---

## 4. Business rules worth knowing

- **Sales − recorded expenses** is labelled exactly that. It is not accounting profit, because the
  app only knows the entries the shopkeeper recorded.
- **Udhaar balance** = credit given − repayments, computed from transactions on every render.
  Nothing is stored as a mutable balance, so edits and deletes can never leave a stale total.
- **Repayments above the pending balance** are blocked and explained. The user can explicitly tick
  “Record it anyway” for an advance payment; otherwise the store throws and nothing is saved.
- **Balances** are derived after editing a repayment (the edited entry is excluded from its own
  balance check), so corrections are safe.
- **Customers** are auto-created when a name is heard for credit/repayment, and cannot be deleted
  while they have entries.

---

## 5. Architecture

```
src/
  lib/
    parser.ts        Rule-based intent + entity extraction (bn/hi/en, native + Roman script)
    assistant.ts     Localized assistant copy, clarification questions, query answers
    analytics.ts     Day totals, chart series, udhaar ledgers, dashboard summary
    transactions.ts  Draft model, validation, repayment protection
    speech.ts        Web Speech API hook + speech synthesis + friendly error mapping
    format.ts        Money (₹, en-IN), local dates, ids, initials
    seed.ts          Six-day demo history and default settings
    constants.ts     Languages and transaction-type visuals
  state/store.tsx    LocalStorage-backed store with validated mutations
  components/        Layout (sidebar + bottom nav), MicOrb, Waveform, forms, dialogs…
  pages/             Dashboard, Voice, Transactions, Khata, Settings
server.mjs           Zero-dependency production static server (SPA fallback)
```

### Replacing the parser with an AI model later

Everything downstream depends on `ParseResult` in `src/lib/parser.ts`, not on how it is produced.
`parseUtterance(text)` is the single entry point used by the Voice page. To add an LLM, keep the
same return shape (`transaction | query | unknown`) and swap the implementation — confirmation,
validation, persistence and repayment rules stay unchanged.

### Data model

```ts
Transaction { id, type: 'sale'|'expense'|'credit'|'repayment', amount,
              customerId?, description, date, createdAt, source: 'voice'|'manual', rawText? }
Customer    { id, name, phone?, createdAt }
Settings    { shopName, ownerName, language, speakReplies }
```

Stored under `dukaanvoice:data:v1` in `localStorage`. Corrupt data falls back to the demo seed.

---

## 6. Design system

- Deep emerald `#064E3B`, emerald `#059669`, mint `#D1FAE5`, page `#F5FBF7`,
  accent `#F59E0B`, ink `#172B24`, muted `#718096`, border `#E5EDE8`.
- Mobile-first: fixed bottom navigation with a raised Voice button, desktop sidebar with the same
  categories (Home, Voice, Billing, Khata, More).
- Large microphone with listening pulse and waveform, 44px+ touch targets, tabular numerals for
  money, visible labels on icons, focus rings, `aria-live` transcript and `prefers-reduced-motion`
  respected through Framer Motion's `MotionConfig`.

---

## 7. Known limits

- The parser is intentionally rule-based and covers common shop phrasing; unusual sentences fall
  back to a clarification question rather than guessing.
- Bengali/Hindi number words are supported for common values (ek, do, sau, hazaar, lakh, bish,
  pachaas…); larger irregular Bengali compounds are easiest spoken as digits.
- Speech recognition quality depends on the browser and device microphone.
- Data is per-browser; there is no multi-device sync or server database by design (privacy, zero
  setup, no API keys).
- Docker was configured and the same runtime command was verified locally on port 3000, but this
  build environment has no Docker daemon, so the image itself was not built here.
