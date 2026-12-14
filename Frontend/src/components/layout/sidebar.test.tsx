import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Sidebar, { type MenuItem } from './sidebar'
import { AuthContext, type AuthContextValue } from '../../hooks/useAuth'
import { TemaContext, type TemaContextType } from '../../hooks/useTema'
import {
  TamanioTextoContext,
  type TamanioTextoContextType,
} from '../../hooks/useTamanioTexto'
import { GESTION, ROLES, SOLO_ADMIN, type RolSistema } from '../../constants/roles'
import type { UsuarioAutenticado } from '../../types/Auth'
import { menuData } from '../../types/props/layoutProps'

const MENU: MenuItem[] = [
  { id: 'inicio', label: 'Inicio', icon: 'home', href: '/' },
  { id: 'estudiantes', label: 'Estudiantes', icon: 'groups', href: '/estudiantes', roles: GESTION },
  { id: 'usuarios', label: 'Usuarios', icon: 'manage_accounts', href: '/usuarios', roles: SOLO_ADMIN },
  {
    id: 'estructura',
    label: 'Estructura',
    icon: 'domain',
    href: '/estructura',
    subItems: [
      { name: 'Cursos', href: '/estructura/cursos' },
      { name: 'Aulas', href: '/estructura/aulas', roles: GESTION },
      { name: 'Permisos', href: '/estructura/permisos', roles: SOLO_ADMIN },
    ],
  },
  {
    id: 'administracion',
    label: 'Administración',
    icon: 'admin_panel_settings',
    href: '/administracion',
    subItems: [{ name: 'Roles', href: '/administracion/roles', roles: SOLO_ADMIN }],
  },
]

function usuarioConRoles(roles: RolSistema[]): UsuarioAutenticado {
  return { id: 1, personalId: 1, email: 'x@ees7.edu.ar', nombre: 'Ana', apellido: 'Díaz', roles, permisos: [], preferencias: { temaOscuro: false, tamanioTexto: 'normal' } }
}

const cambiarTema = vi.fn()
const aumentarTamanio = vi.fn()
const disminuirTamanio = vi.fn()

