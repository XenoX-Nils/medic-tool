import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BodySchema } from '../../src/components/BodySchema'

describe('BodySchema', () => {
  it('jede Region ist als echter Button mit deutschem Label erreichbar', async () => {
    const onSelect = vi.fn()
    render(<BodySchema onSelect={onSelect} />)
    for (const l of ['Kopf', 'Torso', 'Arm links', 'Arm rechts', 'Bein links', 'Bein rechts']) {
      expect(screen.getByRole('button', { name: l })).toBeInTheDocument()
    }
    await userEvent.click(screen.getByRole('button', { name: 'Arm links' }))
    expect(onSelect).toHaveBeenCalledWith('arm-links')
  })
  it('Markierung nicht nur über Farbe: aria-pressed', () => {
    render(<BodySchema highlighted={['kopf']} />)
    expect(screen.getByRole('button', { name: 'Kopf' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Torso' })).toHaveAttribute('aria-pressed', 'false')
  })
})
