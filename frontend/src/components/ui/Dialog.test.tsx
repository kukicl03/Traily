import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ConfirmDialog } from './Dialog'

// jsdom has no showModal(); emulate the parts the component relies on.
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute('open', '')
}
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
  this.removeAttribute('open')
}

describe('ConfirmDialog', () => {
  it('is labelled by its title and wires both actions', async () => {
    const onClose = vi.fn()
    const onConfirm = vi.fn()
    render(
      <ConfirmDialog
        open
        onClose={onClose}
        onConfirm={onConfirm}
        title="Obrisati prelazak?"
        description="Ova radnja se ne može poništiti."
        confirmLabel="Obriši prelazak"
      />,
    )
    const dialog = screen.getByRole('dialog', { name: 'Obrisati prelazak?' })
    expect(dialog).toHaveProperty('open', true)
    expect(dialog.getAttribute('aria-describedby')).toBeTruthy()

    await userEvent.click(screen.getByRole('button', { name: 'Obriši prelazak' }))
    expect(onConfirm).toHaveBeenCalledOnce()
    await userEvent.click(screen.getByRole('button', { name: 'Odustani' }))
    await userEvent.click(screen.getByRole('button', { name: 'Zatvori' }))
    expect(onClose).toHaveBeenCalledTimes(2)
  })
})
