import { act, fireEvent, render, screen, within } from '@testing-library/react'
import type { WriteFailure } from '@/shared/writeFailure'
import { UserPicker } from '../UserPicker'

const users = [
  { id: 2, nickname: 'Jeremie' },
  { id: 5, nickname: 'Camille' },
]
const onSelect = jest.fn<Promise<WriteFailure | null>, [number]>()
const getButton = (name: RegExp) => screen.getByRole('button', { name })

beforeEach(() => onSelect.mockReset())

describe('UserPicker', () => {
  it('lists the users as buttons', () => {
    render(<UserPicker users={users} onSelect={onSelect} />)

    expect(within(screen.getByRole('list')).getAllByRole('listitem')).toHaveLength(2)
    expect(getButton(/^Jeremie$/)).toBeInTheDocument()
    expect(getButton(/^Camille$/)).toBeInTheDocument()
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
