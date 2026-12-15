import type { ComponentProps, MouseEvent, ReactNode } from 'react'
import { Link } from 'react-router'

type Variant = 'primary' | 'secondary' | 'tertiary' | 'inverse' | 'lime' | 'ghost-paper'

const base =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-pill px-5 text-body font-semibold whitespace-nowrap ' +
  'transition-[background-color,border-color,color,transform] duration-150 ease-out active:translate-y-px ' +
  'disabled:cursor-not-allowed disabled:opacity-60'

const variants: Record<Variant, string> = {
  primary: 'bg-forest text-paper hover:bg-forest-deep',
  secondary: 'border border-forest/40 bg-transparent text-forest hover:border-forest hover:bg-stone/60',
  tertiary: 'px-2 text-forest underline decoration-transparent underline-offset-4 hover:decoration-current',
  inverse: 'bg-paper text-forest hover:bg-stone',
  lime: 'bg-lime text-forest hover:bg-lime-hover',
  'ghost-paper': 'border border-paper/40 text-paper hover:border-paper hover:bg-paper/10',
}

interface CommonProps {
  variant?: Variant
  icon?: ReactNode
  children: ReactNode
  className?: string
}

/**
 * In a form, pressing the button would first blur the field. The field then shows its error, the
 * button moves down and the click is lost. Keyboard use is not affected.
 */
const keepFieldFocus = (e: MouseEvent<HTMLButtonElement>) => {
  if (e.currentTarget.form) e.preventDefault()
}

export function Button({
  variant = 'secondary',
  icon,
  children,
  className = '',
  type = 'button',
  ...rest
}: CommonProps & ComponentProps<'button'>) {
  return (
    <button type={type} className={`${base} ${variants[variant]} ${className}`} onMouseDown={keepFieldFocus} {...rest}>
      {icon}
      {children}
    </button>
  )
}

export function ButtonLink({
  variant = 'secondary',
  icon,
  children,
  className = '',
  ...rest
}: CommonProps & ComponentProps<'a'>) {
  return (
    <a className={`${base} ${variants[variant]} ${className}`} {...rest}>
      {icon}
      {children}
    </a>
  )
}

/** Same look as ButtonLink, for routes inside the app (client-side navigation). */
export function ButtonLinkTo({
  variant = 'secondary',
  icon,
  children,
  className = '',
  ...rest
}: CommonProps & ComponentProps<typeof Link>) {
  return (
    <Link className={`${base} ${variants[variant]} ${className}`} {...rest}>
      {icon}
      {children}
    </Link>
  )
}
