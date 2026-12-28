import { render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { LocaleProvider } from '@/shared/i18n/LocaleContext'
import WelcomePage from '../pages/welcome'

// next/head needs the Next.js runtime; React puts the title in the document by itself
jest.mock('next/head', () => ({ __esModule: true, default: ({ children }: { children: ReactNode }) => children }))

const users = [
  { id: 1, nickname: 'Thibaut' },
  { id: 4, nickname: 'Elodie' },
]
const success = { status: 'success' as const, users, currentUserId: null, hasFailed: false }

// What the browser sends when this button is pressed
const getFormData = (button: HTMLButtonElement) => ({
  ...Object.fromEntries(new FormData(button.form ?? undefined)),
  [button.name]: button.value,
})

describe('WelcomePage', () => {
  it('asks who the visitor is, with a form that works without JavaScript', () => {
    render(<WelcomePage {...success} />)

    expect(document.title).toBe('Bienvenue - leboncoin')
    expect(screen.getByRole('heading', { level: 1, name: /^Bonjour\s! Qui êtes-vous\s\?$/ })).toBeInTheDocument()
    expect(screen.getAllByRole('button').map(({ textContent }) => textContent)).toEqual(['TJe suis Thibaut', 'EJe suis Elodie'])

    const elodie = screen.getByRole<HTMLButtonElement>('button', { name: 'Je suis Elodie' })
    expect(elodie.form).toHaveAttribute('action', '/api/session')
    expect(elodie.form).toHaveAttribute('method', 'post')
    expect(getFormData(elodie)).toEqual({ userId: '4', locale: 'fr' })
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('recognises the person who comes back, in English', () => {
    render(
      <LocaleProvider value="en">
        <WelcomePage {...success} currentUserId={4} />
      </LocaleProvider>,
    )

    expect(screen.getByRole('button', { name: 'I am Thibaut' })).toBeInTheDocument()
    const elodie = screen.getByRole<HTMLButtonElement>('button', { name: 'I am still Elodie' })
    expect(getFormData(elodie)).toEqual({ userId: '4', locale: 'en' })
  })

  it('says that the last choice failed, and lets the visitor choose again', () => {
    render(<WelcomePage {...success} hasFailed />)

    expect(screen.getByRole('alert')).toHaveTextContent('Votre messagerie n’a pas pu s’ouvrir.')
    expect(screen.getAllByRole('button')).toHaveLength(2)
  })

  it('offers to try again when the people cannot be loaded', () => {
    render(<WelcomePage status="error" />)

    expect(screen.getByRole('alert')).toHaveTextContent('Les utilisateurs sont indisponibles')
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Réessayer' }).form).toHaveAttribute('method', 'get')
  })

  it('explains that there is nobody to choose', () => {
    render(<WelcomePage {...success} users={[]} />)

    expect(screen.getByText('Aucun utilisateur disponible')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
