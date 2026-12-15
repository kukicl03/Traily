// One optional photograph: choose, preview, replace, remove (DESIGN.md §10, File picker).
import { useEffect, useId, useRef, useState } from 'react'
import { CircleAlert, Hourglass, ImagePlus, RotateCcw, Trash2, X } from 'lucide-react'
import { mediaUrl } from '../../lib/media'
import { Button } from '../../components/ui/Button'
import { IMAGE_TYPES, useImageUpload } from './useImageUpload'

interface ImagePickerProps {
  label: string
  value: string | null
  onChange: (url: string | null) => void
  /** A form must not be sent while a photograph is still on its way. */
  onBusyChange: (busy: boolean) => void
  /** What happens without a photograph, e.g. "Stazu možete objaviti i bez nje." */
  withoutPhoto: string
  error?: string
  /** What the saved photograph shows, for screen readers. */
  alt?: string
  /** A profile photograph is shown round, as everywhere else. */
  shape?: 'photo' | 'avatar'
}

const shapes = {
  photo: 'aspect-[3/2] w-full max-w-[420px] rounded-tag',
  avatar: 'size-32 rounded-full',
}

export function ImagePicker({ label, value, onChange, onBusyChange, withoutPhoto, error, alt = 'Fotografija staze', shape = 'photo' }: ImagePickerProps) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const [broken, setBroken] = useState<string | null>(null)
  const { state, upload, cancel } = useImageUpload(onChange)
  const uploading = state.status === 'uploading'
  const saved = mediaUrl(value)
  const src = uploading ? state.preview : saved
  const message = state.status === 'failed' ? state.message : error

  useEffect(() => onBusyChange(uploading), [uploading, onBusyChange])

  return (
    <div role="group" aria-labelledby={`${id}-label`}>
      <p id={`${id}-label`} className="text-caption font-bold text-ink">
        {label} <span className="font-normal text-ink-muted">(opciono)</span>
      </p>

      {src && src !== broken && (
        <img
          src={src}
          alt={uploading ? 'Izabrana fotografija' : alt}
          onError={() => setBroken(src)}
          width={960}
          height={640}
          className={`mt-2 bg-stone object-cover ${shapes[shape]}`}
        />
      )}
      {src && src === broken && (
        <p className="mt-2 text-small text-ink-muted">Sačuvana fotografija trenutno ne može da se prikaže.</p>
      )}

      {state.status === 'unavailable' ? (
        <p className="mt-3 flex max-w-[60ch] items-start gap-2 rounded-ui bg-stone px-4 py-3 text-small text-ink" role="status">
          <Hourglass aria-hidden className="mt-0.5 size-4 shrink-0 text-forest" />
          <span>
            <span className="font-bold">Otpremanje fotografija još nije dostupno.</span> Izabrana slika nije sačuvana.{' '}
            {withoutPhoto}
          </span>
        </p>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
            <input
              ref={input}
              id={id}
              type="file"
              accept={IMAGE_TYPES.join(',')}
              aria-label={label}
              aria-describedby={`${id}-help`}
              aria-invalid={message ? true : undefined}
              className="peer sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = '' // the same file can be chosen again after an error
                if (file) void upload(file)
              }}
            />
            <label
              htmlFor={id}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-pill border border-forest/40 px-5 font-semibold text-forest transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-forest hover:border-forest hover:bg-stone/60"
            >
              <ImagePlus aria-hidden className="size-4" />
              {src ? 'Zameni fotografiju' : 'Izaberi fotografiju'}
            </label>
            {uploading ? (
              <Button
                variant="tertiary"
                icon={<X aria-hidden className="size-4" />}
                onClick={() => {
                  cancel()
                  input.current?.focus()
                }}
              >
                Prekini
              </Button>
            ) : (
              value && (
                <Button
                  variant="tertiary"
                  icon={<Trash2 aria-hidden className="size-4" />}
                  onClick={() => {
                    onChange(null)
                    input.current?.focus()
                  }}
                >
                  Ukloni fotografiju
                </Button>
              )
            )}
            {state.status === 'failed' && state.file && (
              <Button
                variant="tertiary"
                icon={<RotateCcw aria-hidden className="size-4" />}
                onClick={() => void upload(state.file!)}
              >
                Pokušaj ponovo
              </Button>
            )}
          </div>
          <p role="status" className="mt-2 text-caption wrap-anywhere text-ink-muted empty:hidden">
            {uploading && `Otpremamo „${state.file.name}“…`}
          </p>
          <div id={`${id}-help`} className="mt-2 text-caption">
            {message ? (
              <p role="alert" className="flex items-start gap-1.5 text-danger">
                <CircleAlert aria-hidden className="mt-0.5 size-3.5 shrink-0" />
                {message}
              </p>
            ) : (
              !uploading && <p className="text-ink-muted">JPG, PNG ili WebP, najviše 5 MB. {!value && withoutPhoto}</p>
            )}
          </div>
        </>
      )}
      {state.status === 'unavailable' && value && (
        <Button variant="tertiary" className="mt-2" icon={<Trash2 aria-hidden className="size-4" />} onClick={() => onChange(null)}>
          Ukloni fotografiju
        </Button>
      )}
    </div>
  )
}
