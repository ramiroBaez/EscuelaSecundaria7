import { useState, useEffect } from 'react';
import { useFetch } from '../hooks/useFetch';
import { useToast } from '../context/ToastContext';
import { useUsuarioModal } from '../hooks/useUsuarioModal';
import type { Usuario } from '../types/Usuario';
import type { Rol } from '../types/Rol';
import { PERMISOS } from '../types/Permiso';
import EstadoCarga from '../components/EstadoCarga';
import UsuarioModal from '../components/UsuarioModal';
import PanelRoles from '../components/PanelRoles';
import PanelPermisos from '../components/PanelPermisos';

function RolesYUsuarios() {
  const { data: dataRoles,    loading: loadingRoles,    error: errorRoles    } = useFetch<Rol[]>('/data/roles.json');
  const { data: dataUsuarios, loading: loadingUsuarios, error: errorUsuarios } = useFetch<Usuario[]>('/data/usuarios.json');

  const [roles,    setRoles]    = useState<Rol[]>([]);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);

  useEffect(() => { if (dataRoles)    setRoles(dataRoles);       }, [dataRoles]);
  useEffect(() => { if (dataUsuarios) setUsuarios(dataUsuarios); }, [dataUsuarios]);

  const [activeTab,     setActiveTab]     = useState<'usuarios' | 'permisos'>('usuarios');
  const [selectedRolId, setSelectedRolId] = useState('');
  const [rolAEliminar,  setRolAEliminar]  = useState<string | null>(null);

  const {
    modalAbierto:  modalUsuario,
    usuarioEditando,
    form:          formUsuario,
    errores:       erroresUsuario,
    abrirModalNuevo,
    abrirModalEdicion,
    cerrarModal:   cerrarModalUsuario,
    handleChange:  handleUsuarioChange,
    handleEstado,
    validarForm:   validarUsuario,
  } = useUsuarioModal();

  const { mostrarToast } = useToast();

  // Seleccionar primer rol al cargar
  useEffect(() => {
    if (dataRoles && dataRoles.length > 0 && !selectedRolId) {
      setSelectedRolId(dataRoles[0].id);
    }
  }, [dataRoles]);

  const currentRol = roles.find(r => r.id === selectedRolId) ?? roles[0];

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleTogglePermiso = (rolId: string, permisoId: string) => {
    setRoles(prev =>
      prev.map(rol =>
        rol.id === rolId
          ? { ...rol, permisos: rol.permisos.includes(permisoId) ? rol.permisos.filter(id => id !== permisoId) : [...rol.permisos, permisoId] }
          : rol
      )
    );
  };

  const handleCrearRol = (nombre: string) => {
    const nuevoRol: Rol = { id: `r-${nombre.toLowerCase().replace(/\s+/g, '-')}`, nombre, permisos: [] };
    setRoles(prev => [...prev, nuevoRol]);
    setSelectedRolId(nuevoRol.id);
    mostrarToast('Rol creado con éxito...');
  };

  const confirmarEliminarRol = () => {
    if (!rolAEliminar) return;
    const restantes = roles.filter(r => r.id !== rolAEliminar);
    setRoles(restantes);
    setSelectedRolId(restantes[0]?.id ?? '');
    setRolAEliminar(null);
    mostrarToast('Rol eliminado con éxito...');
  };

  // ── Usuarios ──────────────────────────────────────────────────────────────

  const handleGuardarUsuario = () => {
    if (!validarUsuario()) return;

    if (usuarioEditando) {
      setUsuarios(prev => prev.map(u => u.id === usuarioEditando ? { ...u, ...formUsuario } : u));
    } else {
      setUsuarios(prev => [...prev, { id: `u-${prev.length + 1}`, ...formUsuario }]);
    }

    cerrarModalUsuario();
    mostrarToast();
  };

  // ── Carga / error ─────────────────────────────────────────────────────────

  const loading = loadingRoles || loadingUsuarios;
  const error   = errorRoles   || errorUsuarios;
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
      </div>

      {/* Card principal con pestañas integradas */}
      <div className="bg-background rounded-xl border border-outline-variant shadow-sm overflow-hidden">

        {/* Nav de pestañas — mismo fondo que el header de tabla */}
        <div className="flex border-b border-outline-variant bg-surface-container">
          {(['usuarios', 'permisos'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className="py-3 px-4 font-label text-label-md transition-colors duration-200 border-b-2 cursor-pointer border-transparent text-on-surface-variant hover:text-on-surface data-[active=true]:border-primary data-[active=true]:text-primary whitespace-nowrap"
              data-active={activeTab === tab}
            >
              {tab === 'usuarios' ? 'Usuarios' : 'Permisos y Accesos'}
            </button>
          ))}
        </div>

        {activeTab === 'usuarios' ? (

          /* ── PESTAÑA USUARIOS ── */
          <>
            {/* Barra superior: contador + botón */}
            <div className="flex items-center justify-between px-4 py-3 bg-surface-container border-b border-outline-variant">
              <p className="font-body text-body-sm text-on-surface-variant">
                {usuarios.length} {usuarios.length === 1 ? 'usuario' : 'usuarios'} registrados
              </p>
              <button
                onClick={abrirModalNuevo}
                className="cursor-pointer flex items-center gap-sm px-4 py-2 bg-primary text-background font-label text-label-md rounded-xl hover:opacity-90 transition-all duration-200 shadow-sm"
              >
                <span className="material-symbols-outlined text-[1.1rem] leading-none">add</span>
                Nuevo Usuario
              </button>
            </div>

            {/* Tabla — directamente en el card, igual que GestionEstudiantes */}
            <table className="w-full">
              <thead>
                <tr className="bg-surface-container border-b border-outline-variant">
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Apellido</th>
                  <th className="hidden sm:table-cell text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Nombre</th>
                  <th className="hidden md:table-cell text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Email</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Rol</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Estado</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {usuarios.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center font-body text-body-sm text-on-surface-variant">
                      No hay usuarios registrados.
                    </td>
                  </tr>
                ) : (
                  usuarios.map(user => (
                    <tr key={user.id} className="hover:bg-surface-container-high transition-colors duration-150">
                      <td className="px-4 py-3 font-body text-body-sm text-on-surface font-medium">{user.apellido}</td>
                      <td className="hidden sm:table-cell px-4 py-3 font-body text-body-sm text-on-surface">{user.nombre}</td>
                      <td className="hidden md:table-cell px-4 py-3 font-body text-body-sm text-on-surface-variant">{user.email}</td>
                      <td className="px-4 py-3 font-body text-body-sm text-on-surface">{user.rol}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-xs font-medium ${
                          user.estado === 'activo'
                            ? 'bg-secondary-container text-on-secondary-container'
                            : 'bg-surface-container-high text-on-surface-variant'
                        }`}>
                          {user.estado === 'activo' ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => abrirModalEdicion(user)}
                          className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                          title="Editar usuario"
                        >
                          <span className="material-symbols-outlined text-[1.25rem]">edit</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            {/* Footer */}
            <div className="px-4 py-3 bg-surface-container border-t border-outline-variant">
              <p className="font-body text-body-sm text-on-surface-variant">
                {usuarios.filter(u => u.estado === 'activo').length} activos
                {' · '}
                {usuarios.filter(u => u.estado === 'inactivo').length} inactivos
              </p>
            </div>
          </>

        ) : (

          /* ── PESTAÑA PERMISOS ── */
          <div className="flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x divide-outline-variant min-h-[480px]">
            <PanelRoles
              roles={roles}
              selectedRolId={selectedRolId}
              onSelectRol={setSelectedRolId}
              onEliminarRol={setRolAEliminar}
              onCrearRol={handleCrearRol}
            />
            {currentRol && (
              <PanelPermisos
                rol={currentRol}
                permisos={PERMISOS}
                onToggle={handleTogglePermiso}
              />
            )}
          </div>
        )}
      </div>

      {/* Modal nuevo / editar usuario */}
      {modalUsuario && (
        <UsuarioModal
          modoEdicion={!!usuarioEditando}
          form={formUsuario}
          errores={erroresUsuario}
          roles={roles}
          onClose={cerrarModalUsuario}
          onGuardar={handleGuardarUsuario}
          onChange={handleUsuarioChange}
          onEstado={handleEstado}
        />
      )}

      {/* Modal confirmar eliminar rol */}
      {rolAEliminar && (
        <div className="fixed inset-0 bg-black/50 z-[9999] flex items-center justify-center p-4 cursor-not-allowed">
          <div className="bg-background border border-outline-variant w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden cursor-auto">
            <div className="px-6 py-4 flex items-center justify-between border-b border-outline-variant">
              <h3 className="font-headline text-headline-sm font-bold text-on-surface">Eliminar rol</h3>
              <button
                onClick={() => setRolAEliminar(null)}
                className="cursor-pointer p-1 rounded-lg text-on-surface-variant hover:bg-surface-container-high transition-colors"
              >
                <span className="material-symbols-outlined text-[1.25rem]">close</span>
              </button>
            </div>

            <div className="p-6 font-body text-body-sm text-on-surface-variant">
              ¿Eliminar el rol <strong className="text-on-surface">{roles.find(r => r.id === rolAEliminar)?.nombre}</strong>? Esta acción no se puede deshacer.
            </div>

            <div className="px-6 pb-6 flex justify-end gap-3">
              <button
                onClick={() => setRolAEliminar(null)}
                className="cursor-pointer px-4 py-2 rounded-xl font-label text-label-md text-on-surface-variant border border-outline-variant hover:bg-surface-container-high transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={confirmarEliminarRol}
                className="cursor-pointer px-4 py-2 rounded-xl font-label text-label-md bg-error-container text-error font-semibold hover:opacity-80 transition-opacity"
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default RolesYUsuarios;
