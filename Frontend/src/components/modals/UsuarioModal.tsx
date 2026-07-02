import { useState, useRef, useEffect } from 'react';
import { useToast } from '../../hooks/useToast';
import { TOAST } from '../../constants/toastMessages';
import type { Rol } from '../../types/Rol';
import type { FormUsuario, ErroresUsuario } from '../../types/usuarioFormTypes';

interface UsuarioModalProps {
  modoEdicion: boolean;
  form: FormUsuario;
  errores: ErroresUsuario;
  roles: Rol[];
  onClose: () => void;
  onGuardar: () => void;
  onChange: (campo: keyof FormUsuario, valor: string) => void;
}

function UsuarioModal({ modoEdicion, form, errores, roles, onClose, onGuardar, onChange }: UsuarioModalProps) {
  const { mostrarToast } = useToast();
  const [rolOpen, setRolOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const listRef     = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!rolOpen) return;

    const scrollTimer = setTimeout(() => {
      listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 300);

    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setRolOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      clearTimeout(scrollTimer);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [rolOpen]);

  const handleCancelar = () => {
    mostrarToast(modoEdicion ? TOAST.CANCELANDO_EDICION : TOAST.CANCELANDO_CARGA);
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

          {/* DNI + Teléfono */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="font-label text-label-md text-on-surface-variant">DNI</label>
              <input
                type="text"
                inputMode="numeric"
                value={form.dni}
                onChange={e => onChange('dni', e.target.value)}
                placeholder="Ej: 30123456"
                style={{ color: 'var(--on-surface)', backgroundColor: 'var(--background)' }}
                className={`w-full px-3 py-2 rounded-lg border font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 ${errores.dni ? 'border-error' : 'border-outline-variant'}`}
              />
              {errores.dni && <p className="font-body text-xs text-error">{errores.dni}</p>}
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="font-label text-label-md text-on-surface-variant">Teléfono</label>
              <input
                type="text"
                inputMode="numeric"
                value={form.telefono}
                onChange={e => onChange('telefono', e.target.value)}
                placeholder="Ej: 2213456701"
                style={{ color: 'var(--on-surface)', backgroundColor: 'var(--background)' }}
                className={`w-full px-3 py-2 rounded-lg border font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 ${errores.telefono ? 'border-error' : 'border-outline-variant'}`}
              />
              {errores.telefono && <p className="font-body text-xs text-error">{errores.telefono}</p>}
            </div>
          </div>

          {/* CUIL */}
          <div className="flex flex-col gap-1.5">
            <label className="font-label text-label-md text-on-surface-variant">CUIL</label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={13}
              value={form.cuil}
              onChange={e => onChange('cuil', e.target.value)}
              placeholder="Ej: 27-12345678-9"
              style={{ color: 'var(--on-surface)', backgroundColor: 'var(--background)' }}
              className={`w-full px-3 py-2 rounded-lg border font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 ${errores.cuil ? 'border-error' : 'border-outline-variant'}`}
            />
            {errores.cuil && <p className="font-body text-xs text-error">{errores.cuil}</p>}
          </div>

          {/* Rol — dropdown con animaciones del sidebar (en flujo normal, no absolute) */}
          <div className="flex flex-col gap-1.5">
            <label className="font-label text-label-md text-on-surface-variant">Rol</label>
            <div ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setRolOpen(prev => !prev)}
                style={{ backgroundColor: 'var(--background)' }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border font-body text-body-sm text-left focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 ${errores.rol ? 'border-error' : 'border-outline-variant'}`}
              >
                <span style={{ color: form.rol ? 'var(--on-surface)' : 'var(--on-surface-variant)' }}>
                  {form.rol || 'Seleccioná un rol'}
                </span>
                <span className={`material-symbols-outlined text-on-surface-variant text-[1.1rem] leading-none transition-transform duration-200 ${rolOpen ? 'rotate-180' : ''}`}>
                  expand_more
                </span>
              </button>

              {/* Lista en flujo normal (igual que el acordeón del sidebar) */}
              <div
                ref={listRef}
                className={`w-full mt-1 bg-background border border-outline-variant rounded-lg shadow-md grid transition-all duration-300 ease-in-out ${rolOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
              >
                <ul className="overflow-hidden">
                  <li>
                    <button
                      type="button"
                      onClick={() => { onChange('rol', ''); setRolOpen(false); }}
                      className={`w-full text-left px-3 py-2 font-body text-body-sm transition-colors duration-150 hover:bg-surface-container-high ${!form.rol ? 'bg-secondary-container/50 text-primary font-semibold' : 'text-on-surface-variant'}`}
                    >
                      Seleccioná un rol
                    </button>
                  </li>
                  {roles.map(r => (
                    <li key={r.id}>
                      <button
                        type="button"
                        onClick={() => { onChange('rol', r.nombre); setRolOpen(false); }}
                        className={`w-full text-left px-3 py-2 font-body text-body-sm transition-colors duration-150 ${form.rol === r.nombre ? 'bg-secondary-container text-on-secondary-container font-semibold' : 'text-on-surface hover:bg-surface-container-high'}`}
                      >
                        {r.nombre}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            {errores.rol && <p className="font-body text-xs text-error">{errores.rol}</p>}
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
