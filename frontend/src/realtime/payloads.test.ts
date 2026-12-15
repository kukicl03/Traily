import { describe, expect, it } from 'vitest'
import { makeRoleRequest } from '../test/member'
import { newTransit, roleDecision, stormWarning } from '../test/sockets'
import { parseNotification, parseRoleRequest } from './payloads'

describe('payloads', () => {
  it('accepts every documented notification, extra properties included', () => {
    for (const n of [newTransit(1), stormWarning(2), stormWarning(3, { storm_kind: 'thunderstorm', extra: 1 }), roleDecision(4)])
      expect(parseNotification(n)).toBe(n)
  })

  it.each([
    ['null', null],
    ['text', 'novo'],
    ['an array', [newTransit(1)]],
    ['no id', { ...newTransit(1), id: undefined }],
    ['an id that is text', { ...newTransit(1), id: '1' }],
    ['an unknown type', { ...newTransit(1), type: 'party' }],
    ['no data', { ...newTransit(1), data: null }],
    ['no user', { ...newTransit(1), data: { transit_id: 1 } }],
    ['an unknown storm kind', stormWarning(1, { storm_kind: 'tornado' })],
    ['a broken date', { ...newTransit(1), created_at: 'juče' }],
    ['a trail id that is not a number', { ...newTransit(1), trail_id: '../admin' }],
  ])('drops a notification with %s', (_name, value) => expect(parseNotification(value)).toBeNull())

  it('checks role requests the same way', () => {
    const request = makeRoleRequest('pending')
    expect(parseRoleRequest(request)).toBe(request)
    expect(parseRoleRequest({ ...request, status: 'maybe' })).toBeNull()
    expect(parseRoleRequest({ ...request, user: null })).toBeNull()
  })
})
