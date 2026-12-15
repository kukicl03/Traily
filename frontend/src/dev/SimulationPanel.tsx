// Buttons for src/dev/simulation.ts. Only under `npm run dev:simulation`, and always labelled.
import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { trailForEvent } from './trailForEvent'
import { scenarios } from './simulation'

const button = 'min-h-11 rounded-ui border border-line bg-white px-3 text-left text-caption font-semibold text-ink hover:border-forest'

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
    ['Novi zahtev (admin)', scenarios.requestCreated],
    ['Zahtev rešen (admin)', scenarios.requestDecided],
    ['Neispravan događaj', scenarios.broken],
    ['Prekini vezu', scenarios.drop],
    ['Vrati vezu', scenarios.restore],
  ]
  return (
    <aside aria-label="Simulacija događaja" className="fixed top-20 left-2 z-50 w-52 rounded-ui border-2 border-dashed border-warning bg-warning-bg p-2 text-caption text-ink">
      <button type="button" className="min-h-11 w-full text-left font-bold" aria-expanded={open} onClick={() => setOpen(!open)}>
        Simulacija, nisu pravi podaci
      </button>
      {open && (
        <div className="flex max-h-[60dvh] flex-col gap-1 overflow-y-auto">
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
        </div>
      )}
    </aside>
  )
}
