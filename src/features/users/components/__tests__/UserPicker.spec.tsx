import { act, fireEvent, render, screen, within } from '@testing-library/react'
import type { WriteFailure } from '@/shared/writeFailure'
import { UserPicker } from '../UserPicker'

const users = [
  { id: 2, nickname: 'Jeremie', hasConversation: true },
  { id: 5, nickname: 'Camille', hasConversation: false },
]
const onSelect = jest.fn<Promise<WriteFailure | null>, [number]>()
const getButton = (name: RegExp) => screen.getByRole('button', { name })

beforeEach(() => onSelect.mockReset())

describe('UserPicker', () => {
  it('separates the first conversations from the others', () => {
    render(<UserPicker users={users} onSelect={onSelect} />)

    const getSection = (name: string) => within(screen.getByRole('region', { name }))
    expect(getSection('Première conversation').getAllByRole('button')).toEqual([getButton(/^Camille\s*Commencer à écrire$/)])
    expect(getSection('Vous vous parlez déjà').getAllByRole('button')).toEqual([
      getButton(/^Jeremie\s*Reprendre la conversation$/),
    ])
  })

  it('finds a person by name', () => {
    render(<UserPicker users={users} onSelect={onSelect} />)
    const search = (value: string) =>
      fireEvent.change(screen.getByRole('searchbox', { name: 'Nom de la personne' }), { target: { value } })

    search('jér')
    expect(screen.getAllByRole('button')).toEqual([getButton(/^Jeremie/)])
    expect(screen.queryByRole('region', { name: 'Première conversation' })).not.toBeInTheDocument()

    expect(screen.getByRole('status')).toHaveTextContent('1 personne trouvée')

    search('e')
    expect(screen.getByRole('status')).toHaveTextContent('2 personnes trouvées')

    search('zoé')
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Personne ne porte ce nom.')
  })

  it('opens one conversation, however many clicks, and shows the progress', async () => {
    let answer: (failure: WriteFailure | null) => void = () => {}
    onSelect.mockReturnValue(
      new Promise((resolve) => {
        answer = resolve
      }),
    )
    render(<UserPicker users={users} onSelect={onSelect} />)

    // In the same batch: React has not rendered the "opening" state yet at the second click
    act(() => {
      getButton(/Camille/).click()
      getButton(/Camille/).click()
    })
    fireEvent.click(getButton(/Jeremie/))

    expect(onSelect.mock.calls).toEqual([[5]])
    expect(getButton(/Camille/)).toHaveTextContent('Ouverture…')
    expect(getButton(/Jeremie/)).not.toHaveTextContent('Ouverture…')
    expect(screen.getByRole('status')).toHaveTextContent('Ouverture…')

    await act(async () => answer(null))
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
    expect(screen.getByRole('alert')).toBeEmptyDOMElement()
  })

  it.each<[WriteFailure, string]>([
    ['not-found', 'Cet utilisateur n’est plus disponible.'],
    ['unavailable', 'La conversation n’a pas pu être ouverte. Réessayez dans quelques instants.'],
    ['uncertain', 'La conversation n’a pas pu être ouverte. Réessayez dans quelques instants.'],
    ['invalid', 'La conversation n’a pas pu être ouverte. Réessayez dans quelques instants.'],
  ])('explains the failure "%s" and allows another try', async (failure, expected) => {
    onSelect.mockResolvedValueOnce(failure).mockResolvedValueOnce(null)
    render(<UserPicker users={users} onSelect={onSelect} />)

    await act(async () => void fireEvent.click(getButton(/Camille/)))
    expect(screen.getByRole('alert')).toHaveTextContent(expected)

    await act(async () => void fireEvent.click(getButton(/Camille/)))
    expect(onSelect).toHaveBeenCalledTimes(2)
    expect(screen.getByRole('alert')).toBeEmptyDOMElement()
  })
})
