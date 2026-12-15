import { describe, expect, it } from 'vitest'
import { makeTrailDetail } from '../../test/trailDetail'
import { emptyTrailForm, openFields, parseCoordinatePair, parseDecimal, parseInteger, toFormValues, trailFormSchema } from './schema'
import type { TrailFormValues } from './schema'

const valid = toFormValues(makeTrailDetail())
const problems = (change: Partial<TrailFormValues>) =>
  Object.fromEntries(openFields({ ...valid, ...change }).map((o) => [o.field, o.message]))

describe('pravila forme', () => {
  it('turns a loaded trail back into exactly the TrailInput the Engine expects', () => {
    expect(trailFormSchema.parse(valid)).toEqual({
      name: 'Uspon na Midžor',
      mountain_range_id: 1,
      trail_type: 'summit',
      difficulty: 'medium',
      length_km: 14.5,
      total_ascent_m: 820,
      highest_point_m: 2169,
      peak_latitude: 43.395,
      peak_longitude: 22.678,
      recommended_season: 'summer',
      recommended_start_time: 'early_morning',
      estimated_duration_min: 360,
      group_size_min: 2,
      group_size_max: 12,
      equipment: 'Štapovi i jakna za vetar',
      steps: ['Babin zub', 'Greben', 'Midžor'],
      image_url: 'https://slike.test/midzor.jpg',
      tags: { is_marked: true, has_water_source: false, has_mountain_hut: true, kid_friendly: false, pets_allowed: false },
    })
  })

  it('asks for every required field, the photograph and tags aside', () => {
    expect(openFields(emptyTrailForm)).toHaveLength(16)
    expect(openFields(emptyTrailForm).map((o) => o.field)).not.toContain('image_url')
  })

  it.each<[string, Partial<TrailFormValues>, string]>([
    ['dužina 0', { length_km: '0' }, 'length_km'],
    ['dužina tekst', { length_km: 'dugo' }, 'length_km'],
    ['uspon decimalan', { total_ascent_m: '12,5' }, 'total_ascent_m'],
    ['uspon negativan', { total_ascent_m: '−5' }, 'total_ascent_m'],
    ['vrh iznad Everesta', { highest_point_m: '21690' }, 'highest_point_m'],
    ['širina van opsega', { peak_latitude: '90,1' }, 'peak_latitude'],
    ['dužina van opsega', { peak_longitude: '-180,5' }, 'peak_longitude'],
    ['koordinata u minutima', { peak_latitude: '43°23′' }, 'peak_latitude'],
    ['trajanje 0', { duration: { hours: '0', minutes: '' } }, 'duration.hours'],
    ['minuti 75', { duration: { hours: '1', minutes: '75' } }, 'duration.minutes'],
    ['grupa 0', { group: { min: '0', max: '4' } }, 'group.min'],
    ['grupa naopako', { group: { min: '6', max: '2' } }, 'group.max'],
    ['prazna deonica', { steps: [{ text: 'A' }, { text: '  ' }] }, 'steps'],
    ['bez deonica', { steps: [] }, 'steps'],
    ['predug naziv', { name: 'a'.repeat(201) }, 'name'],
    ['preveliki broj', { total_ascent_m: '99999999999' }, 'total_ascent_m'],
  ])('refuses: %s', (_, change, field) => {
    expect(Object.keys(problems(change))).toEqual([field])
  })

  it('accepts the limits themselves', () => {
    expect(problems({ peak_latitude: '-90', peak_longitude: '180', highest_point_m: '8.849', total_ascent_m: '0' })).toEqual({})
    expect(problems({ duration: { hours: '', minutes: '45' }, group: { min: '1', max: '1' } })).toEqual({})
  })

  it('reads numbers the way they are written in Serbia', () => {
    expect([parseInteger('2.169'), parseInteger('2169'), parseInteger('2,5')]).toEqual([2169, 2169, null])
    expect([parseDecimal('14,5'), parseDecimal('14.5'), parseDecimal('−3,2'), parseDecimal('')]).toEqual([14.5, 14.5, -3.2, null])
  })

  it('splits a pair of coordinates copied from a map', () => {
    expect(parseCoordinatePair('43.3958, 22.6772')).toEqual({ latitude: '43,3958', longitude: '22,6772' })
    expect(parseCoordinatePair('43,3958')).toBeNull()
  })
})
