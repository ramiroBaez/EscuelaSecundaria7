import { useToast } from '../context/ToastContext';
import type { Rol } from '../types/Rol';
import type { FormUsuario, ErroresUsuario } from '../types/usuarioFormTypes';

interface UsuarioModalProps {
  modoEdicion: boolean;
  form: FormUsuario;
  errores: ErroresUsuario;
  roles: Rol[];
  onClose: () => void;
  onGuardar: () => void;
  onChange: (campo: Exclude<keyof FormUsuario, 'estado'>, valor: string) => void;
  onEstado: (valor: 'activo' | 'inactivo') => void;
}

function UsuarioModal({ modoEdicion, form, errores, roles, onClose, onGuardar, onChange, onEstado }: UsuarioModalProps) {
  const { mostrarToast } = useToast();

  const handleCancelar = () => {
    mostrarToast(modoEdicion ? 'Cancelando edición...' : 'Cancelando carga...');
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-[9999] flex items-center justify-center p-4 cursor-not-allowed">

      <div className="bg-background border border-outline-variant w-full max-w-[32rem] rounded-xl shadow-md cursor-auto max-h-[90vh] flex flex-col">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-outline-variant bg-surface-container rounded-t-xl gap-4 shrink-0">
          <h3 className="font-headline text-headline-md font-bold text-on-surface shrink-0">
            {modoEdicion ? 'Editar usuario' : 'Nuevo usuario'}
          </h3>
          <button
            onClick={handleCancelar}
            className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high transition-colors duration-150 shrink-0"
          >
            <span className="material-symbols-outlined text-[1.5rem]">close</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 flex flex-col gap-4 overflow-y-auto scrollbar-custom">

          {/* Apellido + Nombre */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="font-label text-label-md text-on-surface-variant">Apellido</label>
              <input
                type="text"
                value={form.apellido}
                onChange={e => onChange('apellido', e.target.value)}
                placeholder="Ej: Gómez"
                style={{ color: 'var(--on-surface)', backgroundColor: 'var(--background)' }}
                className={`w-full px-3 py-2 rounded-lg border font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 ${errores.apellido ? 'border-error' : 'border-outline-variant'}`}
              />
              {errores.apellido && <p className="font-body text-xs text-error">{errores.apellido}</p>}
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="font-label text-label-md text-on-surface-variant">Nombre</label>
              <input
                type="text"
                value={form.nombre}
                onChange={e => onChange('nombre', e.target.value)}
                placeholder="Ej: Carlos"
                style={{ color: 'var(--on-surface)', backgroundColor: 'var(--background)' }}
                className={`w-full px-3 py-2 rounded-lg border font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 ${errores.nombre ? 'border-error' : 'border-outline-variant'}`}
              />
              {errores.nombre && <p className="font-body text-xs text-error">{errores.nombre}</p>}
            </div>
          </div>

          {/* Email */}
          <div className="flex flex-col gap-1.5">
            <label className="font-label text-label-md text-on-surface-variant">Email</label>
            <input
              type="text"
              value={form.email}
              onChange={e => onChange('email', e.target.value)}
              placeholder="Ej: cgomez@ees7.edu.ar"
              style={{ color: 'var(--on-surface)', backgroundColor: 'var(--background)' }}
              className={`w-full px-3 py-2 rounded-lg border font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 ${errores.email ? 'border-error' : 'border-outline-variant'}`}
            />
            {errores.email && <p className="font-body text-xs text-error">{errores.email}</p>}
          </div>

          {/* Rol — select con appearance-none + ícono custom */}
          <div className="flex flex-col gap-1.5">
            <label className="font-label text-label-md text-on-surface-variant">Rol</label>
            <div className="relative">
              <select
                value={form.rol}
                onChange={e => onChange('rol', e.target.value)}
                style={{ color: 'var(--on-surface)', backgroundColor: 'var(--background)', appearance: 'none' }}
                className={`w-full px-3 py-2 pr-9 rounded-lg border font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 ${errores.rol ? 'border-error' : 'border-outline-variant'}`}
              >
                <option value="">Seleccioná un rol</option>
                {roles.map(r => (
                  <option key={r.id} value={r.nombre}>{r.nombre}</option>
                ))}
              </select>
              <span className="material-symbols-outlined pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-[1.1rem] leading-none">
                expand_more
              </span>
            </div>
            {errores.rol && <p className="font-body text-xs text-error">{errores.rol}</p>}
          </div>

          {/* Estado — botones segmentados */}
          <div className="flex flex-col gap-1.5">
            <label className="font-label text-label-md text-on-surface-variant">Estado</label>
            <div className="flex rounded-lg border border-outline-variant overflow-hidden">
              {(['activo', 'inactivo'] as const).map(val => (
                <button
                  key={val}
                  type="button"
                  onClick={() => onEstado(val)}
                  className={`flex-1 py-2 font-label text-label-md transition-colors duration-150 cursor-pointer ${
                    form.estado === val
                      ? 'bg-secondary-container text-on-secondary-container'
                      : 'text-on-surface-variant hover:bg-surface-container-high'
                  }`}
                  style={{ backgroundColor: form.estado === val ? undefined : 'var(--background)' }}
                >
                  {val === 'activo' ? 'Activo' : 'Inactivo'}
                </button>
              ))}
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="flex justify-end px-6 py-4 border-t border-outline-variant bg-surface-container rounded-b-xl shrink-0">
          <button
            onClick={onGuardar}
            className="cursor-pointer px-4 py-2.5 rounded-xl bg-primary text-background font-label text-label-md hover:opacity-90 transition-all duration-200 shadow-sm"
          >
            {modoEdicion ? 'Guardar cambios' : 'Crear usuario'}
          </button>
        </div>

      </div>
    </div>
  );
}

export default UsuarioModal;
