import { useState } from 'react';
import { useCerrarConEscape } from '../../hooks/useCerrarConEscape';
import { useAccionUnica } from '../../hooks/useAccionUnica';
import Desplegable, { DesplegableMultiple } from '../elements/Desplegable';
import type { Rol } from '../../types/Rol';
import type { FormUsuario, ErroresUsuario } from '../../types/formTypes/usuarioFormTypes';

interface UsuarioModalProps {
  modoEdicion: boolean;
  form: FormUsuario;
  errores: ErroresUsuario;
  rolesOpciones: Rol[];
  /** Presente al crear una cuenta desde Roles y Usuarios para elegir un personal sin cuenta. */
  personalOpciones?: { id: number; label: string }[];
  onClose: () => void;
  onGuardar: () => void;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onPersonalChange?: (personalId: string) => void;
  onRolesChange: (rolIds: number[]) => void;
}

function UsuarioModal({
  modoEdicion,
  form,
  errores,
  rolesOpciones,
  personalOpciones,
  onClose,
  onGuardar,
  onChange,
  onPersonalChange,
  onRolesChange,
}: UsuarioModalProps) {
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
        className="bg-background border border-outline-variant w-full max-w-[28rem] max-h-[90vh] rounded-xl shadow-md cursor-auto flex flex-col">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-outline-variant bg-surface-container rounded-t-xl gap-4 shrink-0">
          <h3 id="titulo-UsuarioModal" className="font-headline text-headline-md font-bold text-on-surface">
            {modoEdicion ? 'Editar usuario' : 'Crear cuenta de usuario'}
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

          {!modoEdicion && personalOpciones && onPersonalChange ? (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="usuario-personal" className="font-label text-label-md text-on-surface">
                Personal
              </label>
              <Desplegable
                id="usuario-personal"
                buscador
                placeholder="Seleccioná una persona sin cuenta"
                sinOpcionesTexto="No hay personal disponible sin cuenta"
                opciones={personalOpciones.map(p => ({ valor: String(p.id), etiqueta: p.label }))}
                valor={form.personalId}
                onChange={onPersonalChange}
                error={Boolean(errores.personalId)}
              />
              {errores.personalId && (
                <p className="font-body text-xs text-error">{errores.personalId}</p>
              )}
            </div>
          ) : (
            <div className="font-bold text-on-surface">
              {form.apellido}, {form.nombre}
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="usuario-roles" className="font-label text-label-md text-on-surface">
              Roles
            </label>
            <DesplegableMultiple
              id="usuario-roles"
              placeholder="Seleccioná al menos un rol"
              opciones={rolesOpciones.map(r => ({ valor: String(r.id), etiqueta: r.nombre }))}
              valores={form.rolIds.map(String)}
              onChange={vals => onRolesChange(vals.map(Number))}
              error={Boolean(errores.rolIds)}
            />
            {errores.rolIds && (
              <p className="font-body text-xs text-error">{errores.rolIds}</p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="contrasenia" className="font-label text-label-md text-on-surface">
              {modoEdicion ? 'Nueva contraseña (opcional)' : 'Contraseña'}
            </label>
            <div className="relative">
              <input
                id="contrasenia"
                name="contrasenia"
                type={mostrarPassword ? 'text' : 'password'}
                value={form.contrasenia}
                onChange={onChange}
                autoComplete="new-password"
                placeholder={modoEdicion ? 'Dejá vacío para no cambiarla' : 'Mínimo 8 caracteres'}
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
            {modoEdicion ? 'Guardar cambios' : 'Crear cuenta'}
          </button>
        </div>

      </div>
    </div>
  );
}

export default UsuarioModal;
