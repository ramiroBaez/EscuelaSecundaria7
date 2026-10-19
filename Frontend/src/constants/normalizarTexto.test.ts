import { describe, expect, it } from 'vitest'
import { normalizarBusqueda } from './normalizarTexto'

// Tests de caracterización: documentan el comportamiento actual de la función
// (ver el comentario de normalizarTexto.ts) para que un cambio futuro no lo rompa.
describe('normalizarBusqueda', () => {
  it('pasa a minúsculas', () => {
    expect(normalizarBusqueda('MATEMÁTICA')).toBe('matematica')
  })

  it('ignora los acentos', () => {
    expect(normalizarBusqueda('Educación Física')).toBe('educacionfisica')
  })

  it('trata la eñe como n (no la elimina)', () => {
    expect(normalizarBusqueda('Ñandú')).toBe('nandu')
  })

  it('elimina los espacios por completo, no solo los colapsa', () => {
    expect(normalizarBusqueda('  1   a  ')).toBe('1a')
  })

  it('"1° A" y "1a" se consideran equivalentes', () => {
    expect(normalizarBusqueda('1° A')).toBe(normalizarBusqueda('1a'))
  })

  it('"1º A" (con la o ordinal) también equivale a "1a"', () => {
    expect(normalizarBusqueda('1º A')).toBe('1a')
  })

  it('ignora caracteres especiales como - : · y puntuación', () => {
    expect(normalizarBusqueda('Lengua - Práctica: 2·B.')).toBe('lenguapractica2b')
  })

  it('conserva los dígitos', () => {
    expect(normalizarBusqueda('3° 2da')).toBe('32da')
  })

  it('un string vacío devuelve vacío', () => {
    expect(normalizarBusqueda('')).toBe('')
  })

  it('un texto sin letras ni dígitos devuelve vacío', () => {
    expect(normalizarBusqueda(' - ° : ')).toBe('')
  })

  it('es idempotente: normalizar dos veces da lo mismo que una', () => {
    const una = normalizarBusqueda('Ñandú 1° A')
    expect(normalizarBusqueda(una)).toBe(una)
  })
})
