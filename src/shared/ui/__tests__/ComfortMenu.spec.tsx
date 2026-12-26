import { fireEvent, render, screen } from '@testing-library/react'
import { defaultComfort, readComfort } from '../../comfort'
import { ComfortMenu } from '../ComfortMenu'

const root = document.documentElement
const openMenu = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Confort de lecture' }))

  return screen.getByRole<HTMLDialogElement>('dialog', { name: 'Confort de lecture' })
}

// jsdom does not implement the dialogs
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
  }
})

beforeEach(() => {
  document.cookie = 'comfort=; max-age=0; path=/'
})

describe('ComfortMenu', () => {
  it('stays closed until it is asked for, and closes with its button or a click outside', () => {
    render(<ComfortMenu />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    const dialog = openMenu()
    fireEvent.click(screen.getByText('Taille du texte'))
    expect(dialog.open).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }))
    expect(dialog.open).toBe(false)

    openMenu()
    fireEvent.click(dialog)
    expect(dialog.open).toBe(false)
  })

  it('applies each choice at once and remembers it', () => {
    render(<ComfortMenu />)
    openMenu()

    fireEvent.click(screen.getByRole('radio', { name: 'Très grande' }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Police plus lisible' }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Plus d’espace' }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Réponses rapides' }))

    expect(root.dataset).toMatchObject({ textSize: 'x-large', font: 'readable', spacing: 'airy', quickReplies: 'off' })
    expect(readComfort(document.cookie)).toEqual({
      textSize: 'x-large',
      hasReadableFont: true,
      hasMoreSpace: true,
      hasQuickReplies: false,
    })
  })

  it('finds the saved choices again', () => {
    document.cookie = 'comfort=large.airy; path=/'

    render(<ComfortMenu />)
    openMenu()

    expect(root.dataset).toMatchObject({ textSize: 'large', font: 'default', spacing: 'airy', quickReplies: 'on' })
    expect(screen.getByRole('radio', { name: 'Grande' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Plus d’espace' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Police plus lisible' })).not.toBeChecked()
  })

  it('shows the default choices to a new visitor', () => {
    render(<ComfortMenu />)

    expect(readComfort(document.cookie)).toEqual(defaultComfort)
    expect(root.dataset.textSize).toBe('normal')
  })
})
