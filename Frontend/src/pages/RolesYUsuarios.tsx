import React, { useState } from 'react';
import type { RolesYUsuariosProps, Usuario } from '../types/rolesYusuariosProps';

interface PermisoSistema {
  id: string;
  modulo: string;
  descripcion: string;
}

interface RolConPermisos {
  rolName: string;
  permisosIds: string[];
}

const mockUsuarios: Usuario[] = [
  { id: '1', nombre: 'Ana Díaz', email: 'adiaz@ees7.edu.ar', rol: 'Administrador', estado: 'Activo' },
  { id: '2', nombre: 'Carlos Gómez', email: 'cgomez@ees7.edu.ar', rol: 'Preceptor', estado: 'Activo' },
  { id: '3', nombre: 'María Rodríguez', email: 'mrodriguez@ees7.edu.ar', rol: 'Directivo', estado: 'Inactivo' },
];

const masterPermisos: PermisoSistema[] = [
  { id: 'p1', modulo: 'Trayectorias Educativas', descripcion: 'Modificar legajos y estados de alumnos' },
  { id: 'p2', modulo: 'Seguimiento y Evaluación', descripcion: 'Carga de calificaciones y asistencia' },
  { id: 'p3', modulo: 'Roles y Usuarios', descripcion: 'Gestión total de usuarios y asignación de roles' },
  { id: 'p4', modulo: 'Estructura Institucional', descripcion: 'Configuración de ciclos lectivos, cursos y divisiones' },
  { id: 'p5', modulo: 'Recursos Humanos', descripcion: 'Administración de licencias, asistencias y asignaciones docentes' },
];

const inicialRolesPermisos: RolConPermisos[] = [
  { rolName: 'Administrador', permisosIds: ['p1', 'p2', 'p3', 'p4', 'p5'] },
  { rolName: 'Directivo', permisosIds: ['p1', 'p4'] },
  { rolName: 'Preceptor', permisosIds: ['p1'] },
  { rolName: 'Docente', permisosIds: ['p2'] },
];

