import { Button } from '../ui/Button'

/** Above a form that got its unsaved input back after the session ran out. */
export function RestoredDraft({ onDiscard, className = '' }: { onDiscard: () => void; className?: string }) {
  return (
    <div
      role="status"
      className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-ui bg-success-bg px-4 py-2 text-small text-success ${className}`}
    >
      <p className="font-semibold">Vratili smo unos koji niste sačuvali pre nego što je sesija istekla.</p>
      <Button variant="tertiary" onClick={onDiscard}>
        Odbaci unos
      </Button>
    </div>
  )
}
