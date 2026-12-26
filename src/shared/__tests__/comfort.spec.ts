import { defaultComfort, readComfort, toComfortAttributes, toComfortCookie, type Comfort } from '../comfort'

const comfort: Comfort = { textSize: 'x-large', hasReadableFont: true, hasMoreSpace: true, hasQuickReplies: false }

describe('the comfort cookie', () => {
  it.each([[defaultComfort], [comfort]])('gives back the choices %j, among other cookies', (choices) => {
    const [cookie] = toComfortCookie(choices).split('; ')

    expect(readComfort(`other=large; ${cookie}; last=1`)).toEqual(choices)
  })

  it.each([[undefined], [''], ['comfort='], ['comfort="><script>'], ['not-comfort=large.airy']])(
    'uses the default choices for %j',
    (cookies) => {
      expect(readComfort(cookies)).toEqual(defaultComfort)
    },
  )
})

describe('toComfortAttributes', () => {
  it('gives the attributes that globals.css reads', () => {
    expect(toComfortAttributes(comfort)).toEqual({
      'data-text-size': 'x-large',
      'data-font': 'readable',
      'data-spacing': 'airy',
      'data-quick-replies': 'off',
    })
  })
})
