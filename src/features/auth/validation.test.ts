import { describe, expect, it } from 'vitest'
import { changePasswordSchema, loginSchema, normalizeUsername } from './validation'

describe('normalizeUsername', () => {
  it('trims, lowercases, and strips internal whitespace', () => {
    expect(normalizeUsername('  Dharanikumar  ')).toBe('dharanikumar')
    expect(normalizeUsername('George Gabriel')).toBe('georgegabriel')
  })
})

describe('loginSchema', () => {
  it('accepts valid normalized usernames and non-empty password', () => {
    const result = loginSchema.safeParse({
      username: '  Dharanikumar ',
      password: 'temporary-value',
    })
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.username).toBe('dharanikumar')
    }
  })

  it('rejects usernames with invalid characters or short length', () => {
    expect(loginSchema.safeParse({ username: 'ab', password: 'secret' }).success).toBe(false)
    expect(loginSchema.safeParse({ username: 'user@bad', password: 'secret' }).success).toBe(false)
  })
})

describe('changePasswordSchema', () => {
  it('enforces strong password and matching confirmation', () => {
    const valid = changePasswordSchema.safeParse({
      newPassword: 'StrongPassword123',
      confirmPassword: 'StrongPassword123',
    })
    expect(valid.success).toBe(true)

    const mismatch = changePasswordSchema.safeParse({
      newPassword: 'StrongPassword123',
      confirmPassword: 'DifferentPassword123',
    })
    expect(mismatch.success).toBe(false)

    const weak = changePasswordSchema.safeParse({
      newPassword: 'short',
      confirmPassword: 'short',
    })
    expect(weak.success).toBe(false)
  })
})
