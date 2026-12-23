// Game Pass Calculator — plan data and pure calculation helpers.
// Plan prices are US list prices before tax. Update PRICES_CHECKED when you re-check them.

export type Where = 'lib' | 'day' | 'no'
export type Platform = 'console' | 'pc' | 'both'
export type PlanId = 'essential' | 'premium' | 'pc' | 'ultimate'

export const PRICES_CHECKED = 'December 2026'
export const MAX_GAMES = 20
export const MAX_MONTHS = 36

export interface Plan {
  id: PlanId
  name: string
  defaultPrice: number
  library: string        // advertised library size
  console: boolean       // Xbox console games included
  dayOne: boolean        // Microsoft games added on release day
  onlinePlay: boolean    // online multiplayer on console
  coversLibrary: boolean // games from the library count as covered
  coversDayOne: boolean  // day-one releases count as covered
  pcOnly: boolean
  note: string
}

export const PLANS: Plan[] = [
  {
    id: 'essential', name: 'Essential', defaultPrice: 9.99, library: '50+',
    console: true, dayOne: false, onlinePlay: true,
    coversLibrary: false, coversDayOne: false, pcOnly: false,
    note: 'Small library. Mostly useful for online console play.',
  },
  {
    id: 'premium', name: 'Premium', defaultPrice: 14.99, library: '200+',
    console: true, dayOne: false, onlinePlay: true,
    coversLibrary: true, coversDayOne: false, pcOnly: false,
    note: 'Large library. New Microsoft games are not added on day one.',
  },
  {
    id: 'pc', name: 'PC Game Pass', defaultPrice: 13.99, library: '300+',
    console: false, dayOne: true, onlinePlay: false,
    coversLibrary: true, coversDayOne: true, pcOnly: true,
    note: 'For PC only. Includes day-one Microsoft releases.',
  },
  {
    id: 'ultimate', name: 'Ultimate', defaultPrice: 22.99, library: '500+',
    console: true, dayOne: true, onlinePlay: true,
    coversLibrary: true, coversDayOne: true, pcOnly: false,
    note: 'Biggest library, with day-one games on console and PC.',
  },
]

export const WHERE_OPTIONS: { value: Where; label: string }[] = [
  { value: 'lib', label: 'In the Game Pass library' },
  { value: 'day', label: 'Day-one release (Ultimate / PC)' },
  { value: 'no', label: 'Not on Game Pass' },
]

export const CURRENCIES = ['USD', 'GBP', 'EUR', 'CAD', 'AUD'] as const
export type Currency = (typeof CURRENCIES)[number]

export interface Game {
  id: number
  name: string
  priceText: string
  where: Where
}

export const parseMoney = (t: string): number => {
  const n = parseFloat(t)
  return Number.isFinite(n) && n >= 0 ? n : 0
}

export const round2 = (n: number) => Math.round(n * 100) / 100

export function planAvailable(plan: Plan, platform: Platform): boolean {
  return !(plan.pcOnly && platform === 'console')
}

export function isCovered(plan: Plan, where: Where): boolean {
  return (where === 'lib' && plan.coversLibrary) || (where === 'day' && plan.coversDayOne)
}

export interface PlanResult {
  plan: Plan
  price: number
  cost: number          // total subscription cost after any discount
  coveredCount: number
  value: number         // what the covered games would cost to buy
  save: number          // value minus cost (negative means you lose money)
  available: boolean
}

export function evaluatePlan(
  plan: Plan, price: number, months: number, discountPct: number,
  games: Game[], platform: Platform,
): PlanResult {
  const disc = Math.min(100, Math.max(0, discountPct))
  const cost = round2(price * months * (1 - disc / 100))
  const covered = games.filter(g => isCovered(plan, g.where))
  const value = round2(covered.reduce((sum, g) => sum + parseMoney(g.priceText), 0))
  return {
    plan, price, cost, coveredCount: covered.length, value,
    save: round2(value - cost), available: planAvailable(plan, platform),
  }
}

export function bestResult(results: PlanResult[]): PlanResult | null {
  const open = results.filter(r => r.available)
  if (open.length === 0) return null
  return open.reduce((a, b) => (b.save > a.save ? b : a))
}

export type Verdict = 'worth' | 'even' | 'no'

export function verdictFor(r: PlanResult): Verdict {
  const margin = Math.max(1, r.cost * 0.03)
  if (r.save > margin) return 'worth'
  if (r.save >= -margin) return 'even'
  return 'no'
}

// ── share link ───────────────────────────────────────────────────────────────
export interface ShareState {
  platform: Platform
  months: number
  discount: number
  currency: Currency
  games: { name: string; price: number; where: Where }[]
  prices: number[] | null
}

const W_CODE: Record<Where, string> = { lib: 'l', day: 'd', no: 'n' }
const W_FROM: Record<string, Where> = { l: 'lib', d: 'day', n: 'no' }

export function encodeShare(s: ShareState): string {
  const p = new URLSearchParams()
  p.set('p', s.platform)
  p.set('m', String(s.months))
  if (s.discount > 0) p.set('d', String(s.discount))
  p.set('c', s.currency)
  p.set('g', s.games.map(g => `${encodeURIComponent(g.name.slice(0, 40)).replace(/~/g, '%7E')}~${g.price}~${W_CODE[g.where]}`).join('|'))
  if (s.prices) p.set('pp', s.prices.join(','))
  return p.toString()
}

export function decodeShare(query: string): ShareState | null {
  const q = query.startsWith('?') ? query.slice(1) : query
  const p = new URLSearchParams(q)
  const g = p.get('g')
  const platform = p.get('p')
  const months = Number(p.get('m'))
  if (!g || (platform !== 'console' && platform !== 'pc' && platform !== 'both')) return null
  if (!Number.isFinite(months) || months < 1 || months > MAX_MONTHS) return null
  const currency = (CURRENCIES as readonly string[]).includes(p.get('c') ?? '') ? (p.get('c') as Currency) : 'USD'
  const discount = Math.min(100, Math.max(0, Number(p.get('d') ?? 0) || 0))
  const games: ShareState['games'] = []
  for (const part of g.split('|').slice(0, MAX_GAMES)) {
    const [rawName = '', rawPrice = '0', w = 'n'] = part.split('~')
    const price = Number(rawPrice)
    const where = W_FROM[w]
    if (!where || !Number.isFinite(price) || price < 0) return null
    let name = ''
    try { name = decodeURIComponent(rawName) } catch { name = '' }
    games.push({ name, price, where })
  }
  if (games.length === 0) return null
  let prices: number[] | null = null
  const pp = p.get('pp')
  if (pp) {
    const arr = pp.split(',').map(Number)
    if (arr.length === PLANS.length && arr.every(n => Number.isFinite(n) && n >= 0)) prices = arr
  }
  return { platform, months: Math.round(months), discount, currency, games, prices }
}
