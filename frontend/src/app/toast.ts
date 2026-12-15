// The only way the app shows a toast. Phase 7 (`realtime/notificationSync`) calls it with Serbian
// text built from the notification `type` + `data`; never with raw server `title` / `message`.
import { toast } from 'sonner'

interface RealtimeToast {
  /** Stable id (e.g. the notification id) so a reconnect never shows the same event twice. */
  id: string | number
  title: string
  description?: string
  action?: { label: string; onClick: () => void }
}

export function showRealtimeToast({ id, title, description, action }: RealtimeToast) {
  toast(title, { id, description, action })
}
