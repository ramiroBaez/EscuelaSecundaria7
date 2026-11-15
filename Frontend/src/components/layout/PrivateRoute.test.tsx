import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import PrivateRoute, { RutaPublica } from './PrivateRoute'
import { AuthContext, type AuthContextValue } from '../../hooks/useAuth'
import { ROLES, type RolSistema } from '../../constants/roles'

// Pantalla de login de prueba: muestra a qué ruta quería ir el usuario.
function PantallaLogin() {
  const location = useLocation()
  const desde = (location.state as { from?: { pathname: string } } | null)?.from?.pathname
  return <p>Pantalla de login (desde: {desde ?? 'ninguna'})</p>
}

function authDe(roles: RolSistema[] | null, sobrescribir: Partial<AuthContextValue> = {}): AuthContextValue {
  return {
    usuarioActual: null,
    personalIdActual: null,
    cargando: false,
    estaAutenticado: roles !== null,
    tieneRol: (...pedidos) => roles !== null && pedidos.some((rol) => roles.includes(rol)),
    tienePermiso: () => false,
    login: vi.fn(),
    logout: vi.fn(),
    ...sobrescribir,
  }
}

function renderRuta(auth: AuthContextValue, roles?: RolSistema[]) {
  return render(
    <MemoryRouter initialEntries={['/privada']}>
      <AuthContext.Provider value={auth}>
        <Routes>
          <Route element={<PrivateRoute roles={roles} />}>
            <Route path="/privada" element={<p>Contenido privado</p>} />
          </Route>
          <Route path="/login" element={<PantallaLogin />} />
          <Route path="/sin-permiso" element={<p>Pantalla 403</p>} />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

describe('PrivateRoute', () => {
  it('sin sesión redirige a /login y no muestra el contenido', () => {
    renderRuta(authDe(null))

    expect(screen.getByText(/Pantalla de login/)).toBeInTheDocument()
    expect(screen.queryByText('Contenido privado')).not.toBeInTheDocument()
  })

  it('sin sesión guarda la ruta de origen para volver después de loguearse', () => {
    renderRuta(authDe(null))

    expect(screen.getByText('Pantalla de login (desde: /privada)')).toBeInTheDocument()
  })

  it('mientras carga la sesión no redirige ni muestra el contenido', () => {
    renderRuta(authDe(null, { cargando: true }))

    expect(screen.queryByText(/Pantalla de login/)).not.toBeInTheDocument()
    expect(screen.queryByText('Contenido privado')).not.toBeInTheDocument()
  })

  it('autenticado y sin roles exigidos muestra el contenido', () => {
    renderRuta(authDe([ROLES.DOCENTE]))

    expect(screen.getByText('Contenido privado')).toBeInTheDocument()
  })

  it('autenticado pero sin el rol requerido redirige a /sin-permiso (403)', () => {
    renderRuta(authDe([ROLES.DOCENTE]), [ROLES.ADMINISTRADOR])

    expect(screen.getByText('Pantalla 403')).toBeInTheDocument()
    expect(screen.queryByText('Contenido privado')).not.toBeInTheDocument()
  })

  it('autenticado con el rol correcto muestra el contenido', () => {
    renderRuta(authDe([ROLES.ADMINISTRADOR]), [ROLES.ADMINISTRADOR])

    expect(screen.getByText('Contenido privado')).toBeInTheDocument()
  })

  it('alcanza con tener uno de los roles requeridos', () => {
    renderRuta(authDe([ROLES.PRECEPTOR]), [ROLES.DOCENTE, ROLES.PRECEPTOR])

    expect(screen.getByText('Contenido privado')).toBeInTheDocument()
  })

  it('sin sesión gana el login aunque se exija un rol (no cae en /sin-permiso)', () => {
    renderRuta(authDe(null), [ROLES.ADMINISTRADOR])

    expect(screen.getByText(/Pantalla de login/)).toBeInTheDocument()
    expect(screen.queryByText('Pantalla 403')).not.toBeInTheDocument()
  })
})

describe('RutaPublica', () => {
  function renderPublica(auth: AuthContextValue) {
    return render(
      <MemoryRouter initialEntries={['/login']}>
        <AuthContext.Provider value={auth}>
          <Routes>
            <Route path="/login" element={<RutaPublica><p>Formulario de login</p></RutaPublica>} />
            <Route path="/" element={<p>Inicio</p>} />
          </Routes>
        </AuthContext.Provider>
      </MemoryRouter>,
    )
  }

  it('sin sesión muestra a sus hijos', () => {
    renderPublica(authDe(null))

    expect(screen.getByText('Formulario de login')).toBeInTheDocument()
  })

  it('con sesión redirige al inicio', () => {
    renderPublica(authDe([ROLES.DOCENTE]))

    expect(screen.getByText('Inicio')).toBeInTheDocument()
    expect(screen.queryByText('Formulario de login')).not.toBeInTheDocument()
  })

  it('mientras carga la sesión no muestra el formulario ni redirige', () => {
    renderPublica(authDe(null, { cargando: true }))

    expect(screen.queryByText('Formulario de login')).not.toBeInTheDocument()
    expect(screen.queryByText('Inicio')).not.toBeInTheDocument()
  })
})
