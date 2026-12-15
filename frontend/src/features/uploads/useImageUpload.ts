// POST /uploads/images (docs/API.md §4): field `file`, jpg/png/webp up to 5 MB → {url}.
// The file is sent as soon as it is chosen; the form keeps only the returned URL. `fetch` cannot
// report how much has been sent, so there is a state, not a percentage.
import { useEffect, useRef, useState } from 'react'
import { apiFetch } from '../../api/client'
import { isApiError, isNotImplemented } from '../../api/errors'
import { errorMessage } from '../../i18n/errors'

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024

/** Serbian message for a file the Engine would refuse, or undefined. */
export function imageProblem(file: File): string | undefined {
  if (!IMAGE_TYPES.includes(file.type)) return 'Izaberite sliku u formatu JPG, PNG ili WebP.'
  if (file.size === 0) return 'Ova datoteka je prazna. Izaberite drugu fotografiju.'
  if (file.size > IMAGE_MAX_BYTES) return 'Fotografija je veća od 5 MB. Smanjite je ili izaberite drugu.'
  return undefined
}

async function uploadImage(file: File, signal: AbortSignal): Promise<string> {
  const body = new FormData()
  body.append('file', file)
  const { url } = await apiFetch<{ url: string }>('/uploads/images', { method: 'POST', body, signal })
  return url
}

export type UploadState =
  | { status: 'idle' }
  | { status: 'uploading'; file: File; preview: string }
  | { status: 'failed'; message: string; file?: File }
  /** The Engine answers 501: choosing another file cannot help. */
  | { status: 'unavailable' }

export function useImageUpload(onUploaded: (url: string) => void) {
  const [state, setState] = useState<UploadState>({ status: 'idle' })
  const current = useRef<{ controller: AbortController; preview: string } | null>(null)

  const stop = () => {
    current.current?.controller.abort()
    if (current.current) URL.revokeObjectURL(current.current.preview)
    current.current = null
  }
  useEffect(() => stop, [])

  const upload = async (file: File) => {
    stop()
    const problem = imageProblem(file)
    if (problem) return setState({ status: 'failed', message: problem })

    const job = { controller: new AbortController(), preview: URL.createObjectURL(file) }
    current.current = job
    setState({ status: 'uploading', file, preview: job.preview })
    try {
      const url = await uploadImage(file, job.controller.signal)
      if (current.current !== job) return
      onUploaded(url)
      setState({ status: 'idle' })
    } catch (error) {
      if (current.current !== job) return // replaced or cancelled
      if (isNotImplemented(error)) setState({ status: 'unavailable' })
      else if (isApiError(error) && error.code === 'VALIDATION_ERROR')
        setState({ status: 'failed', message: 'Server nije prihvatio ovu fotografiju. Izaberite JPG, PNG ili WebP do 5 MB.' })
      // The photo storage is down or not set up; the rest of the form can be sent without it.
      else if (isApiError(error) && error.code === 'SERVICE_UNAVAILABLE')
        setState({ status: 'failed', message: 'Čuvanje fotografija trenutno nije dostupno. Ostatak možete sačuvati i bez nje.', file })
      else setState({ status: 'failed', message: errorMessage(error), file })
    }
    stop()
  }

  const cancel = () => {
    stop()
    setState({ status: 'idle' })
  }

  return { state, upload, cancel }
}