function renderSidebar(
  roles: RolSistema[] | null,
  opciones: { isOpen?: boolean; onClose?: () => void; tamanio?: TamanioTextoContextType['tamanio']; esOscuro?: boolean; menu?: MenuItem[] } = {},
) {
  const auth: AuthContextValue = {
    usuarioActual: roles ? usuarioConRoles(roles) : null,
    personalIdActual: roles ? 1 : null,
    cargando: false,
    estaAutenticado: roles !== null,
    tieneRol: (...pedidos) => roles !== null && pedidos.some((rol) => roles.includes(rol)),
    tienePermiso: () => false,
    login: vi.fn(),
    logout: vi.fn(),
  }
  const tema: TemaContextType = { esOscuro: opciones.esOscuro ?? false, cambiarTema, aplicarTema: vi.fn() }
  const texto: TamanioTextoContextType = {
    tamanio: opciones.tamanio ?? 'normal',
    aumentarTamanio,
    disminuirTamanio,
    aplicarTamanio: vi.fn(),
  }

  return render(
    <MemoryRouter initialEntries={['/']}>
      <AuthContext.Provider value={auth}>
        <TemaContext.Provider value={tema}>
          <TamanioTextoContext.Provider value={texto}>
            <Sidebar menu={opciones.menu ?? MENU} isOpen={opciones.isOpen ?? true} onClose={opciones.onClose ?? vi.fn()} />
          </TamanioTextoContext.Provider>
        </TemaContext.Provider>
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

function simularPantalla(esMobile: boolean) {
  // jsdom no implementa matchMedia y el Sidebar lo consulta en un efecto.
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockReturnValue({ matches: esMobile, addEventListener: vi.fn(), removeEventListener: vi.fn() }),
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  simularPantalla(false)
})

describe('Sidebar: menú filtrado por rol', () => {
  it('el Docente solo ve el ítem libre y los submenús sin restricción', () => {
    renderSidebar([ROLES.DOCENTE])

    expect(screen.getByText('Inicio')).toBeInTheDocument()
    expect(screen.getByText('Estructura')).toBeInTheDocument()
    expect(screen.getByText('Cursos')).toBeInTheDocument()
    expect(screen.queryByText('Estudiantes')).not.toBeInTheDocument()
    expect(screen.queryByText('Usuarios')).not.toBeInTheDocument()
    expect(screen.queryByText('Aulas')).not.toBeInTheDocument()
    expect(screen.queryByText('Permisos')).not.toBeInTheDocument()
  })

  it('el Administrador ve todo el menú', () => {
    renderSidebar([ROLES.ADMINISTRADOR])

    for (const texto of ['Inicio', 'Estudiantes', 'Usuarios', 'Estructura', 'Cursos', 'Aulas', 'Permisos', 'Administración', 'Roles']) {
      expect(screen.getByText(texto)).toBeInTheDocument()
    }
  })

  it('la conducción (Directivo) ve la gestión pero no lo exclusivo del Administrador', () => {
    renderSidebar([ROLES.DIRECTIVO])

    expect(screen.getByText('Estudiantes')).toBeInTheDocument()
    expect(screen.getByText('Aulas')).toBeInTheDocument()
    expect(screen.queryByText('Usuarios')).not.toBeInTheDocument()
    expect(screen.queryByText('Permisos')).not.toBeInTheDocument()
  })

  it.each([ROLES.DIRECTIVO, ROLES.SECRETARIO])('%s no ve Mis Cursadas ni Mis Cursos', (rol) => {
    renderSidebar([rol], { menu: menuData })

    expect(screen.queryByText('Mis Cursadas')).not.toBeInTheDocument()
    expect(screen.queryByText('Mis Cursos')).not.toBeInTheDocument()
  })

  it.each([ROLES.DOCENTE, ROLES.ADMINISTRADOR])('%s ve Mis Cursadas y Mis Cursos', (rol) => {
    renderSidebar([rol], { menu: menuData })

    expect(screen.getByText('Mis Cursadas')).toBeInTheDocument()
    expect(screen.getByText('Mis Cursos')).toBeInTheDocument()
  })

  it('un padre cuyos hijos quedan todos ocultos desaparece', () => {
    renderSidebar([ROLES.DOCENTE])

    expect(screen.queryByText('Administración')).not.toBeInTheDocument()
    expect(screen.queryByText('Roles')).not.toBeInTheDocument()
  })

  it('un usuario con varios roles ve la unión de lo que ve cada rol', () => {
    renderSidebar([ROLES.DOCENTE, ROLES.PRECEPTOR, ROLES.SECRETARIO])

    expect(screen.getByText('Estudiantes')).toBeInTheDocument()
    expect(screen.queryByText('Usuarios')).not.toBeInTheDocument()
  })

  it('sin sesión solo quedan los ítems sin restricción de rol', () => {
    renderSidebar(null)

    expect(screen.getByText('Inicio')).toBeInTheDocument()
    expect(screen.queryByText('Estudiantes')).not.toBeInTheDocument()
    expect(screen.queryByText('Administración')).not.toBeInTheDocument()
  })

  it('los ítems son links que apuntan a su ruta', () => {
    renderSidebar([ROLES.ADMINISTRADOR])

    expect(screen.getByRole('link', { name: /Estudiantes/ })).toHaveAttribute('href', '/estudiantes')
    expect(screen.getByRole('link', { name: 'Cursos' })).toHaveAttribute('href', '/estructura/cursos')
  })

  it('muestra los roles del usuario en la cabecera', () => {
    renderSidebar([ROLES.DOCENTE, ROLES.PRECEPTOR])

    expect(screen.getByText('Docente · Preceptor')).toBeInTheDocument()
  })
})

describe('Sidebar: interacción', () => {
  it('el botón de minimizar llama a onClose', () => {
    const onClose = vi.fn()
    renderSidebar([ROLES.DOCENTE], { onClose })

    fireEvent.click(screen.getByRole('button', { name: 'Minimizar menú' }))

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('al navegar en mobile se cierra solo (drawer)', () => {
    simularPantalla(true)
    const onClose = vi.fn()
    renderSidebar([ROLES.DOCENTE], { onClose })

    expect(onClose).toHaveBeenCalled()
  })

  it('en escritorio no se cierra al montar', () => {
    const onClose = vi.fn()
    renderSidebar([ROLES.DOCENTE], { onClose })

    expect(onClose).not.toHaveBeenCalled()
  })

  it('el submenú se despliega al hacer click en el padre', () => {
    renderSidebar([ROLES.ADMINISTRADOR])
    const padre = screen.getByRole('button', { name: /Estructura/ })

    fireEvent.click(padre)

    expect(padre.nextElementSibling).toHaveClass('grid-rows-[1fr]')
    fireEvent.click(padre)
    expect(padre.nextElementSibling).toHaveClass('grid-rows-[0fr]')
  })

  it('con el menú cerrado el panel queda fuera de pantalla y sin overlay', () => {
    const { container } = renderSidebar([ROLES.DOCENTE], { isOpen: false })

    expect(container.querySelector('nav')).toHaveClass('-translate-x-full')
    expect(container.querySelector('[aria-hidden="true"]')).toBeNull()
  })

  it('con el menú abierto el click en el overlay lo cierra', () => {
    const onClose = vi.fn()
    const { container } = renderSidebar([ROLES.DOCENTE], { isOpen: true, onClose })

    fireEvent.click(container.querySelector('[aria-hidden="true"]')!)

    expect(onClose).toHaveBeenCalledTimes(1)
  })
})

describe('Sidebar: tema y tamaño de letra', () => {
  it('aumentar y disminuir el tamaño llaman a sus handlers', () => {
    renderSidebar([ROLES.DOCENTE], { tamanio: 'grande' })

    fireEvent.click(screen.getByRole('button', { name: 'Aumentar tamaño de letra' }))
    fireEvent.click(screen.getByRole('button', { name: 'Reducir tamaño de letra' }))

    expect(aumentarTamanio).toHaveBeenCalledTimes(1)
    expect(disminuirTamanio).toHaveBeenCalledTimes(1)
  })

  it('en el tamaño mínimo no se puede reducir, y en el máximo no se puede aumentar', () => {
    const { unmount } = renderSidebar([ROLES.DOCENTE], { tamanio: 'normal' })
    expect(screen.getByRole('button', { name: 'Reducir tamaño de letra' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Aumentar tamaño de letra' })).toBeEnabled()
    unmount()

    renderSidebar([ROLES.DOCENTE], { tamanio: 'extra-grande' })
    expect(screen.getByRole('button', { name: 'Aumentar tamaño de letra' })).toBeDisabled()
  })

  it('el switch de tema refleja el estado y llama a cambiarTema', () => {
    renderSidebar([ROLES.DOCENTE], { esOscuro: true })
    const interruptor = screen.getByRole('checkbox')

    expect(interruptor).toBeChecked()
    fireEvent.click(interruptor)

    expect(cambiarTema).toHaveBeenCalledTimes(1)
  })
})

describe('Sidebar: menú real de la app (accesos de la entrega final)', () => {
  it('la conducción ve Estadísticas pero no Intensificaciones', () => {
    renderSidebar([ROLES.DIRECTIVO], { menu: menuData })

    expect(screen.getByText('Estadísticas')).toBeInTheDocument()
    expect(screen.queryByText('Intensificaciones')).not.toBeInTheDocument()
    expect(screen.queryByText('Roles y Usuarios')).not.toBeInTheDocument()
  })

  it('el Docente ve Intensificaciones y Mis Cursos, pero no Estadísticas', () => {
    renderSidebar([ROLES.DOCENTE], { menu: menuData })

    expect(screen.getByText('Intensificaciones')).toBeInTheDocument()
    expect(screen.getByText('Mis Cursos')).toBeInTheDocument()
    expect(screen.queryByText('Estadísticas')).not.toBeInTheDocument()
  })

  it('el EMATP ve Estadísticas e Intensificaciones (consulta total)', () => {
    renderSidebar([ROLES.EMATP], { menu: menuData })

    expect(screen.getByText('Estadísticas')).toBeInTheDocument()
    expect(screen.getByText('Intensificaciones')).toBeInTheDocument()
  })
})
