// Cloud Gaming Cost Calculator — service data and pure calculation helpers.
// Prices are US list prices before tax. Update PRICES_CHECKED when you re-check them.

export const PRICES_CHECKED = 'December 2026'
export const WEEKS_PER_MONTH = 52 / 12
export const MAX_CUSTOM = 3

export type Mode = 'own' | 'lib' | 'all'
export type Quality = '1080' | '1440' | '4k'

// Extra hours are sold as blocks (GeForce NOW), as prepaid packs (Xbox), or per hour (custom).
export type Overage =
  | { kind: 'blocks'; hours: number; price: number }
  | { kind: 'packs'; packs: { hours: number; price: number }[] }
  | { kind: 'perHour'; price: number }
  | { kind: 'none' }

export interface Service {
  id: string
  name: string
  price: number              // per month
  includedHours: number | null // null = no monthly hour limit listed
  overage: Overage
  overageLabel: string
  quality: string
  games: 'own' | 'lib'
  gamesLabel: string
  limited?: boolean          // true = not practical as a main way to play (shown, never "cheapest")
  note?: string
  custom?: boolean
  extraPerHour?: number      // custom services only: the price the visitor typed
}

export const SERVICES: Service[] = [
  {
    id: 'gfn-performance', name: 'GeForce NOW Performance', price: 9.99, includedHours: 100,
    overage: { kind: 'blocks', hours: 15, price: 2.99 }, overageLabel: '$2.99 per 15 hours',
    quality: 'Up to 1440p', games: 'own', gamesLabel: 'Games you own',
  },
  {
    id: 'gfn-ultimate', name: 'GeForce NOW Ultimate', price: 19.99, includedHours: 100,
    overage: { kind: 'blocks', hours: 15, price: 5.99 }, overageLabel: '$5.99 per 15 hours',
    quality: 'Up to 4K', games: 'own', gamesLabel: 'Games you own',
  },
  {
    id: 'gfn-free', name: 'GeForce NOW Free', price: 0, includedHours: null,
    overage: { kind: 'none' }, overageLabel: 'Not sold',
    quality: 'Up to 1080p', games: 'own', gamesLabel: 'Games you own', limited: true,
    note: 'Sessions stop after 1 hour, with ads and queues. Good for trying it first.',
  },
  {
    id: 'xbox-ultimate', name: 'Game Pass Ultimate (cloud)', price: 22.99, includedHours: 15,
    overage: { kind: 'packs', packs: [{ hours: 10, price: 3.99 }, { hours: 25, price: 7.99 }, { hours: 50, price: 11.99 }] },
    overageLabel: 'Packs from $3.99 for 10 hours', quality: 'Up to 1440p', games: 'lib', gamesLabel: 'Game Pass library',
    note: 'Pack prices are introductory and may change.',
  },
  {
    id: 'xbox-premium', name: 'Game Pass Premium (cloud)', price: 14.99, includedHours: 10,
    overage: { kind: 'packs', packs: [{ hours: 10, price: 3.99 }, { hours: 25, price: 7.99 }, { hours: 50, price: 11.99 }] },
    overageLabel: 'Packs from $3.99 for 10 hours', quality: 'Check Xbox.com', games: 'lib', gamesLabel: 'Game Pass library',
    note: 'Pack prices are introductory and may change.',
  },
  {
    id: 'xbox-essential', name: 'Game Pass Essential (cloud)', price: 9.99, includedHours: 5,
    overage: { kind: 'packs', packs: [{ hours: 10, price: 3.99 }, { hours: 25, price: 7.99 }, { hours: 50, price: 11.99 }] },
    overageLabel: 'Packs from $3.99 for 10 hours', quality: 'Check Xbox.com', games: 'lib', gamesLabel: 'Game Pass library',
    note: 'Pack prices are introductory and may change.',
  },
  {
    id: 'ps-premium', name: 'PlayStation Plus Premium', price: 19.99, includedHours: null,
    overage: { kind: 'none' }, overageLabel: 'No limit listed',
    quality: 'Up to 4K', games: 'lib', gamesLabel: 'PlayStation Plus catalog',
    note: 'Streams to PS5, PS4, PC and PlayStation Portal.',
  },
  {
    id: 'luna-premium', name: 'Amazon Luna Premium', price: 9.99, includedHours: null,
    overage: { kind: 'none' }, overageLabel: 'No limit listed',
    quality: 'Up to 1080p', games: 'lib', gamesLabel: 'Luna library',
  },
]

