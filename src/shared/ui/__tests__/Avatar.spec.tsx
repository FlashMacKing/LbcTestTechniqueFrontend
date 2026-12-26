import { render, screen } from '@testing-library/react'
import { Avatar } from '../Avatar'

describe('Avatar', () => {
  it.each([
    ['Jeremie', 'J'],
    ['  élodie', 'É'],
    ['😀 Sam', '😀'],
    ['   ', '?'],
  ])('for the name "%s", shows "%s"', (name, initial) => {
    render(<Avatar name={name} />)

    expect(screen.getByText(initial)).toBeInTheDocument()
  })

  it('is hidden from assistive technologies', () => {
    render(<Avatar name="Jeremie" />)

    expect(screen.getByText('J')).toHaveAttribute('aria-hidden', 'true')
  })
})
