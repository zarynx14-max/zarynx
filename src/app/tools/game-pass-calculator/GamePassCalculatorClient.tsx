'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Copy, Plus, RotateCcw, X } from 'lucide-react'
import {
  PLANS, WHERE_OPTIONS, CURRENCIES, PRICES_CHECKED, MAX_GAMES, MAX_MONTHS,
  parseMoney, evaluatePlan, bestResult, verdictFor, encodeShare, decodeShare, isCovered,
  type Game, type Platform, type Where, type Currency,
} from '@/lib/gamepass'

const lbl = 'mb-[6px] block text-[11px] font-medium uppercase tracking-[0.05em] text-[var(--t3)]'
const inp = 'min-h-[44px] w-full rounded-[9px] border border-[var(--border)] bg-[var(--bg3)] px-3 py-[11px] text-[14px] text-[var(--t1)] outline-none transition-colors focus:border-[var(--mint)]'
const card = 'rounded-[14px] border border-[var(--border)] bg-[var(--bg2)] p-5'
const chipBase = 'min-h-[44px] rounded-[8px] border px-[14px] py-[8px] text-[13px] transition-all'
const chipOn = 'border-[var(--mint)] bg-[rgba(0,229,160,0.08)] text-[var(--mint)]'
const chipOff = 'border-[var(--border)] bg-[var(--bg3)] text-[var(--t2)] hover:text-[var(--t1)]'
const btnGhost = 'inline-flex min-h-[44px] items-center justify-center gap-[6px] rounded-[8px] border border-[var(--border)] bg-[var(--bg3)] px-[14px] py-[8px] text-[13px] text-[var(--t2)] transition-colors hover:text-[var(--t1)]'

const PLATFORMS: { value: Platform; label: string }[] = [
  { value: 'console', label: 'Xbox console' },
  { value: 'pc', label: 'PC' },
  { value: 'both', label: 'Console and PC' },
]
const MONTH_PRESETS = [1, 3, 6, 12]
const DEFAULT_PRICES = PLANS.map(p => String(p.defaultPrice))

const defaultGames = (): Game[] => [
  { id: 1, name: '', priceText: '69.99', where: 'day' },
  { id: 2, name: '', priceText: '39.99', where: 'lib' },
  { id: 3, name: '', priceText: '29.99', where: 'lib' },
]

