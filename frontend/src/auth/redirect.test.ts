import { describe, expect, it } from 'vitest'
import { loginUrl, safeNext } from './redirect'
import { can, hasRole } from './permissions'
import { msUntilExpiry, readExpiry } from './tokenStorage'
import { fakeJwt, makeUser } from '../test/renderApp'

describe('safeNext', () => {
  it.each([
    ['/staze/12?tab=komentari', '/staze/12?tab=komentari'],
    [null, '/'],
    ['', '/'],
    ['https://evil.example', '/'],
    ['//evil.example', '/'],
    ['/\\evil.example', '/'],
    ['javascript:alert(1)', '/'],
    ['/prijava?next=/admin', '/'],
    ['/registracija', '/'],
  ])('%s → %s', (input, expected) => {
    expect(safeNext(input)).toBe(expected)
  })

  it('builds the login URL with next and the expiry reason', () => {
    expect(loginUrl('/staze/nova?x=1', 'istekla')).toBe('/prijava?next=%2Fstaze%2Fnova%3Fx%3D1&sesija=istekla')
    expect(loginUrl('/')).toBe('/prijava')
  })
})

describe('permissions', () => {
  it('admin passes every role check; others only their own', () => {
    expect(hasRole(makeUser({ role: 'admin' }), ['author'])).toBe(true)
    expect(hasRole(makeUser({ role: 'author' }), ['admin'])).toBe(false)
    expect(hasRole(null, ['hiker'])).toBe(false)
    expect(can.createTrail(makeUser({ role: 'hiker' }))).toBe(false)
    expect(can.createTrail(makeUser({ role: 'author' }))).toBe(true)
    expect(can.accessAdmin(makeUser({ role: 'author' }))).toBe(false)
  })
})

describe('token expiry', () => {
  it('reads exp from the payload and treats malformed tokens as expired', () => {
    const token = fakeJwt(120)
    expect(readExpiry(token)! * 1000).toBeGreaterThan(Date.now())
    expect(msUntilExpiry(token)).toBeGreaterThan(100_000)
    expect(readExpiry('not-a-jwt')).toBeNull()
    expect(msUntilExpiry('not-a-jwt')).toBeLessThanOrEqual(0)
  })
})
