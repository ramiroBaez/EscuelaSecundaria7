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

  it('no exige una longitud mínima: eso se valida al crear la contraseña, no al usarla', () => {
    expect(loginSchema.safeParse({ ...valido, password: 'abc' }).success).toBe(true)
  })
})
