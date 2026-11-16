import { useCerrarConEscape } from '../../hooks/useCerrarConEscape';
import { useAccionUnica } from '../../hooks/useAccionUnica';
import { useState } from 'react';
import type { FormUsuario, ErroresUsuario } from '../../types/formTypes/usuarioFormTypes';

interface UsuarioModalProps {
  form: FormUsuario;
  errores: ErroresUsuario;
  onClose: () => void;
  onGuardar: () => void;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

// El backend no tiene un endpoint para reasignar roles a un usuario ya creado
// (solo se fijan una vez, al crear, vía POST /auth/register): por eso este modal,
// pese al nombre histórico "editar usuario", solo permite restablecer la contraseña.
function UsuarioModal({ form, errores, onClose, onGuardar, onChange }: UsuarioModalProps) {
  const { enCurso: guardando, ejecutar: ejecutarGuardar } = useAccionUnica(onGuardar);
  const [mostrarPassword, setMostrarPassword] = useState(false);

  const handleCancelar = () => {
    onClose();
  };

  useCerrarConEscape(handleCancelar);

  return (
    <div className="fixed inset-0 bg-black/50 z-[9999] flex items-center justify-center p-4 cursor-not-allowed">

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-UsuarioModal"
        className="bg-background border border-outline-variant w-full max-w-md max-h-[90vh] rounded-xl shadow-md cursor-auto flex flex-col">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-outline-variant bg-surface-container rounded-t-xl gap-4 shrink-0">
          <h3 id="titulo-UsuarioModal" className="font-headline text-headline-md font-bold text-on-surface">
            Restablecer contraseña
          </h3>
          <button
            onClick={handleCancelar}
            className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high transition-colors duration-150 shrink-0"
            aria-label="Cerrar"
          >
            <span className="material-symbols-outlined text-[1.5rem]">close</span>
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto scrollbar-custom p-6 flex flex-col gap-4">

          <div className="font-bold">
            {form.apellido}, {form.nombre}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="contrasenia" className="font-label text-label-md text-on-surface">
              Nueva contraseña
            </label>
            <div className="relative">
              <input
                id="contrasenia"
                name="contrasenia"
                type={mostrarPassword ? 'text' : 'password'}
                value={form.contrasenia}
                onChange={onChange}
                autoComplete="new-password"
                placeholder="Mínimo 8 caracteres"
                style={{ backgroundColor: 'var(--background)' }}
                className={`w-full pr-10 px-3 py-2 rounded-lg border font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 ${
                  errores.contrasenia ? 'border-error' : 'border-outline-variant'
                }`}
              />
              <button
                type="button"
                onClick={() => setMostrarPassword(prev => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
                aria-label={mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              >
                <span className="material-symbols-outlined text-[1.25rem]">
                  {mostrarPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
            {errores.contrasenia && (
              <p className="font-body text-xs text-error">{errores.contrasenia}</p>
            )}
          </div>

        </div>

        {/* Footer */}
        <div className="flex justify-end px-6 py-4 border-t border-outline-variant bg-surface-container rounded-b-xl shrink-0">
          <button
            onClick={ejecutarGuardar}
            disabled={guardando}
            aria-busy={guardando}
            className="cursor-pointer px-4 py-2.5 rounded-xl bg-primary text-background font-label text-label-md hover:opacity-90 transition-all duration-200 shadow-sm"
          >
            Guardar cambios
          </button>
        </div>

      </div>
    </div>
  );
}

export default UsuarioModal;
