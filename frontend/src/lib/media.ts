import { env } from '../config/env'

/**
 * URL of an image stored by the Engine: absolute (Cloudinary) as is, a path (local uploads)
 * on the Engine's origin. Anything else is treated as "no photograph".
 */
export function mediaUrl(url: string | null): string | null {
  if (!url) return null
  if (/^https?:\/\//i.test(url)) return url
  return url.startsWith('/') && env.apiOrigin ? env.apiOrigin + url : null
}