export const RolesYUsuarios: React.FC<RolesYUsuariosProps> = ({ usuariosIniciales }) => {
  const [activeTab, setActiveTab] = useState<'usuarios' | 'permisos'>('usuarios');
  const [usuarios] = useState<Usuario[]>(usuariosIniciales || mockUsuarios);
  
  const [rolesPermisos, setRolesPermisos] = useState<RolConPermisos[]>(inicialRolesPermisos);
  const [selectedRol, setSelectedRol] = useState<string>('Administrador');

  const [nuevoRolName, setNuevoRolName] = useState('');
  const [mostrarFormRol, setMostrarFormRol] = useState(false);

  // Control del Modal de eliminación
  const [rolAEliminar, setRolAEliminar] = useState<string | null>(null);

  const currentRolData = rolesPermisos.find(r => r.rolName === selectedRol) || rolesPermisos[0];

  const handleTogglePermiso = (rolName: string, permisoId: string) => {
    setRolesPermisos(prevRoles =>
      prevRoles.map(rol => {
        if (rol.rolName === rolName) {
          const yaTienePermiso = rol.permisosIds.includes(permisoId);
          return {
            ...rol,
            permisosIds: yaTienePermiso
              ? rol.permisosIds.filter(id => id !== permisoId)
              : [...rol.permisosIds, permisoId]
          };
        }
        return rol;
      })
    );
  };

  const handleCrearNuevoRol = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nuevoRolName.trim()) return;

    if (rolesPermisos.some(r => r.rolName.toLowerCase() === nuevoRolName.trim().toLowerCase())) {
      alert('Este rol ya se encuentra registrado.');
      return;
    }

    const nuevoRol: RolConPermisos = {
      rolName: nuevoRolName.trim(),
      permisosIds: []
    };

    setRolesPermisos(prev => [...prev, nuevoRol]);
    setSelectedRol(nuevoRol.rolName);
    setNuevoRolName('');
    setMostrarFormRol(false);
  };

  const confirmarEliminarRol = () => {
    if (!rolAEliminar) return;
    const nuevosRoles = rolesPermisos.filter(rol => rol.rolName !== rolAEliminar);
    setRolesPermisos(nuevosRoles);
    setSelectedRol(nuevosRoles[0].rolName);
    setRolAEliminar(null);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto font-body text-body-sm select-none">
      
      {/* Encabezado */}
      <div className="space-y-1">
        <h1 className="text-xl sm:text-2xl md:text-headline-md font-headline text-on-surface">
          Gestión de Roles y Usuarios
        </h1>
        <p className="text-on-surface-variant text-xs sm:text-body-sm">
          Administración de accesos, cuentas de usuarios y permisos del sistema.
        </p>
      </div>

      {/* Selectores de Pestañas */}
      <div className="flex border-b border-outline-variant overflow-x-auto no-scrollbar">
        <button
          onClick={() => setActiveTab('usuarios')}
          className="py-3 px-4 font-label text-sm transition-colors duration-200 border-b-2 cursor-pointer border-transparent text-on-surface-variant hover:text-on-surface data-[active=true]:border-primary data-[active=true]:text-primary whitespace-nowrap"
          data-active={activeTab === 'usuarios'}
        >
          Usuarios
        </button>
        <button
          onClick={() => setActiveTab('permisos')}
          className="py-3 px-4 font-label text-sm transition-colors duration-200 border-b-2 cursor-pointer border-transparent text-on-surface-variant hover:text-on-surface data-[active=true]:border-primary data-[active=true]:text-primary whitespace-nowrap"
          data-active={activeTab === 'permisos'}
        >
          Permisos y Accesos
        </button>
      </div>

      {/* Contenedor Principal */}
      <div className="bg-surface-container rounded-xl shadow-sm border border-outline-variant overflow-hidden">
        {activeTab === 'usuarios' ? (
          
          /* PESTAÑA RESPONSIVE: USUARIOS */
          <div className="p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
              <h3 className="text-label-md text-on-surface font-semibold">Listado de Usuarios</h3>
              <button className="w-full sm:w-auto bg-primary text-background font-label text-sm px-5 py-2.5 rounded-lg cursor-pointer text-center font-medium shadow-xs">
                + Nuevo Usuario
              </button>
            </div>
            
            <div className="overflow-x-auto border border-outline-variant/40 rounded-lg">
              <table className="w-full text-left text-on-surface-variant border-collapse min-w-[500px]">
                <thead>
                  <tr className="bg-surface-container-high text-on-surface font-semibold text-xs border-b border-outline-variant">
                    <th className="p-3">Nombre</th>
                    <th className="p-3">Email</th>
                    <th className="p-3 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {usuarios.map((user) => (
                    <tr key={user.id} className="hover:bg-surface-container-high/60 transition-colors">
                      <td className="p-3 font-medium text-on-surface text-sm">{user.nombre}</td>
                      <td className="p-3 text-sm">{user.email}</td>
                      <td className="p-3 text-center">
                        <button className="text-primary hover:underline font-medium cursor-pointer text-sm">Editar</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          
          /* PESTAÑA RESPONSIVE: PERMISOS */
          <div className="flex flex-col md:flex-row min-h-[auto] md:min-h-[500px] divide-y md:divide-y-0 md:divide-x divide-outline-variant">
            
            {/* PANEL 1: SELECCIÓN DE ROLES (CORREGIDO SIN ANIDAMIENTO DE BOTONES) */}
            <div className="w-full md:w-1/3 p-4 flex flex-col justify-between bg-surface-container-high/40">
              <div className="space-y-3">
                <h3 className="text-label-md text-on-surface font-semibold">Roles Institucionales</h3>
                
                <div className="space-y-2 max-h-[220px] md:max-h-[340px] overflow-y-auto pr-1 scrollbar-custom">
                  {rolesPermisos.map((item) => {
                    const isSelected = item.rolName === selectedRol;
                    return (
                      <div
                        key={item.rolName}
                        onClick={() => setSelectedRol(item.rolName)}
                        className={`w-full flex items-center justify-between p-3.5 rounded-xl transition-all cursor-pointer border outline-none group gap-2 ${
                          isSelected
                            ? 'bg-secondary-container text-on-secondary-container border-outline-variant font-bold shadow-xs'
                            : 'bg-surface-container-high hover:bg-surface-variant text-on-surface-variant border-transparent'
                        }`}
                        style={{ WebkitTapHighlightColor: 'transparent' }}
                      >
                        {/* Nombre del Rol (Sin descripción, ocupando el espacio limpio) */}
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-semibold truncate">{item.rolName}</div>
                        </div>

                        {/* Botón de eliminación independiente */}
                        {item.rolName !== 'Administrador' && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation(); // Frena la propagación para que no se active el onClick del div padre
                              setRolAEliminar(item.rolName);
                            }}
                            title={`Eliminar rol ${item.rolName}`}
                            className={`w-8 h-8 rounded-lg transition-all shrink-0 flex items-center justify-center cursor-pointer active:scale-90 ${
                              isSelected 
                                ? 'text-error hover:bg-error/10' 
                                : 'text-on-surface-variant/50 hover:text-error hover:bg-error/10'
                            }`}
                            aria-label="Eliminar Rol"
                          >
                            <span className="material-symbols-outlined text-[1.35rem]">
                              delete
                            </span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Botón / Formulario Dinámico de Nuevo Rol */}
              <div className="mt-4 pt-4 border-t border-outline-variant">
                {!mostrarFormRol ? (
                  <button
                    onClick={() => setMostrarFormRol(true)}
                    className="w-full bg-primary hover:opacity-90 text-background font-label text-xs py-2.5 rounded-lg transition-all cursor-pointer text-center font-semibold"
                  >
                    + Agregar Nuevo Rol
                  </button>
                ) : (
                  <form onSubmit={handleCrearNuevoRol} className="space-y-3 bg-surface-container p-3 border border-outline-variant rounded-xl">
                    <input
                      type="text"
                      required
                      placeholder="Ej: Secretario, Bibliotecario"
                      value={nuevoRolName}
                      onChange={(e) => setNuevoRolName(e.target.value)}
                      className="w-full p-2 bg-surface-container-high border border-outline-variant rounded-lg text-on-surface text-xs focus:outline-primary"
                      autoFocus
                    />
                    <div className="flex gap-2 justify-end">
                      <button
                        type="button"
                        onClick={() => { setMostrarFormRol(false); setNuevoRolName(''); }}
                        className="text-on-surface-variant hover:text-on-surface text-xs px-3 py-1.5 cursor-pointer font-medium"
                      >
                        Cancelar
                      </button>
                      <button type="submit" className="bg-secondary-container text-on-secondary-container font-bold text-xs px-3 py-1.5 rounded-lg cursor-pointer">
                        Aceptar
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>

            {/* PANEL 2: MATRIZ DE PERMISOS */}
            <div className="w-full md:w-2/3 p-4 sm:p-6 flex flex-col justify-between space-y-6">
              <div>
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4 mb-5">
                  <div className="space-y-0.5 flex-1">
                    <h3 className="text-sm sm:text-label-md text-on-surface font-bold">
                      Permisos asignados a: <span className="text-primary">{currentRolData.rolName}</span>
                    </h3>
                  </div>
                </div>

                {/* Lista de tarjetas de permisos */}
                <div className="space-y-2.5 max-h-[300px] md:max-h-[340px] overflow-y-auto pr-1 scrollbar-custom select-none">
                  {masterPermisos.map((permiso) => {
                    const tieneAcceso = currentRolData.permisosIds.includes(permiso.id);
                    return (
                      <div
                        key={permiso.id}
                        onClick={() => handleTogglePermiso(currentRolData.rolName, permiso.id)}
                        className={`p-3.5 border rounded-xl flex items-center justify-between gap-4 cursor-pointer transition-all select-none ${
                          tieneAcceso
                            ? 'bg-surface-container-high border-outline-variant shadow-xs'
                            : 'bg-surface-container/30 border-outline-variant/40 opacity-75 hover:opacity-100'
                        }`}
                        style={{ WebkitTapHighlightColor: 'transparent' }}
                      >
                        <div className="space-y-1.5 pointer-events-none select-none flex-1">
                          <span className="inline-block text-[9px] font-bold text-primary uppercase tracking-wider bg-surface-variant px-1.5 py-0.5 rounded">
                            {permiso.modulo}
                          </span>
                          <h4 className="text-xs sm:text-body-sm font-semibold text-on-surface leading-tight">
                            {permiso.descripcion}
                          </h4>
                        </div>

                        <div className="flex items-center pointer-events-none shrink-0">
                          <input
                            type="checkbox"
                            checked={tieneAcceso}
                            readOnly
                            className="w-4 h-4 accent-primary cursor-pointer rounded border-outline-variant"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Footer interno */}
              <div className="pt-3 border-t border-outline-variant flex justify-between items-center text-xs text-on-surface-variant">
                <span>Permisos activos asignados: <strong>{currentRolData.permisosIds.length}</strong></span>
              </div>
            </div>

          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* MODAL EXTERNO FIJO PORTAL                                                 */}
      {/* ========================================================================= */}
      {rolAEliminar && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setRolAEliminar(null)}
          />
          
          <div className="relative bg-background border border-outline-variant w-[92%] sm:w-full max-w-[460px] rounded-2xl shadow-2xl overflow-hidden text-on-surface font-body animate-fade-in mx-auto">
            
            {/* Header del Modal */}
            <div className="p-5 flex justify-between items-center border-b border-outline-variant/30">
              <h3 className="text-lg sm:text-xl font-bold text-primary">
                Eliminar Rol Institucional
              </h3>
              <button 
                onClick={() => setRolAEliminar(null)}
                className="text-on-surface-variant hover:text-on-surface text-lg font-medium w-8 h-8 flex items-center justify-center rounded-full hover:bg-surface-container-high transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[1.25rem]">close</span>
              </button>
            </div>

            {/* Cuerpo del Modal */}
            <div className="p-5 text-sm sm:text-[15px] text-on-surface-variant leading-relaxed">
              ¿Estás seguro de que deseas eliminar el rol <strong className="text-on-surface font-bold">'{rolAEliminar}'</strong>? Esta acción no se puede deshacer.
            </div>

            {/* Footer del Modal */}
            <div className="px-5 pb-5 pt-2 flex justify-end items-center gap-4">
              <button
                onClick={confirmarEliminarRol}
                className="bg-[#800000] dark:bg-[#a8372b] hover:opacity-90 text-white font-label text-sm px-5 py-2.5 rounded-xl transition-all cursor-pointer font-bold shadow-md"
              >
                Eliminar
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default RolesYUsuarios;