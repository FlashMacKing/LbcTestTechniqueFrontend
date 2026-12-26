import { render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import ErrorPage from '../pages/_error'

// next/head needs the Next.js runtime; React puts the title in the document by itself
jest.mock('next/head', () => ({ __esModule: true, default: ({ children }: { children: ReactNode }) => children }))

describe('ErrorPage', () => {
  it('explains the problem and offers to try again or to go back', () => {
    render(<ErrorPage />)

    expect(document.title).toBe('Un problème est survenu - leboncoin')
    expect(screen.getByRole('heading', { level: 1, name: 'Un problème est survenu' })).toBeInTheDocument()
    expect(screen.getByText('La page n’a pas pu s’afficher. Réessayez dans quelques instants.')).toBeInTheDocument()
    const retry = screen.getByRole<HTMLButtonElement>('button', { name: 'Réessayer' })
    expect(retry).toHaveAttribute('type', 'submit')
    // Without an action, the form reloads the current address
    expect(retry.form).not.toHaveAttribute('action')
    expect(screen.getByRole('link', { name: 'Retour à mes conversations' })).toHaveAttribute('href', '/')
  })
})
