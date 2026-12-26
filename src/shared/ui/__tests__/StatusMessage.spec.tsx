import { render, screen, within } from '@testing-library/react'
import { StatusMessage } from '../StatusMessage'

describe('StatusMessage', () => {
  it('announces an error with its action', () => {
    render(
      <StatusMessage
        variant="error"
        title="Service indisponible"
        description="Réessayez plus tard."
        action={<button type="button">Réessayer</button>}
      />,
    )

    const alert = within(screen.getByRole('alert'))
    expect(alert.getByRole('heading', { level: 2, name: 'Service indisponible' })).toBeInTheDocument()
    expect(alert.getByText('Réessayez plus tard.')).toBeInTheDocument()
    expect(alert.getByRole('button', { name: 'Réessayer' })).toBeInTheDocument()
  })

  it('shows an empty state without an alert', () => {
    render(<StatusMessage variant="empty" title="Aucun résultat" description="Rien à afficher." />)

    expect(screen.getByRole('heading', { level: 2, name: 'Aucun résultat' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
