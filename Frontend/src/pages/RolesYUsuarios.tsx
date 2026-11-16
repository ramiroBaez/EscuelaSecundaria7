import { useState } from 'react';
import { useApiFetch } from '../hooks/useApiFetch';
import { useToast } from '../hooks/useToast';
import { useUsuarioModal } from '../hooks/useUsuarioModal';
import { useBusqueda } from '../hooks/useBusqueda';
import { apiFetch, ApiError } from '../services/api';
import { PERMISOS } from '../constants/permisos';
import type { Usuario } from '../types/Usuario';
import type { Personal } from '../types/Personal';
import type { Rol, RolDetalle } from '../types/Rol';
import type { Permiso } from '../types/Permiso';
import { Buscador } from '../components/elements/Buscador';
import FiltroEstadoActivo, { type ValorEstadoActivo } from '../components/elements/FiltroEstadoActivo';
import EstadoBadge from '../components/elements/EstadoBadge';
import EstadoCarga from '../components/elements/EstadoCarga';
import UsuarioModal from '../components/modals/UsuarioModal';
import PanelRoles from '../components/cards/PanelRoles';
import PanelPermisos from '../components/cards/PanelPermisos';
import ConfirmEliminar from '../components/modals/ConfirmEliminar';
import { TOAST } from '../constants/toastMessages';
import { normalizarBusqueda as norm } from '../constants/normalizarTexto';
import { useAuth } from '../hooks/useAuth';