export const PC_PRESETS: { label: string; price: number }[] = [
  { label: 'Budget PC', price: 800 },
  { label: 'Mid-range PC', price: 1200 },
  { label: 'High-end PC', price: 2000 },
  { label: 'GPU upgrade', price: 500 },
]

// Rough stream sizes: data per hour = megabits per second x 0.45 GB.
export const QUALITY_INFO: Record<Quality, { label: string; mbps: number }> = {
  '1080': { label: '1080p', mbps: 25 },
  '1440': { label: '1440p', mbps: 35 },
  '4k': { label: '4K', mbps: 65 },
}
export const gbPerHour = (q: Quality) => QUALITY_INFO[q].mbps * 0.45

export const round2 = (n: number) => Math.round(n * 100) / 100
export const num = (t: string) => { const n = parseFloat(t); return Number.isFinite(n) && n >= 0 ? n : 0 }

export function modeIncludes(mode: Mode, s: Service): boolean {
  return s.custom || mode === 'all' || s.games === mode
}

// Cheapest way to buy at least `hours` extra hours from a set of prepaid packs.
function cheapestPacks(hours: number, packs: { hours: number; price: number }[]): number {
  const need = Math.ceil(hours - 1e-9)
  if (need <= 0) return 0
  const cost: number[] = new Array(need + 1).fill(Infinity)
  cost[0] = 0
  for (let h = 1; h <= need; h++) {
    for (const p of packs) {
      const prev = cost[Math.max(0, h - p.hours)]
      if (prev + p.price < cost[h]) cost[h] = prev + p.price
    }
  }
  return round2(cost[need])
}

export interface ServiceResult {
  service: Service
  monthly: number        // plan price plus any extra hours, per month
  extraHours: number     // hours over the plan's allowance, per month
  extraCost: number      // cost of those extra hours, per month
  overLimit: boolean     // hours exceed the plan limit and no extra hours are sold
  total: number          // over the whole comparison period
}

export function evaluateService(s: Service, hoursPerMonth: number, months: number): ServiceResult {
  const extraHours = s.includedHours === null ? 0 : Math.max(0, hoursPerMonth - s.includedHours)
  let extraCost = 0
  if (extraHours > 0) {
    const o = s.overage
    if (o.kind === 'blocks') extraCost = Math.ceil(extraHours / o.hours - 1e-9) * o.price
    else if (o.kind === 'packs') extraCost = cheapestPacks(extraHours, o.packs)
    else if (o.kind === 'perHour') extraCost = extraHours * o.price
  }
  extraCost = round2(extraCost)
  const monthly = round2(s.price + extraCost)
  const overLimit = extraHours > 0 && s.overage.kind === 'none'
  return { service: s, monthly, extraHours: round2(extraHours), extraCost, overLimit, total: round2(monthly * months) }
}

export function cheapestResult(results: ServiceResult[]): ServiceResult | null {
  const open = results.filter(r => !r.service.limited)
  if (open.length === 0) return null
  return open.reduce((a, b) => (b.total < a.total ? b : a))
}

export interface PcResult {
  upfront: number
  electricity: number   // over the whole period
  resale: number        // value you get back at the end
  net: number           // upfront + electricity - resale
  electricityMonthly: number
}

export function evaluatePc(price: number, watts: number, rate: number, resalePct: number,
  hoursPerMonth: number, months: number): PcResult {
  const electricityMonthly = (watts / 1000) * hoursPerMonth * rate   // kept unrounded so totals stay exact
  const electricity = round2(electricityMonthly * months)
  const resale = round2(price * Math.min(100, Math.max(0, resalePct)) / 100)
  return { upfront: price, electricity, resale, net: round2(price + electricity - resale), electricityMonthly }
}

// Months until the PC has cost less than renting from the cloud. Resale is ignored here.
export function payoffMonths(pcPrice: number, cloudMonthly: number, pcMonthlyElectricity: number): number | null {
  const gap = cloudMonthly - pcMonthlyElectricity
  if (gap <= 0) return null
  return pcPrice / gap
}

