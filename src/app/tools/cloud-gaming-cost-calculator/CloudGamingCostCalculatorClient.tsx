'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Copy, Plus, RotateCcw, X } from 'lucide-react'
import {
  SERVICES, PC_PRESETS, QUALITY_INFO, PRICES_CHECKED, MAX_CUSTOM, WEEKS_PER_MONTH,
  num, modeIncludes, evaluateService, cheapestResult, evaluatePc, payoffMonths, formatDuration,
  verdictFor, speedCheck, gbPerHour, encodeShare, decodeShare, customToService,
  type Mode, type Quality, type Service,
} from '@/lib/cloudgaming'

const lbl = 'mb-[6px] block text-[11px] font-medium uppercase tracking-[0.05em] text-[var(--t3)]'
const inp = 'min-h-[44px] w-full rounded-[9px] border border-[var(--border)] bg-[var(--bg3)] px-3 py-[11px] text-[14px] text-[var(--t1)] outline-none transition-colors focus:border-[var(--mint)]'
const card = 'rounded-[14px] border border-[var(--border)] bg-[var(--bg2)] p-5'
const chipBase = 'min-h-[44px] rounded-[8px] border px-[14px] py-[8px] text-[13px] transition-all'
const chipOn = 'border-[var(--mint)] bg-[rgba(0,229,160,0.08)] text-[var(--mint)]'
const chipOff = 'border-[var(--border)] bg-[var(--bg3)] text-[var(--t2)] hover:text-[var(--t1)]'
const btnGhost = 'inline-flex min-h-[44px] items-center justify-center gap-[6px] rounded-[8px] border border-[var(--border)] bg-[var(--bg3)] px-[14px] py-[8px] text-[13px] text-[var(--t2)] transition-colors hover:text-[var(--t1)] disabled:opacity-40'

const HOUR_PRESETS = [5, 10, 15, 25, 40]
const YEAR_PRESETS = [1, 2, 3, 5]
const MODES: { value: Mode; label: string }[] = [
  { value: 'own', label: 'Games I already own' },
  { value: 'lib', label: 'Included library' },
  { value: 'all', label: 'Show all' },
]
const QUALITIES: Quality[] = ['1080', '1440', '4k']
const MODE_HELP: Record<Mode, string> = {
  own: 'GeForce NOW streams games you own on Steam, Epic and other stores.',
  lib: 'Xbox, PlayStation and Luna stream the games in their own library.',
  all: 'Every service in one list. Library services only play the games they include.',
}
const MODE_TITLE: Record<Mode, string> = {
  own: 'Cloud services for the games you own',
  lib: 'Cloud services with an included game library',
  all: 'All cloud services',
}

interface CustomDraft { id: number; name: string; priceText: string; hoursText: string; extraText: string }

