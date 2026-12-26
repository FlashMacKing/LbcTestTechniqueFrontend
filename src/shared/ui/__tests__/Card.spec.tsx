import { render, screen } from '@testing-library/react'
import { Card } from '../Card'

describe('Card', () => {
  it('is a link around its content when it has an address', () => {
    render(<Card href="/conversations/1">Jeremie</Card>)

    expect(screen.getByRole('link', { name: 'Jeremie' })).toHaveAttribute('href', '/conversations/1')
  })

  it('is not interactive without an address', () => {
    render(<Card>Jeremie</Card>)

    expect(screen.getByText('Jeremie')).toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })
})
