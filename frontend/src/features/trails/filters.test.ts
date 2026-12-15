import { describe, expect, it } from 'vitest'
import { activeFilters, emptyFilters, normalizeNumber, parseFilters, parsePage, toApiParams, toSearchParams } from './filters'

const parse = (query: string) => parseFilters(new URLSearchParams(query))

describe('filters in the URL', () => {
  it('survives a round trip and leaves defaults out', () => {
    const query = 'q=Mid%C5%BEor&masiv=1&tezina=hard&tip=ridge&duzina_od=4.5&uspon_do=900&sort=newest&strana=3'
    expect(toSearchParams(parse(query), parsePage(new URLSearchParams(query))).toString()).toBe(query)
    expect(toSearchParams(emptyFilters).toString()).toBe('')
  })

  it('ignores values the Engine would reject', () => {
    expect(parse('masiv=abc&tezina=extreme&tip=toString&sort=popular&duzina_od=-3&uspon_do=x')).toEqual(emptyFilters)
    expect(parsePage(new URLSearchParams('strana=0'))).toBe(1)
    expect(parsePage(new URLSearchParams('strana=-2'))).toBe(1)
  })

  it('sends only documented parameters', () => {
    expect(toApiParams(parse('q=Trem&masiv=7&duzina_od=5&trajanje_do=6'))).toEqual({
      search: 'Trem',
      mountain_range_id: 7,
      difficulty: undefined,
      trail_type: undefined,
      sort: 'rating',
    })
  })

  it('reads Serbian decimals and labels limits', () => {
    expect(normalizeNumber('4,5')).toBe('4.5')
    expect(normalizeNumber('pet')).toBe('')
    const labels = activeFilters(parse('duzina_od=4.5&duzina_do=10&uspon_do=1500&masiv=1'), () => 'Stara planina')
    expect(labels.map((f) => f.label)).toEqual(['Stara planina', 'Dužina: 4,5–10 km', 'Uspon: do 1.500 m'])
  })
})