export function CloudGamingCostCalculatorClient() {
  const [hoursText, setHoursText] = useState('25')
  const [years, setYears] = useState(3)
  const [mode, setMode] = useState<Mode>('own')
  const [pcText, setPcText] = useState('1200')
  const [wattsText, setWattsText] = useState('300')
  const [rateText, setRateText] = useState('0.15')
  const [resaleText, setResaleText] = useState('20')
  const [speedText, setSpeedText] = useState('50')
  const [quality, setQuality] = useState<Quality>('1080')
  const [custom, setCustom] = useState<CustomDraft[]>([])
  const [form, setForm] = useState({ name: '', price: '', hours: '', extra: '' })
  const [ready, setReady] = useState(false)
  const [toast, setToast] = useState('')
  const nextId = useRef(1)
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Load a shared result from the link, once.
  useEffect(() => {
    try {
      const d = decodeShare(window.location.search)
      if (d) {
        setHoursText(String(d.hours)); setYears(YEAR_PRESETS.includes(d.years) ? d.years : 3); setMode(d.mode)
        setPcText(String(d.pc)); setWattsText(String(d.watts)); setRateText(String(d.rate))
        setResaleText(String(d.resale)); setSpeedText(String(d.speed)); setQuality(d.quality)
        setCustom(d.custom.map((c, i) => ({
          id: i + 1, name: c.name, priceText: String(c.price),
          hoursText: c.hours === null ? '' : String(c.hours), extraText: c.extra > 0 ? String(c.extra) : '',
        })))
        nextId.current = d.custom.length + 1
      }
    } catch { /* ignore a broken link */ }
    setReady(true)
  }, [])

  const hoursPerWeek = Math.min(168, num(hoursText))
  const hoursPerMonth = hoursPerWeek * WEEKS_PER_MONTH
  const months = years * 12
  const pcPrice = num(pcText)
  const valid = hoursPerWeek > 0 && pcPrice > 0

  const fmt = useMemo(() => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }), [])
  const money = (n: number) => fmt.format(n)

  const customServices: Service[] = useMemo(
    () => custom.map((c, i) => customToService({
      name: c.name.trim() || 'My service', price: num(c.priceText),
      hours: c.hoursText.trim() === '' ? null : num(c.hoursText), extra: num(c.extraText),
    }, i)),
    [custom],
  )
  const results = useMemo(
    () => [...SERVICES.filter(s => modeIncludes(mode, s)), ...customServices]
      .map(s => evaluateService(s, hoursPerMonth, months)),
    [mode, customServices, hoursPerMonth, months],
  )
  const cheapest = valid ? cheapestResult(results) : null
  const pc = evaluatePc(pcPrice, num(wattsText), num(rateText), num(resaleText), hoursPerMonth, months)
  const verdict = cheapest ? verdictFor(cheapest.total, pc.net) : null
  const diff = cheapest ? Math.abs(pc.net - cheapest.total) : 0
  const payoff = cheapest ? payoffMonths(pcPrice, cheapest.monthly, pc.electricityMonthly) : null
  const totalHours = hoursPerMonth * months
  const barMax = cheapest ? Math.max(cheapest.total, pc.net, 1) : 1

  const speed = num(speedText)
  const speedState = speedCheck(speed, quality)
  const gbHour = gbPerHour(quality)
  const gbMonth = hoursPerMonth * gbHour
  const dataText = gbMonth >= 1000 ? `${(gbMonth / 1000).toFixed(1)} TB` : `${Math.round(gbMonth)} GB`

  // Keep the address bar in step so the page link always shares the current result.
  useEffect(() => {
    if (!ready || !valid) return
    const q = encodeShare({
      hours: hoursPerWeek, years, mode, pc: pcPrice, watts: num(wattsText), rate: num(rateText),
      resale: Math.min(100, num(resaleText)), speed, quality,
      custom: custom.map(c => ({
        name: c.name.trim() || 'My service', price: num(c.priceText),
        hours: c.hoursText.trim() === '' ? null : num(c.hoursText), extra: num(c.extraText),
      })),
    })
    window.history.replaceState(null, '', `${window.location.pathname}?${q}`)
  }, [ready, valid, hoursPerWeek, years, mode, pcPrice, wattsText, rateText, resaleText, speed, quality, custom])

  function say(msg: string) {
    setToast(msg)
    if (toastTimer.current) clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(''), 2500)
  }
  function copyLink() {
    navigator.clipboard?.writeText(window.location.href).then(() => say('Link copied to clipboard'), () => say('Could not copy the link'))
  }
  function reset() {
    setHoursText('25'); setYears(3); setMode('own'); setPcText('1200'); setWattsText('300')
    setRateText('0.15'); setResaleText('20'); setSpeedText('50'); setQuality('1080')
    setCustom([]); setForm({ name: '', price: '', hours: '', extra: '' })
    window.history.replaceState(null, '', window.location.pathname)
    say('Calculator reset')
  }
  const formValid = form.price.trim() !== '' && parseFloat(form.price) >= 0
  function addCustom() {
    if (!formValid || custom.length >= MAX_CUSTOM) return
    setCustom(cs => [...cs, { id: nextId.current++, name: form.name, priceText: form.price, hoursText: form.hours, extraText: form.extra }])
    setForm({ name: '', price: '', hours: '', extra: '' })
  }

  function specRows(s: Service): [string, string][] {
    const included = s.includedHours !== null ? `${s.includedHours} a month` : s.limited ? '1-hour sessions' : 'No limit listed'
    const extra = s.custom
      ? (s.includedHours === null ? 'Not needed' : (s.extraPerHour ?? 0) > 0 ? `${money(s.extraPerHour ?? 0)} per hour` : 'Not sold')
      : s.overageLabel
    return [['Included hours', included], ['Extra hours', extra], ['Quality', s.quality], ['Games', s.gamesLabel]]
  }

  return (
    <div>
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
        {/* INPUTS */}
        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <section className={card} aria-labelledby="cg-play">
            <h2 id="cg-play" className="mb-4 text-[14px] font-medium text-[var(--t1)]">1. How you play</h2>

            <div className={lbl} id="cg-hours-l">Hours per week</div>
            <div className="mb-5 flex flex-wrap items-center gap-2" role="group" aria-labelledby="cg-hours-l">
              {HOUR_PRESETS.map(h => (
                <button key={h} type="button" onClick={() => setHoursText(String(h))} aria-pressed={hoursPerWeek === h}
                  className={`${chipBase} ${hoursPerWeek === h ? chipOn : chipOff}`}>{h}</button>
              ))}
              <label htmlFor="cg-hours" className="sr-only">Hours per week</label>
              <input id="cg-hours" type="number" inputMode="decimal" min={1} max={168} value={hoursText}
                onChange={e => setHoursText(e.target.value)} aria-invalid={hoursPerWeek <= 0}
                className={inp + ' !w-[90px] text-center font-mono'} />
            </div>
            {hoursPerWeek <= 0 && <p className="-mt-3 mb-4 text-[11px] text-[#FF8A80]" role="alert">Enter the hours you play each week.</p>}

            <div className={lbl} id="cg-years-l">Compare over</div>
            <div className="mb-5 flex flex-wrap gap-2" role="group" aria-labelledby="cg-years-l">
              {YEAR_PRESETS.map(y => (
                <button key={y} type="button" onClick={() => setYears(y)} aria-pressed={years === y}
                  className={`${chipBase} ${years === y ? chipOn : chipOff}`}>{y} {y === 1 ? 'year' : 'years'}</button>
              ))}
            </div>

            <div className={lbl} id="cg-mode-l">Which games do you play?</div>
            <div className="flex flex-wrap gap-2" role="group" aria-labelledby="cg-mode-l">
              {MODES.map(m => (
                <button key={m.value} type="button" onClick={() => setMode(m.value)} aria-pressed={mode === m.value}
                  className={`${chipBase} ${mode === m.value ? chipOn : chipOff}`}>{m.label}</button>
              ))}
            </div>
            <p className="mt-3 text-[12px] leading-[1.6] text-[var(--t3)]">{MODE_HELP[mode]}</p>
          </section>

          <section className={card} aria-labelledby="cg-pc">
            <h2 id="cg-pc" className="mb-4 text-[14px] font-medium text-[var(--t1)]">2. The PC you would buy instead</h2>
            <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="PC price presets">
              {PC_PRESETS.map(p => (
                <button key={p.label} type="button" onClick={() => setPcText(String(p.price))} aria-pressed={pcPrice === p.price}
                  className={`${chipBase} ${pcPrice === p.price ? chipOn : chipOff}`}>{p.label} {money(p.price).replace('.00', '')}</button>
              ))}
            </div>
            <label htmlFor="cg-pc-price" className={lbl}>PC price ($)</label>
            <input id="cg-pc-price" type="number" inputMode="decimal" min={0} step="any" value={pcText}
              onChange={e => setPcText(e.target.value)} aria-invalid={pcPrice <= 0} className={inp + ' font-mono'} />
            {pcPrice <= 0 && <p className="mt-1 text-[11px] text-[#FF8A80]" role="alert">Enter a PC price above 0.</p>}

            <details className="mt-4 rounded-[9px] bg-[var(--bg3)] px-4" open>
              <summary className="flex min-h-[44px] cursor-pointer items-center text-[13px] font-medium text-[var(--t1)]">Advanced settings</summary>
              <div className="grid grid-cols-1 gap-3 pb-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="cg-watts" className={lbl}>Power while gaming (W)</label>
                  <input id="cg-watts" type="number" inputMode="decimal" min={0} value={wattsText} onChange={e => setWattsText(e.target.value)} className={inp + ' font-mono'} />
                </div>
                <div>
                  <label htmlFor="cg-rate" className={lbl}>Electricity ($ per kWh)</label>
                  <input id="cg-rate" type="number" inputMode="decimal" min={0} step="any" value={rateText} onChange={e => setRateText(e.target.value)} className={inp + ' font-mono'} />
                </div>
                <div>
                  <label htmlFor="cg-resale" className={lbl}>Resale value after (%)</label>
                  <input id="cg-resale" type="number" inputMode="decimal" min={0} max={100} value={resaleText} onChange={e => setResaleText(e.target.value)} className={inp + ' font-mono'} />
                </div>
              </div>
            </details>
            <p className="mt-3 text-[11px] leading-[1.6] text-[var(--t3)]">These are example values. Change them to match the PC you are really thinking of. All amounts are in US dollars.</p>
          </section>

          <section className={card} aria-labelledby="cg-net">
            <h2 id="cg-net" className="mb-4 text-[14px] font-medium text-[var(--t1)]">3. Your internet</h2>
            <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[1fr_2fr]">
              <div>
                <label htmlFor="cg-speed" className={lbl}>Download speed (Mbps)</label>
                <input id="cg-speed" type="number" inputMode="decimal" min={0} value={speedText} onChange={e => setSpeedText(e.target.value)} className={inp + ' font-mono'} />
              </div>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Streaming quality">
                {QUALITIES.map(q => (
                  <button key={q} type="button" onClick={() => setQuality(q)} aria-pressed={quality === q}
                    className={`${chipBase} ${quality === q ? chipOn : chipOff}`}>{QUALITY_INFO[q].label}</button>
                ))}
              </div>
            </div>
            <p className="mt-3 text-[13px] leading-[1.6] text-[var(--t3)]" role="status">
              {speedState === 'good' && <span className="font-medium text-[var(--mint)]">Fast enough for {QUALITY_INFO[quality].label}. </span>}
              {speedState === 'slow' && <span className="font-medium text-[var(--orange)]">Slower than the {QUALITY_INFO[quality].mbps} Mbps that {QUALITY_INFO[quality].label} needs. Try a lower quality. </span>}
              {speedState === 'tooSlow' && <span className="font-medium text-[#FF8A80]">Too slow for smooth cloud gaming. Most services want at least 15 Mbps. </span>}
              Cloud gaming at this quality uses about {Math.round(gbHour)} GB of data per hour.
            </p>
          </section>
        </div>

        {/* RESULT */}
        <aside className={card + ' w-full lg:sticky lg:top-[68px] lg:w-[380px] lg:shrink-0'} aria-labelledby="cg-res" style={{ borderColor: 'rgba(0,229,160,0.25)' }}>
          <h2 id="cg-res" className="mb-3 text-[14px] font-medium text-[var(--t1)]">Your result</h2>
          {!cheapest || !verdict ? (
            <p className="text-[13px] leading-[1.6] text-[var(--t3)]">
              {!valid ? 'Enter your weekly hours and a PC price to see your result.' : 'No service to compare. Pick another game option or add your own service below.'}
            </p>
          ) : (
            <>
              <span className={`inline-block rounded-[6px] px-[10px] py-[4px] text-[12px] font-medium ${
                verdict === 'cloud' ? 'bg-[rgba(0,229,160,0.12)] text-[var(--mint)]'
                : verdict === 'pc' ? 'bg-[rgba(255,120,64,0.12)] text-[var(--orange)]'
                : 'bg-[rgba(80,140,255,0.12)] text-[var(--blue)]'}`}>
                {verdict === 'cloud' ? 'Cloud is cheaper' : verdict === 'pc' ? 'A PC is cheaper' : 'About even'}
              </span>
              <div className={`mt-3 font-mono text-[40px] font-medium leading-[1.1] ${verdict === 'cloud' ? 'text-[var(--mint)]' : verdict === 'pc' ? 'text-[var(--orange)]' : 'text-[var(--blue)]'}`}>
                {money(diff)}
              </div>
              <p className="mt-1 text-[13px] leading-[1.5] text-[var(--t3)]">
                {verdict === 'cloud' && `less than a ${money(pcPrice).replace('.00', '')} PC over ${years} ${years === 1 ? 'year' : 'years'}, with ${cheapest.service.name}`}
                {verdict === 'pc' && `less than ${cheapest.service.name} over ${years} ${years === 1 ? 'year' : 'years'}, with a ${money(pcPrice).replace('.00', '')} PC`}
                {verdict === 'even' && `difference over ${years} ${years === 1 ? 'year' : 'years'}. It is close, so pick what suits you.`}
              </p>

              <div className="mt-4 grid grid-cols-3 gap-2">
                {[
                  ['Cloud total', money(cheapest.total)],
                  ['PC total', money(pc.net)],
                  ['PC pays off', formatDuration(payoff)],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-[9px] bg-[var(--bg3)] p-[10px]">
                    <div className="text-[11px] text-[var(--t3)]">{k}</div>
                    <div className="mt-[2px] font-mono text-[13px] font-medium text-[var(--t1)]">{v}</div>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex flex-col gap-3">
                {[
                  [cheapest.service.name, cheapest.total, 'var(--mint)'],
                  ['PC: price + power - resale', pc.net, 'var(--blue)'],
                ].map(([k, v, c]) => (
                  <div key={String(k)}>
                    <div className="mb-[6px] flex justify-between gap-3 text-[12px]"><span className="text-[var(--t2)]">{k}</span><span className="font-mono text-[var(--t1)]">{money(Number(v))}</span></div>
                    <div className="h-2 rounded-[4px] bg-[var(--bg3)]" aria-hidden="true"><div className="h-2 rounded-[4px]" style={{ width: `${Math.max(2, (Number(v) / barMax) * 100)}%`, background: String(c) }} /></div>
                  </div>
                ))}
              </div>

              <dl className="mt-4 border-t border-[var(--border)] pt-3 text-[12px] leading-[1.9] text-[var(--t3)]">
                {[
                  ['PC price', money(pc.upfront)],
                  [`Electricity for ${years} ${years === 1 ? 'year' : 'years'}`, money(pc.electricity)],
                  ['Resale value', `-${money(pc.resale)}`],
                  ['Cost per hour of play', `Cloud ${money(cheapest.total / totalHours)}, PC ${money(pc.net / totalHours)}`],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3"><dt>{k}</dt><dd className="text-right text-[var(--t1)]">{v}</dd></div>
                ))}
              </dl>

              <p className={`mt-3 rounded-[8px] px-3 py-[10px] text-[12px] leading-[1.6] ${gbMonth >= 500 ? 'bg-[rgba(255,120,64,0.1)] text-[var(--t2)]' : 'bg-[var(--bg3)] text-[var(--t3)]'}`}>
                <span className={gbMonth >= 500 ? 'font-medium text-[var(--orange)]' : 'font-medium text-[var(--t1)]'}>{gbMonth >= 500 ? 'Data warning: ' : 'Data use: '}</span>
                about {dataText} a month at {QUALITY_INFO[quality].label}.{gbMonth >= 500 ? ' Check that your internet plan has no data cap.' : ''}
              </p>
              <p className="mt-3 text-[12px] leading-[1.6] text-[var(--t3)]">
                With cloud gaming you own no hardware at the end. A PC keeps working offline and can run any game you own. The PC payoff time ignores resale value.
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

      {/* SERVICES */}
      <section className="mt-8" aria-labelledby="cg-services">
        <h2 id="cg-services" className="text-[18px] font-medium text-[var(--t1)]">{MODE_TITLE[mode]}</h2>
        <p className="mb-4 mt-1 text-[12px] text-[var(--t3)]">
          US plan details checked {PRICES_CHECKED}. Costs include extra hours when you play more than a plan allows. Plans change often, so check the service before you pay.
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {results.map(r => {
            const isBest = !!cheapest && cheapest.service.id === r.service.id
            const s = r.service
            return (
              <div key={s.id} className={`flex flex-col rounded-[12px] border p-4 ${isBest ? 'border-[var(--mint)] bg-[rgba(0,229,160,0.06)]' : 'border-[var(--border)] bg-[var(--bg2)]'}`}>
                <div className="mb-2 flex h-[22px] items-center justify-between gap-2">
                  {isBest ? <span className="rounded-[5px] bg-[var(--mint)] px-2 py-[3px] text-[11px] font-semibold text-[#0D0F14]">Cheapest</span>
                    : s.limited ? <span className="rounded-[5px] bg-[rgba(255,255,255,0.08)] px-2 py-[3px] text-[11px] text-[var(--t2)]">Try first</span>
                    : s.custom ? <span className="rounded-[5px] bg-[rgba(255,255,255,0.08)] px-2 py-[3px] text-[11px] text-[var(--t2)]">Yours</span> : <span />}
                  {s.custom && (
                    <button type="button" aria-label={`Remove ${s.name}`}
                      onClick={() => setCustom(cs => cs.filter((_, n) => `custom-${n}` !== s.id))}
                      className="flex h-[28px] w-[28px] items-center justify-center rounded-[6px] text-[var(--t3)] hover:text-[var(--t1)]">
                      <X size={14} strokeWidth={2} aria-hidden="true" />
                    </button>
                  )}
                </div>
                <h3 className="text-[15px] font-semibold text-[var(--t1)]">{s.name}</h3>
                <p className="mb-3 text-[12px] text-[var(--t3)]">{money(s.price)} / month</p>
                <div className={`font-mono text-[24px] font-medium ${isBest ? 'text-[var(--mint)]' : 'text-[var(--t1)]'}`}>{valid ? money(r.total) : '—'}</div>
                <p className="mb-2 text-[12px] text-[var(--t3)]">over {years} {years === 1 ? 'year' : 'years'}</p>
                <p className="mb-3 text-[12px] leading-[1.5] text-[var(--t3)]">
                  {valid && !s.limited && `${money(r.monthly)} a month at your hours.${r.extraCost > 0 ? ` That is the plan plus ${money(r.extraCost)} for extra hours.` : ''}`}
                  {valid && s.limited && (s.note ?? '')}
                  {valid && r.overLimit && ' Your hours go over this plan\u2019s limit and no extra hours are sold.'}
                </p>
                <dl className="mt-auto">
                  {specRows(s).map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-2 border-t border-[var(--border)] py-[7px] text-[12px]">
                      <dt className="shrink-0 text-[var(--t3)]">{k}</dt><dd className="text-right text-[var(--t1)]">{v}</dd>
                    </div>
                  ))}
                </dl>
                {!s.limited && s.note && <p className="mt-2 text-[11px] leading-[1.5] text-[var(--t3)]">{s.note}</p>}
              </div>
            )
          })}

          <div className="flex flex-col gap-3 rounded-[12px] border border-dashed border-[var(--border2)] p-4">
            <h3 className="text-[15px] font-semibold text-[var(--t1)]">Add another service</h3>
            {custom.length >= MAX_CUSTOM ? (
              <p className="text-[12px] leading-[1.6] text-[var(--t3)]">You added the most services we can compare ({MAX_CUSTOM}). Remove one to add another.</p>
            ) : (
              <>
                <p className="text-[12px] leading-[1.6] text-[var(--t3)]">Using Boosteroid or another service? Enter what it costs.</p>
                <div>
                  <label htmlFor="cg-c-name" className={lbl}>Name</label>
                  <input id="cg-c-name" maxLength={30} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className={inp} placeholder="My service" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="cg-c-price" className={lbl}>Price / month ($)</label>
                    <input id="cg-c-price" type="number" inputMode="decimal" min={0} step="any" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} className={inp + ' font-mono'} />
                  </div>
                  <div>
                    <label htmlFor="cg-c-hours" className={lbl}>Hours / month</label>
                    <input id="cg-c-hours" type="number" inputMode="decimal" min={0} value={form.hours} onChange={e => setForm(f => ({ ...f, hours: e.target.value }))} className={inp + ' font-mono'} placeholder="No limit" />
                  </div>
                </div>
                <div>
                  <label htmlFor="cg-c-extra" className={lbl}>Price per extra hour ($, optional)</label>
                  <input id="cg-c-extra" type="number" inputMode="decimal" min={0} step="any" value={form.extra} onChange={e => setForm(f => ({ ...f, extra: e.target.value }))} className={inp + ' font-mono'} />
                </div>
                <button type="button" onClick={addCustom} disabled={!formValid} className={btnGhost + ' self-start'}>
                  <Plus size={14} strokeWidth={2} aria-hidden="true" /> Add this service
                </button>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
