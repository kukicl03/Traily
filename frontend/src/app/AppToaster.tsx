// Toast host (Sonner), styled only with design tokens. Per DESIGN.md §11, toasts are reserved for
// real-time events (new transit on a followed trail, storm warning, role decision); request
// errors and confirmations render inline in their view. Show toasts through `app/toast.ts`.
import { Toaster } from 'sonner'

export function AppToaster() {
  return (
    <Toaster
      position="bottom-right"
      containerAriaLabel="Obaveštenja u realnom vremenu"
      // Above the phone tab bar (56 px + safe area).
      mobileOffset={{ bottom: 'calc(72px + env(safe-area-inset-bottom))' }}
      visibleToasts={3}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            'flex w-full items-start gap-3 rounded-ui border border-line bg-paper p-4 text-ink shadow-float md:w-[356px]',
          title: 'text-small font-bold text-forest',
          description: 'mt-0.5 text-caption text-ink-muted',
          icon: 'mt-0.5 text-forest',
          actionButton:
            'ml-auto min-h-11 shrink-0 rounded-pill bg-forest px-4 text-caption font-semibold text-paper hover:bg-forest-deep',
        },
      }}
    />
  )
}
