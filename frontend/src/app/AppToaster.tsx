// Toast host (Sonner), styled only with design tokens. Per DESIGN.md §11, toasts are reserved for
// real-time events (new transit on a followed trail, storm warning, role decision, role request);
// request errors and confirmations render inline in their view. Show toasts through `app/toast.tsx`.
// Inside the router (AppRoot), because toasts carry links.
import { lazy, Suspense } from 'react'
import type { ComponentType } from 'react'
import { X } from 'lucide-react'
import type { ToasterProps } from 'sonner'
import { useAuth } from '../auth/useAuth'
import { loadSonner } from './toast'

const Nothing = () => null
const Toaster = lazy(() =>
  loadSonner().then((m): { default: ComponentType<ToasterProps> } => ({ default: m?.Toaster ?? Nothing })),
)

export function AppToaster() {
  const { user } = useAuth()
  // Sonner repeats what was shown before it was mounted, so nothing is lost while it loads.
  return (
    user && (
      <Suspense fallback={null}>
        <Toaster
          position="bottom-right"
          // Sonner sets a system font on its list.
          className="font-sans!"
          containerAriaLabel="Obaveštenja uživo"
          // Above the phone tab bar (56 px + safe area).
          mobileOffset={{ bottom: 'calc(72px + env(safe-area-inset-bottom))' }}
          visibleToasts={3}
          closeButton
          icons={{ close: <X aria-hidden className="size-4" /> }}
          toastOptions={{
            unstyled: true,
            closeButtonAriaLabel: 'Zatvori obaveštenje',
            classNames: {
              toast:
                'flex w-full items-start gap-3 rounded-ui border border-line bg-paper py-3 pr-12 pl-4 text-ink shadow-float md:w-[356px]',
              content: 'min-w-0 flex-1',
              title: 'text-small font-bold text-forest',
              description: 'mt-0.5 text-caption text-ink-muted',
              icon: 'mt-0.5 shrink-0 text-forest',
              closeButton:
                'absolute top-0.5 right-0.5 grid size-11 place-items-center rounded-pill text-ink-muted hover:text-ink',
            },
          }}
        />
      </Suspense>
    )
  )
}