import TarjetaMobile from '../components/elements/TarjetaMobile';
function RolesYUsuarios() {
  const { usuarioActual, tienePermiso } = useAuth();
  const puedeCrear = tienePermiso(PERMISOS.USUARIOS.crear);
  const puedeEditar = tienePermiso(PERMISOS.USUARIOS.editar);
  const puedeVerPersonal = tienePermiso(PERMISOS.PERSONAL.ver);

  const { data: rolesData,    loading: loadingRoles,    error: errorRoles    } = useApiFetch<Rol[]>('/roles');
  const { data: permisosData, loading: loadingPermisos, error: errorPermisos } = useApiFetch<Permiso[]>('/permisos');
  const { data: usuariosData, setData: setUsuarios, recargar: recargarUsuarios, loading: loadingUsuarios, error: errorUsuarios } = useApiFetch<Usuario[]>('/usuarios');
  const { data: personalData, recargar: recargarPersonal } = useApiFetch<Personal[]>(puedeCrear && puedeVerPersonal ? '/personal' : null);

  const roles    = rolesData ?? [];
  // El Administrador no puede darse de baja a sí mismo: se quedaría sin acceso.
  const permisos = permisosData ?? [];
  const todosUsuarios = usuariosData ?? [];
  const personalSinUsuario = (personalData ?? []).filter(p => p.activo && !p.usuario);

  const [activeTab,        setActiveTab]        = useState<'usuarios' | 'permisos'>('usuarios');
  const [selectedRolId,    setSelectedRolId]    = useState(0);
  const [usuarioAEliminar, setUsuarioAEliminar] = useState<number | null>(null);
  const [filtroEstado,     setFiltroEstado]     = useState<ValorEstadoActivo>('activo');

  // Detalle del rol seleccionado: la lista de roles no trae los permisos anidados, solo el detalle.
  const { data: rolDetalleData } = useApiFetch<RolDetalle>(selectedRolId ? `/roles/${selectedRolId}` : null);

  const { busquedaUsuarios, setBusquedaUsuarios } = useBusqueda();

  const {
    modalAbierto:  modalUsuario,
    modoEdicion:   modoEdicionUsuario,
    usuarioEditando,
    form:          formUsuario,
    errores:       erroresUsuario,
    abrirModalNuevo,
    abrirModalEdicion,
    cerrarModal:   cerrarModalUsuario,
    handleChange:  handleChangeUsuario,
    handlePersonalChange,
    handleRolesChange,
    validarForm:   validarUsuario,
  } = useUsuarioModal();

  const { mostrarToast, mostrarError } = useToast();

  // Seleccionar primer rol al cargar. Ajuste de estado durante el render (no en
  // un efecto): el guard `!selectedRolId` hace que solo se dispare una vez.
  if (rolesData && rolesData.length > 0 && !selectedRolId) {
    setSelectedRolId(rolesData[0].id);
  }

  // ── Usuarios ──────────────────────────────────────────────────────────────

  const usuariosPorEstado = todosUsuarios.filter(u =>
    filtroEstado === '' ? true : filtroEstado === 'activo' ? u.activo : !u.activo
  );

  const usuariosFiltrados = usuariosPorEstado.filter(u =>
    norm(`${u.personal.apellido} ${u.personal.nombre}`).includes(norm(busquedaUsuarios))
  );

  const handleEliminarUsuario = async () => {
    if (!usuarioAEliminar) return;
    try {
      const desactivado = await apiFetch<Usuario>(`/usuarios/${usuarioAEliminar}`, { method: 'PATCH' });
      setUsuarios(prev => (prev ?? []).map(u => u.id === usuarioAEliminar ? desactivado : u));
      mostrarToast(TOAST.USUARIO_ELIMINADO);
    } catch (e) {
      mostrarError(e instanceof ApiError ? e.message : 'No se pudo dar de baja el usuario.');
    } finally {
      setUsuarioAEliminar(null);
    }
  };

  const handleReactivarUsuario = async (id: number) => {
    try {
      const reactivado = await apiFetch<Usuario>(`/usuarios/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ activo: true }),
      });
      setUsuarios(prev => (prev ?? []).map(u => u.id === id ? reactivado : u));
      mostrarToast('Usuario reactivado correctamente.');
    } catch (e) {
      mostrarError(e instanceof ApiError ? e.message : 'No se pudo reactivar el usuario.');
    }
  };

  const handleGuardarUsuario = async () => {
    if (!validarUsuario(!modoEdicionUsuario)) return;

    try {
      if (modoEdicionUsuario && usuarioEditando) {
        const actualizado = await apiFetch<Usuario>(`/usuarios/${usuarioEditando}`, {
          method: 'PUT',
          body: JSON.stringify({
            rolIds: formUsuario.rolIds,
            ...(formUsuario.contrasenia ? { contrasenia: formUsuario.contrasenia } : {}),
          }),
        });
        setUsuarios(prev => (prev ?? []).map(u => u.id === usuarioEditando ? actualizado : u));
        cerrarModalUsuario();
        mostrarToast(TOAST.USUARIO_MODIFICADO);
      } else {
        const personalElegido = personalSinUsuario.find(p => String(p.id) === formUsuario.personalId);
        if (!personalElegido) return;
        const nombresRoles = roles.filter(r => formUsuario.rolIds.includes(r.id)).map(r => r.nombre);
        await apiFetch('/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            email: personalElegido.email,
            contrasenia: formUsuario.contrasenia,
            roles: nombresRoles,
          }),
        });
        recargarUsuarios();
        recargarPersonal();
        cerrarModalUsuario();
        mostrarToast('Cuenta de usuario creada correctamente.');
      }
    } catch (e) {
      mostrarError(e instanceof ApiError ? e.message : 'No se pudo guardar el usuario.');
    }
  };

  // ── Carga / error ─────────────────────────────────────────────────────────

  const loading = loadingRoles || loadingPermisos || loadingUsuarios;
  const error   = errorRoles   || errorPermisos   || errorUsuarios;
  if (loading || error) return <EstadoCarga loading={loading} error={error} />;

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-8">

      {/* Encabezado */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-headline text-headline-md font-bold text-on-surface">
            Gestión de Roles y Usuarios
          </h1>
          <p className="font-body text-body-sm text-on-surface-variant mt-1">
            Administración de accesos, cuentas de usuarios y permisos del sistema.
          </p>
        </div>
        {activeTab === 'usuarios' && puedeCrear && (
          <button
            onClick={() => abrirModalNuevo()}
            disabled={personalSinUsuario.length === 0}
            title={personalSinUsuario.length === 0 ? 'Todo el personal activo ya tiene cuenta de usuario' : undefined}
            className="cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-sm px-4 py-2.5 bg-primary text-background font-label text-label-md rounded-xl hover:opacity-90 transition-all duration-200 shrink-0 shadow-sm"
          >
            <span className="material-symbols-outlined text-[1.25rem]">person_add</span>
            Crear cuenta
          </button>
        )}
      </div>

      {/* Card principal con pestañas integradas */}
      <div className="bg-background rounded-xl border border-outline-variant shadow-sm overflow-hidden">

        {/* Nav de pestañas — mismo fondo que el header de tabla */}
        <div className="flex overflow-x-auto scrollbar-custom border-b border-outline-variant bg-surface-container">
          {(['usuarios', 'permisos'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className="shrink-0 py-3 px-4 font-label text-label-md transition-colors duration-200 border-b-2 cursor-pointer border-transparent text-on-surface-variant hover:text-on-surface data-[active=true]:border-primary data-[active=true]:text-primary whitespace-nowrap"
              data-active={activeTab === tab}
            >
              {tab === 'usuarios' ? 'Usuarios' : 'Roles y Permisos'}
            </button>
          ))}
        </div>

        {activeTab === 'usuarios' ? (

          /* ── PESTAÑA USUARIOS ── */
          <>
            {/* SearchBar y filtro de estado */}
            <div className="px-4 pt-3 pb-2 bg-surface-container border-b border-outline-variant flex flex-wrap items-center justify-between gap-3">
              <Buscador value={busquedaUsuarios} onChange={setBusquedaUsuarios} placeholder="Buscar por nombre o apellido..." />
              <FiltroEstadoActivo valor={filtroEstado} onChange={setFiltroEstado} />
            </div>

            {/* Barra superior: contador */}
            <div className="flex items-center justify-between px-4 py-3 bg-surface-container border-b border-outline-variant">
              <p className="font-body text-body-sm text-on-surface-variant">
                {busquedaUsuarios
                  ? `${usuariosFiltrados.length} de ${usuariosPorEstado.length} ${usuariosPorEstado.length === 1 ? 'usuario' : 'usuarios'} encontrado${usuariosFiltrados.length !== 1 ? 's' : ''}`
                  : `${usuariosPorEstado.length} ${usuariosPorEstado.length === 1 ? 'usuario' : 'usuarios'} registrados`}
              </p>
            </div>

            {usuariosFiltrados.length === 0 ? (
              <div className="px-4 py-10 text-center font-body text-body-sm text-on-surface-variant">
                {busquedaUsuarios
                  ? 'No se encontraron usuarios que coincidan con la búsqueda.'
                  : 'No hay usuarios registrados.'}
              </div>
            ) : (
              <>
                {/* Vista escritorio: tabla — directamente en el card, igual que GestionEstudiantes */}
                <div className="hidden lg:block">
                <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-surface-container border-b border-outline-variant">
                      <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Usuario</th>
                      <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Email</th>
                      <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Roles</th>
                      <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Estado</th>
                      <th className="w-24 text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {usuariosFiltrados.map(user => (
                      <tr key={user.id} className="hover:bg-surface-container-high transition-colors duration-150">
                        <td className="px-4 py-3 font-body text-body-sm text-on-surface font-medium whitespace-nowrap">{user.personal.apellido}, {user.personal.nombre}</td>
                        <td className="px-4 py-3 font-body text-body-sm text-on-surface-variant whitespace-nowrap">{user.personal.email}</td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            {(user.roles ?? []).length === 0 ? (
                              <span className="font-body text-xs text-on-surface-variant">—</span>
                            ) : (
                              (user.roles ?? []).map(rol => (
                                <span key={rol.id} className="inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-xs font-medium bg-secondary-container/50 text-on-secondary-container">
                                  {rol.nombre}
                                </span>
                              ))
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <EstadoBadge estado={user.activo ? 'Activo' : 'Inactivo'} />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-xs">
                            {puedeEditar && user.activo && (
                              <button
                                onClick={() => abrirModalEdicion(user, user.personal)}
                                className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                                title="Editar usuario"
                                aria-label="Editar usuario"
                              >
                                <span className="material-symbols-outlined text-[1.25rem]">edit</span>
                              </button>
                            )}
                            {puedeEditar && user.activo && user.id !== usuarioActual?.id && (
                              <button
                                onClick={() => setUsuarioAEliminar(user.id)}
                                className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-error-container hover:text-error transition-colors duration-150"
                                title="Dar de baja usuario"
                                aria-label="Dar de baja usuario"
                              >
                                <span className="material-symbols-outlined text-[1.25rem]">delete</span>
                              </button>
                            )}
                            {puedeEditar && !user.activo && (
                              <button
                                onClick={() => handleReactivarUsuario(user.id)}
                                className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                                title="Reactivar usuario"
                                aria-label="Reactivar usuario"
                              >
                                <span className="material-symbols-outlined text-[1.25rem]">restart_alt</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>

                {/* Footer */}
                <div className="px-4 py-3 bg-surface-container border-t border-outline-variant">
                  <p className="font-body text-body-sm text-on-surface-variant">
                    {usuariosFiltrados.length} {usuariosFiltrados.length === 1 ? 'usuario' : 'usuarios'}
                  </p>
                </div>
                </div>

                {/* Vista mobile/tablet: cards */}
                <div className="lg:hidden flex flex-col gap-3 p-4">
                  {usuariosFiltrados.map(user => (
                    <TarjetaMobile
                key={user.id}
                info={
                  <div>
                          <p className="font-body text-body-sm text-on-surface font-medium">{user.personal.apellido}, {user.personal.nombre}</p>
                          <p className="font-body text-xs text-on-surface-variant mt-0.5">{user.personal.email}</p>
                        </div>
                }
                acciones={
                  <>
                    {puedeEditar && user.activo && (
                      <button
                        onClick={() => abrirModalEdicion(user, user.personal)}
                        className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                        title="Editar usuario"
                        aria-label="Editar usuario"
                      >
                        <span className="material-symbols-outlined text-[1.25rem]">edit</span>
                      </button>
                    )}
                    {puedeEditar && user.activo && user.id !== usuarioActual?.id && (
                      <button
                        onClick={() => setUsuarioAEliminar(user.id)}
                        className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-error-container hover:text-error transition-colors duration-150"
                        title="Dar de baja usuario"
                        aria-label="Dar de baja usuario"
                      >
                        <span className="material-symbols-outlined text-[1.25rem]">delete</span>
                      </button>
                    )}
                    {puedeEditar && !user.activo && (
                      <button
                        onClick={() => handleReactivarUsuario(user.id)}
                        className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                        title="Reactivar usuario"
                        aria-label="Reactivar usuario"
                      >
                        <span className="material-symbols-outlined text-[1.25rem]">restart_alt</span>
                      </button>
                    )}
                  </>
                }
              >
                <div className="flex items-center justify-between gap-2 flex-wrap border-t border-outline-variant pt-3">
                  <div className="flex flex-wrap gap-1.5">
                    {(user.roles ?? []).map(rol => (
                      <span key={rol.id} className="inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-xs font-medium bg-secondary-container/50 text-on-secondary-container">
                        {rol.nombre}
                      </span>
                    ))}
                  </div>
                  <EstadoBadge estado={user.activo ? 'Activo' : 'Inactivo'} />
                </div>
              </TarjetaMobile>
                  ))}
                </div>
              </>
            )}
          </>

        ) : (

          /* ── PESTAÑA ROLES Y PERMISOS (informativa: los roles son fijos) ── */
          <div className="flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x divide-outline-variant min-h-[480px]">
            <PanelRoles
              roles={roles}
              selectedRolId={selectedRolId}
              onSelectRol={setSelectedRolId}
            />
            {rolDetalleData && (
              <PanelPermisos
                rol={rolDetalleData}
                permisos={permisos}
              />
            )}
          </div>
        )}
      </div>

      {/* Modal crear / editar usuario */}
      {modalUsuario && (
        <UsuarioModal
          modoEdicion={modoEdicionUsuario}
          form={formUsuario}
          errores={erroresUsuario}
          rolesOpciones={roles}
          personalOpciones={
            !modoEdicionUsuario
              ? personalSinUsuario.map(p => ({ id: p.id, label: `${p.apellido}, ${p.nombre} (${p.email})` }))
              : undefined
          }
          onClose={cerrarModalUsuario}
          onGuardar={handleGuardarUsuario}
          onChange={handleChangeUsuario}
          onPersonalChange={pid => handlePersonalChange(pid, personalSinUsuario.find(p => String(p.id) === pid))}
          onRolesChange={handleRolesChange}
        />
      )}

      {/* Modal confirmar eliminar usuario */}
      {usuarioAEliminar && (
        <ConfirmEliminar
          titulo="Dar de baja usuario"
          textoConfirmar="Dar de baja"
          mensaje={
            <>
              ¿Estás seguro de que querés dar de baja al usuario{' '}
              <strong className="text-on-surface">
                {(() => { const u = todosUsuarios.find(u => u.id === usuarioAEliminar); return u ? `${u.personal.apellido}, ${u.personal.nombre}` : ''; })()}
              </strong>? Dejará de poder iniciar sesión, pero se conserva su historial.
            </>
          }
          onConfirmar={handleEliminarUsuario}
          onCancelar={() => setUsuarioAEliminar(null)}
        />
      )}

    </div>
  );
}

export default RolesYUsuarios;
