import { render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import NotFoundPage from '../pages/404'

// next/head needs the Next.js runtime; React puts the title in the document by itself
jest.mock('next/head', () => ({ __esModule: true, default: ({ children }: { children: ReactNode }) => children }))

describe('NotFoundPage', () => {
  it('says that the page does not exist and links to the conversations', () => {
    render(<NotFoundPage />)

    expect(document.title).toBe('Page introuvable - leboncoin')
    expect(screen.getByRole('heading', { level: 1, name: 'Page introuvable' })).toBeInTheDocument()
    expect(screen.getByText('Cette page n’existe pas ou n’est plus disponible.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Retour à mes conversations' })).toHaveAttribute('href', '/')
  })
})
