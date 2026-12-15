// Buttons for src/dev/simulation.ts. Only under `npm run dev:simulation`, and always labelled.
import { useState } from 'react'
import type { ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { adminAnswers, readAnswers, reportEnds, simulateOtherAdmin, simulateRequest, writeAnswers } from './simulatedAdmin'
import { trailForEvent } from './trailForEvent'
import { scenarios } from './simulation'

const button = 'min-h-11 rounded-ui border border-line bg-white px-3 text-left text-caption font-semibold text-ink hover:border-forest'

function Choice<T extends string>({ label, value, options, onChange }: { label: ReactNode; value: T; options: T[]; onChange: (value: T) => void }) {
  return (
    <label className="flex flex-col gap-1 py-1 font-semibold">
      {label}
      <select defaultValue={value} onChange={(e) => onChange(e.target.value as T)} className="min-h-11 rounded-ui border border-line bg-white px-2">
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  )
}

export default function SimulationPanel() {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [routes, setRoutes] = useState(true)
  const trail = () => trailForEvent(queryClient)
  const actions: [string, () => unknown][] = [
    ['Novi prelazak', async () => scenarios.transit(await trail())],
    ['Grmljavina', async () => scenarios.storm(await trail(), 'thunderstorm')],
    ['Jak vetar', async () => scenarios.storm(await trail(), 'strong_wind')],
    ['Obilne padavine', async () => scenarios.storm(await trail(), 'heavy_precipitation')],
    ['Pet odjednom', async () => scenarios.burst(await trail())],
    ['Ponovi poslednji', scenarios.repeat],
    ['Upozorenje dok ste odsutni', async () => scenarios.storeOnly(await trail())],
    ['Zahtev odobren', () => scenarios.decision(true)],
    ['Zahtev odbijen', () => scenarios.decision(false)],
    ['Novi zahtev (admin)', simulateRequest],
    ['Drugi admin odobrava', simulateOtherAdmin],
    ['Neispravan događaj', scenarios.broken],
    ['Prekini vezu', scenarios.drop],
    ['Vrati vezu', scenarios.restore],
  ]
  return (
    <aside aria-label="Simulacija događaja" className="fixed bottom-20 left-2 z-50 flex w-52 flex-col-reverse rounded-ui border-2 border-dashed border-warning bg-warning-bg px-2 text-caption text-ink md:bottom-2">
      <button type="button" className="min-h-11 w-full text-left font-bold" aria-expanded={open} onClick={() => setOpen(!open)}>
        Simulacija, nisu pravi podaci
      </button>
      {open && (
        <div className="flex max-h-[60dvh] flex-col gap-1 overflow-y-auto pt-2">
          {actions.map(([label, run]) => (
            <button key={label} type="button" className={button} onClick={() => void run()}>
              {label}
            </button>
          ))}
          <label className="flex min-h-11 items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={routes}
              onChange={(e) => {
                setRoutes(e.target.checked)
                scenarios.setRoutesWork(e.target.checked)
                void queryClient.resetQueries({ queryKey: ['notifications'], predicate: ({ queryKey }) => queryKey[2] === 'list' })
              }}
            />
            /notifications radi (inače 501)
          </label>
          <Choice
            label="Admin: čitanje"
            value={adminAnswers.read}
            options={readAnswers}
            onChange={(value) => {
              adminAnswers.read = value
              void queryClient.resetQueries({ queryKey: ['admin'], predicate: ({ queryKey }) => queryKey[1] !== 'report' })
            }}
          />
          <Choice label="Admin: izmene" value={adminAnswers.write} options={writeAnswers} onChange={(value) => (adminAnswers.write = value)} />
          <Choice label="Admin: ishod izveštaja" value={adminAnswers.report} options={reportEnds} onChange={(value) => (adminAnswers.report = value)} />
        </div>
      )}
    </aside>
  )
}