export function formatDuration(months: number | null): string {
  if (months === null || !Number.isFinite(months)) return 'Never'
  if (months > 360) return 'Over 30 years'
  if (months < 24) return `${Math.max(1, Math.round(months))} months`
  return `${(months / 12).toFixed(1)} years`
}

export type Verdict = 'cloud' | 'pc' | 'even'
export function verdictFor(cloudTotal: number, pcNet: number): Verdict {
  const margin = Math.max(20, pcNet * 0.03)
  const diff = pcNet - cloudTotal
  if (diff > margin) return 'cloud'
  if (diff < -margin) return 'pc'
  return 'even'
}

export type SpeedCheck = 'good' | 'slow' | 'tooSlow'
export function speedCheck(mbps: number, q: Quality): SpeedCheck {
  if (mbps >= QUALITY_INFO[q].mbps) return 'good'
  if (mbps >= 15) return 'slow'
  return 'tooSlow'
}

// ── share link ───────────────────────────────────────────────────────────────
export interface CustomService { name: string; price: number; hours: number | null; extra: number }

export interface ShareState {
  hours: number; years: number; mode: Mode; pc: number; watts: number; rate: number
  resale: number; speed: number; quality: Quality; custom: CustomService[]
}

const MODES: Mode[] = ['own', 'lib', 'all']
const QUALITIES: Quality[] = ['1080', '1440', '4k']

export function encodeShare(s: ShareState): string {
  const p = new URLSearchParams()
  p.set('h', String(s.hours)); p.set('y', String(s.years)); p.set('m', s.mode)
  p.set('pc', String(s.pc)); p.set('w', String(s.watts)); p.set('k', String(s.rate))
  p.set('r', String(s.resale)); p.set('s', String(s.speed)); p.set('q', s.quality)
  if (s.custom.length) {
    p.set('c', s.custom.map(c =>
      `${encodeURIComponent(c.name.slice(0, 30)).replace(/~/g, '%7E')}~${c.price}~${c.hours ?? ''}~${c.extra}`).join('|'))
  }
  return p.toString()
}

export function decodeShare(query: string): ShareState | null {
  const p = new URLSearchParams(query.startsWith('?') ? query.slice(1) : query)
  const n = (k: string) => Number(p.get(k))
  const hours = n('h'), years = n('y'), pc = n('pc'), watts = n('w'), rate = n('k')
  const resale = n('r'), speed = n('s')
  const mode = p.get('m') as Mode, quality = p.get('q') as Quality
  if (!MODES.includes(mode) || !QUALITIES.includes(quality)) return null
  if (![hours, years, pc, watts, rate, resale, speed].every(v => Number.isFinite(v) && v >= 0)) return null
  if (hours <= 0 || hours > 168 || years < 1 || years > 10) return null
  const custom: CustomService[] = []
  const c = p.get('c')
  if (c) {
    for (const part of c.split('|').slice(0, MAX_CUSTOM)) {
      const [rawName = '', rawPrice = '0', rawHours = '', rawExtra = '0'] = part.split('~')
      const price = Number(rawPrice), extra = Number(rawExtra)
      const h = rawHours === '' ? null : Number(rawHours)
      if (!Number.isFinite(price) || price < 0 || !Number.isFinite(extra) || extra < 0) return null
      if (h !== null && (!Number.isFinite(h) || h < 0)) return null
      let name = ''
      try { name = decodeURIComponent(rawName) } catch { name = '' }
      custom.push({ name: name || 'My service', price, hours: h, extra })
    }
  }
  return { hours, years: Math.round(years), mode, pc, watts, rate, resale: Math.min(100, resale), speed, quality, custom }
}

export function customToService(c: CustomService, i: number): Service {
  return {
    id: `custom-${i}`, name: c.name, price: c.price, includedHours: c.hours,
    overage: c.extra > 0 && c.hours !== null ? { kind: 'perHour', price: c.extra } : { kind: 'none' },
    overageLabel: '', extraPerHour: c.extra,
    quality: 'Your service', games: 'own', gamesLabel: 'Your choice', custom: true,
  }
}