export function GamePassCalculatorClient() {
  const [platform, setPlatform] = useState<Platform>('pc')
  const [monthsText, setMonthsText] = useState('6')
  const [discountText, setDiscountText] = useState('0')
  const [currency, setCurrency] = useState<Currency>('USD')
  const [games, setGames] = useState<Game[]>(defaultGames)
  const [priceTexts, setPriceTexts] = useState<string[]>(DEFAULT_PRICES)
  const [ready, setReady] = useState(false)
  const [toast, setToast] = useState('')
  const nextId = useRef(100)
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Load a shared result from the link, once.
  useEffect(() => {
    try {
      const d = decodeShare(window.location.search)
      if (d) {
        setPlatform(d.platform)
        setMonthsText(String(d.months))
        setDiscountText(d.discount > 0 ? String(d.discount) : '0')
        setCurrency(d.currency)
        setGames(d.games.map((g, i) => ({ id: i + 1, name: g.name, priceText: String(g.price), where: g.where })))
        if (d.prices) setPriceTexts(d.prices.map(String))
        nextId.current = d.games.length + 100
      }
    } catch { /* ignore a broken link */ }
    setReady(true)
  }, [])

  const months = useMemo(() => {
    const n = Math.round(Number(monthsText))
    return Number.isFinite(n) && n >= 1 ? Math.min(MAX_MONTHS, n) : 0
  }, [monthsText])
  const discount = Math.min(100, Math.max(0, parseFloat(discountText) || 0))
  const prices = priceTexts.map(parseMoney)

  const fmt = useMemo(() => new Intl.NumberFormat('en-US', { style: 'currency', currency }), [currency])
  const money = (n: number) => fmt.format(n)
  const signed = (n: number) => (n > 0 ? '+' : '') + fmt.format(n)

  const results = useMemo(
    () => PLANS.map((p, i) => evaluatePlan(p, prices[i], months, discount, games, platform)),
    [priceTexts, months, discount, games, platform],
  )
  const best = months > 0 && games.length > 0 ? bestResult(results) : null
  const verdict = best ? verdictFor(best) : null
  const totalAll = games.reduce((s, g) => s + parseMoney(g.priceText), 0)
  const notCovered = best ? games.filter(g => !isCovered(best.plan, g.where)) : []
  const notCoveredSum = notCovered.reduce((s, g) => s + parseMoney(g.priceText), 0)

  // Keep the address bar in step so the page link always shares the current result.
  useEffect(() => {
    if (!ready || months < 1 || games.length === 0) return
    const changed = priceTexts.some((t, i) => t !== DEFAULT_PRICES[i])
    const q = encodeShare({
      platform, months, discount, currency,
      games: games.map(g => ({ name: g.name, price: parseMoney(g.priceText), where: g.where })),
      prices: changed ? prices : null,
    })
    window.history.replaceState(null, '', `${window.location.pathname}?${q}`)
  }, [ready, platform, months, discount, currency, games, priceTexts])

  function say(msg: string) {
    setToast(msg)
    if (toastTimer.current) clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(''), 2500)
  }
  function copyLink() {
    navigator.clipboard?.writeText(window.location.href).then(() => say('Link copied to clipboard'), () => say('Could not copy the link'))
  }
  function reset() {
    setPlatform('pc'); setMonthsText('6'); setDiscountText('0'); setCurrency('USD')
    setGames(defaultGames()); setPriceTexts(DEFAULT_PRICES); nextId.current = 100
    window.history.replaceState(null, '', window.location.pathname)
    say('Calculator reset')
  }
  function updateGame(id: number, patch: Partial<Game>) {
    setGames(gs => gs.map(g => (g.id === id ? { ...g, ...patch } : g)))
  }
  function addGame() {
    if (games.length >= MAX_GAMES) return
    setGames(gs => [...gs, { id: nextId.current++, name: '', priceText: '59.99', where: 'lib' }])
  }

  const barMax = best ? Math.max(best.cost, best.value, 1) : 1

  return (
    <div>
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
        {/* INPUTS */}
        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <section className={card} aria-labelledby="gp-setup">
            <h2 id="gp-setup" className="mb-4 text-[14px] font-medium text-[var(--t1)]">1. Your setup</h2>

            <div className={lbl} id="gp-platform">Where do you play?</div>
            <div className="mb-5 flex flex-wrap gap-2" role="group" aria-labelledby="gp-platform">
              {PLATFORMS.map(p => (
                <button key={p.value} type="button" onClick={() => setPlatform(p.value)} aria-pressed={platform === p.value}
                  className={`${chipBase} ${platform === p.value ? chipOn : chipOff}`}>{p.label}</button>
              ))}
            </div>

            <div className={lbl} id="gp-months-l">How many months?</div>
            <div className="mb-5 flex flex-wrap items-center gap-2" role="group" aria-labelledby="gp-months-l">
              {MONTH_PRESETS.map(m => (
                <button key={m} type="button" onClick={() => setMonthsText(String(m))} aria-pressed={months === m}
                  className={`${chipBase} ${months === m ? chipOn : chipOff}`}>{m} {m === 1 ? 'month' : 'months'}</button>
              ))}
              <label htmlFor="gp-months" className="sr-only">Number of months</label>
              <input id="gp-months" type="number" inputMode="numeric" min={1} max={MAX_MONTHS} value={monthsText}
                onChange={e => setMonthsText(e.target.value)} aria-invalid={months === 0}
                className={inp + ' !w-[90px] text-center font-mono'} />
            </div>
            {months === 0 && <p className="-mt-3 mb-4 text-[11px] text-[#FF8A80]" role="alert">Enter 1 to {MAX_MONTHS} months.</p>}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="gp-disc" className={lbl}>Discount or promo (%)</label>
                <input id="gp-disc" type="number" inputMode="decimal" min={0} max={100} value={discountText}
                  onChange={e => setDiscountText(e.target.value)} className={inp + ' font-mono'} />
              </div>
              <div>
                <label htmlFor="gp-cur" className={lbl}>Currency</label>
                <select id="gp-cur" value={currency} onChange={e => setCurrency(e.target.value as Currency)} className={inp}>
                  {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <p className="mt-3 text-[11px] leading-[1.6] text-[var(--t3)]">
              We do not convert money. Plan prices start at US prices. If you use another currency, open Edit plan prices below and type the prices you see in your store.
            </p>

            <details className="mt-4 rounded-[9px] bg-[var(--bg3)] px-4">
              <summary className="flex min-h-[44px] cursor-pointer items-center text-[13px] font-medium text-[var(--t1)]">Edit plan prices (per month)</summary>
              <div className="pb-4">
                <div className="grid grid-cols-2 gap-3">
                  {PLANS.map((p, i) => (
                    <div key={p.id}>
                      <label htmlFor={`gp-price-${p.id}`} className={lbl}>{p.name}</label>
                      <input id={`gp-price-${p.id}`} type="number" inputMode="decimal" min={0} step="any" value={priceTexts[i]}
                        onChange={e => setPriceTexts(ts => ts.map((t, n) => (n === i ? e.target.value : t)))}
                        className={inp + ' font-mono'} />
                    </div>
                  ))}
                </div>
                <button type="button" onClick={() => setPriceTexts(DEFAULT_PRICES)} className={btnGhost + ' mt-3'}>Reset to US prices</button>
              </div>
            </details>
          </section>

          <section className={card} aria-labelledby="gp-games">
            <h2 id="gp-games" className="mb-1 text-[14px] font-medium text-[var(--t1)]">2. Your games</h2>
            <p className="mb-4 text-[12px] leading-[1.6] text-[var(--t3)]">
              Add the games you want to play. Not sure where a game is? Look it up on the Xbox Game Pass page. The game name is optional.
            </p>
            <div className="hidden grid-cols-[1.4fr_0.7fr_1.4fr_44px] gap-2 px-1 pb-2 text-[11px] uppercase tracking-[0.05em] text-[var(--t3)] sm:grid">
              <span>Game</span><span>Price ({currency})</span><span>Where is it?</span><span />
            </div>
            <div className="flex flex-col gap-3 sm:gap-2">
              {games.map((g, i) => {
                const bad = g.priceText.trim() !== '' && !(parseFloat(g.priceText) >= 0)
                return (
                  <div key={g.id} className="grid grid-cols-2 gap-2 rounded-[10px] border border-[var(--border)] p-3 sm:grid-cols-[1.4fr_0.7fr_1.4fr_44px] sm:border-0 sm:p-0">
                    <input value={g.name} maxLength={40} onChange={e => updateGame(g.id, { name: e.target.value })}
                      aria-label={`Game ${i + 1} name`} placeholder="Game name" className={inp} />
                    <input value={g.priceText} type="number" inputMode="decimal" min={0} step="any"
                      onChange={e => updateGame(g.id, { priceText: e.target.value })}
                      aria-label={`Game ${i + 1} price`} aria-invalid={bad} className={inp + ' font-mono'} />
                    <select value={g.where} onChange={e => updateGame(g.id, { where: e.target.value as Where })}
                      aria-label={`Game ${i + 1} availability`} className={inp + ' col-span-2 sm:col-span-1'}>
                      {WHERE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                    <button type="button" onClick={() => setGames(gs => gs.filter(x => x.id !== g.id))}
                      aria-label={`Remove game ${i + 1}`}
                      className="col-span-2 flex h-[44px] items-center justify-center gap-[6px] rounded-[9px] border border-[var(--border)] bg-[var(--bg3)] text-[12px] text-[var(--t3)] hover:text-[var(--t1)] sm:col-span-1 sm:w-[44px]">
                      <X size={14} strokeWidth={2} aria-hidden="true" /><span className="sm:hidden">Remove</span>
                    </button>
                  </div>
                )
              })}
            </div>
            {games.length === 0 && <p className="py-3 text-[12px] text-[var(--t3)]">No games yet. Add one to see your result.</p>}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <button type="button" onClick={addGame} disabled={games.length >= MAX_GAMES} className={btnGhost + ' disabled:opacity-40'}>
                <Plus size={14} strokeWidth={2} aria-hidden="true" /> Add a game
              </button>
              <span className="text-[12px] text-[var(--t3)]">
                {games.length} {games.length === 1 ? 'game' : 'games'}, {money(totalAll)} to buy {games.length === 1 ? 'it' : 'them all'}
              </span>
            </div>
          </section>
        </div>

        {/* RESULT */}
        <aside className={card + ' w-full lg:sticky lg:top-[68px] lg:w-[380px] lg:shrink-0'} aria-labelledby="gp-res" style={{ borderColor: 'rgba(0,229,160,0.25)' }}>
          <h2 id="gp-res" className="mb-3 text-[14px] font-medium text-[var(--t1)]">Your result</h2>
          {!best || !verdict ? (
            <p className="text-[13px] leading-[1.6] text-[var(--t3)]">
              {months === 0 ? 'Enter how many months you will subscribe.' : games.length === 0 ? 'Add at least one game to see your result.' : 'No plan fits your setup.'}
            </p>
          ) : (
            <>
              <span className={`inline-block rounded-[6px] px-[10px] py-[4px] text-[12px] font-medium ${
                verdict === 'worth' ? 'bg-[rgba(0,229,160,0.12)] text-[var(--mint)]'
                : verdict === 'even' ? 'bg-[rgba(80,140,255,0.12)] text-[var(--blue)]'
                : 'bg-[rgba(255,120,64,0.12)] text-[var(--orange)]'}`}>
                {verdict === 'worth' ? `Best pick: ${best.plan.name}` : verdict === 'even' ? `About even with ${best.plan.name}` : 'Buying is cheaper'}
              </span>
              <div className={`mt-3 font-mono text-[40px] font-medium leading-[1.1] ${verdict === 'worth' ? 'text-[var(--mint)]' : verdict === 'even' ? 'text-[var(--blue)]' : 'text-[var(--orange)]'}`}>
                {money(Math.abs(best.save))}
              </div>
              <p className="mt-1 text-[13px] text-[var(--t3)]">
                {verdict === 'worth' && `saved over ${months} ${months === 1 ? 'month' : 'months'}, about ${money(best.save / months)} a month`}
                {verdict === 'even' && `difference over ${months} ${months === 1 ? 'month' : 'months'}. It is close, so pick what you like.`}
                {verdict === 'no' && best.coveredCount === 0 && `would go on ${best.plan.name}, which covers none of your games. Buying your games is the cheaper way.`}
                {verdict === 'no' && best.coveredCount > 0 && `more than buying your games. Even the best plan, ${best.plan.name}, costs more than the games it covers.`}
              </p>

              <div className="mt-4 grid grid-cols-3 gap-2">
                {[
                  ['You pay', money(best.cost)],
                  ['Games covered', `${best.coveredCount} of ${games.length}`],
                  ['Per game', best.coveredCount > 0 ? money(best.cost / best.coveredCount) : '—'],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-[9px] bg-[var(--bg3)] p-[10px]">
                    <div className="text-[11px] text-[var(--t3)]">{k}</div>
                    <div className="mt-[2px] font-mono text-[14px] font-medium text-[var(--t1)]">{v}</div>
                  </div>
                ))}
              </div>

              {best.coveredCount > 0 && (
              <div className="mt-4 flex flex-col gap-3">
                {[
                  [`${best.plan.name} (${months} × ${money(best.price)})`, best.cost, 'var(--mint)'],
                  [`Buying the ${best.coveredCount} covered ${best.coveredCount === 1 ? 'game' : 'games'}`, best.value, 'var(--blue)'],
                ].map(([k, v, c]) => (
                  <div key={String(k)}>
                    <div className="mb-[6px] flex justify-between gap-3 text-[12px]"><span className="text-[var(--t2)]">{k}</span><span className="font-mono text-[var(--t1)]">{money(Number(v))}</span></div>
                    <div className="h-2 rounded-[4px] bg-[var(--bg3)]" aria-hidden="true"><div className="h-2 rounded-[4px]" style={{ width: `${Math.max(2, (Number(v) / barMax) * 100)}%`, background: String(c) }} /></div>
                  </div>
                ))}
              </div>
              )}

              <p className="mt-4 border-t border-[var(--border)] pt-3 text-[12px] leading-[1.6] text-[var(--t3)]">
                {notCovered.length > 0 && `${notCovered.length} ${notCovered.length === 1 ? 'game is' : 'games are'} not covered by this plan, so you would still buy ${notCovered.length === 1 ? 'it' : 'them'} for ${money(notCoveredSum)}. `}
                Game Pass games leave when you cancel. Games you buy stay yours.
              </p>
            </>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={copyLink} className={btnGhost}><Copy size={14} strokeWidth={1.8} aria-hidden="true" /> Copy result link</button>
            <button type="button" onClick={reset} className={btnGhost}><RotateCcw size={14} strokeWidth={1.8} aria-hidden="true" /> Reset</button>
          </div>
          <p className="mt-2 min-h-[16px] text-[11px] text-[var(--mint)]" role="status" aria-live="polite">{toast}</p>
        </aside>
      </div>

      {/* COMPARE ALL PLANS */}
      <section className="mt-8" aria-labelledby="gp-compare">
        <h2 id="gp-compare" className="text-[18px] font-medium text-[var(--t1)]">Compare all plans for your games</h2>
        <p className="mb-4 mt-1 text-[12px] text-[var(--t3)]">US plan details checked {PRICES_CHECKED}. Plans change often, so check Xbox.com before you buy.</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {results.map(r => {
            const isBest = !!best && best.plan.id === r.plan.id && verdict !== 'no'
            const specs: [string, string][] = [
              ['Advertised games', r.plan.library],
              ['Xbox console games', r.plan.console ? 'Yes' : 'No'],
              ['Day-one releases', r.plan.dayOne ? 'Yes' : 'No'],
              ['Online console play', r.plan.onlinePlay ? 'Yes' : 'No'],
            ]
            return (
              <div key={r.plan.id}
                className={`flex flex-col rounded-[12px] border p-4 ${isBest ? 'border-[var(--mint)] bg-[rgba(0,229,160,0.06)]' : 'border-[var(--border)] bg-[var(--bg2)]'} ${r.available ? '' : 'opacity-60'}`}>
                <div className="mb-2 h-[22px]">
                  {isBest && <span className="rounded-[5px] bg-[var(--mint)] px-2 py-[3px] text-[11px] font-semibold text-[#0D0F14]">Best pick</span>}
                  {!r.available && <span className="rounded-[5px] bg-[rgba(255,255,255,0.08)] px-2 py-[3px] text-[11px] text-[var(--t2)]">PC only</span>}
                </div>
                <h3 className="text-[15px] font-semibold text-[var(--t1)]">{r.plan.name}</h3>
                <p className="mb-3 text-[12px] text-[var(--t3)]">{money(r.price)} / month</p>
                {r.available ? (
                  <>
                    <div className={`font-mono text-[22px] font-medium ${r.save > 0 ? 'text-[var(--mint)]' : 'text-[var(--orange)]'}`}>{months > 0 ? signed(r.save) : '—'}</div>
                    <p className="mb-3 text-[12px] leading-[1.5] text-[var(--t3)]">
                      {months > 0 ? `${money(r.cost)} for ${months} ${months === 1 ? 'month' : 'months'}. Covers ${r.coveredCount} of ${games.length} games.` : 'Enter months to see the cost.'}
                    </p>
                  </>
                ) : (
                  <p className="mb-3 text-[12px] leading-[1.5] text-[var(--t3)]">Not for Xbox console. Pick PC or Console and PC to include it.</p>
                )}
                <dl className="mt-auto">
                  {specs.map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-2 border-t border-[var(--border)] py-[7px] text-[12px]">
                      <dt className="text-[var(--t3)]">{k}</dt>
                      <dd className={v === 'Yes' ? 'text-[var(--mint)]' : 'text-[var(--t1)]'}>{v}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-2 text-[11px] leading-[1.5] text-[var(--t3)]">{r.plan.note}</p>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
