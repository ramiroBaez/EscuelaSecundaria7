import { describe, expect, it } from 'vitest'
import { loginSchema } from './loginSchema'

const valido = { email: 'adiaz@ees7.edu.ar', password: 'adiaz2026' }

describe('loginSchema', () => {
  it('acepta un email y una contraseña válidos', () => {
    expect(loginSchema.safeParse(valido).success).toBe(true)
  })

  it('rechaza un email mal formado', () => {
    const r = loginSchema.safeParse({ ...valido, email: 'no-es-email' })
    expect(r.success).toBe(false)
    if (!r.success) {
      expect(r.error.issues[0].path).toEqual(['email'])
      expect(r.error.issues[0].message).toBe('Ingresá un email válido')
    }
  })

  it('rechaza una contraseña vacía con el mensaje de obligatoria', () => {
    const r = loginSchema.safeParse({ ...valido, password: '' })
    expect(r.success).toBe(false)
    if (!r.success) {
      expect(r.error.issues[0].path).toEqual(['password'])
      expect(r.error.issues[0].message).toBe('La contraseña es obligatoria')
    }
  })

  it('rechaza una contraseña de 3 caracteres (mínimo 6)', () => {
    const r = loginSchema.safeParse({ ...valido, password: 'abc' })
    expect(r.success).toBe(false)
    if (!r.success) {
      expect(r.error.issues[0].message).toBe('La contraseña debe tener al menos 6 caracteres')
    }
  })

  it('acepta una contraseña de exactamente 6 caracteres (límite)', () => {
    expect(loginSchema.safeParse({ ...valido, password: 'abcdef' }).success).toBe(true)
  })

  it('recordarme vale false por defecto', () => {
    const r = loginSchema.safeParse(valido)
    expect(r.success).toBe(true)
    if (r.success) expect(r.data.recordarme).toBe(false)
  })

  it('respeta recordarme cuando viene en true', () => {
    const r = loginSchema.safeParse({ ...valido, recordarme: true })
    expect(r.success).toBe(true)
    if (r.success) expect(r.data.recordarme).toBe(true)
  })
})
