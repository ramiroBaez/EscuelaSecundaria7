import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation } from 'react-router-dom';
import TarjetaAcceso from '../components/layout/TarjetaAcceso';
import { useAuth } from '../hooks/useAuth';
import { apiFetch, ApiError } from '../services/api';
import { restablecerContraseniaSchema, type RestablecerContraseniaFormData } from '../types/schemas/recuperacionSchema';

const CAMPOS = [
  { nombre: 'contrasenia', etiqueta: 'Contraseña nueva' },
  { nombre: 'confirmacion', etiqueta: 'Repetí la contraseña' },
] as const;

/** Se llega desde el enlace del correo: el token viene en el fragmento (`#token=…`). */
function RestablecerContrasenia() {
  const { hash } = useLocation();
  const token = new URLSearchParams(hash.slice(1)).get('token');
  const { logout } = useAuth();
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [errorServidor, setErrorServidor] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(restablecerContraseniaSchema),
    defaultValues: { contrasenia: '', confirmacion: '' },
  });

  const onSubmit = async ({ contrasenia }: RestablecerContraseniaFormData) => {
    setErrorServidor(null);
    try {
      const respuesta = await apiFetch<{ mensaje: string }>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, newPassword: contrasenia }),
      });
      setMensaje(respuesta.mensaje);
    } catch (e) {
      setErrorServidor(e instanceof ApiError ? e.message : 'No se pudo cambiar la contraseña. Intentá de nuevo.');
    }
  };

  if (mensaje) {
    return (
      <TarjetaAcceso titulo="Listo">
        <p role="status" className="font-body text-body-sm text-on-surface">{mensaje}</p>
        {/* `logout` descarta una sesión abierta (ya no vale) y lleva al login. */}
        <button
          type="button"
          onClick={logout}
          className="w-full bg-primary text-background font-label text-sm py-3 rounded-lg cursor-pointer font-semibold hover:opacity-90"
        >
          Ir a iniciar sesión
        </button>
      </TarjetaAcceso>
    );
  }

  return (
    <TarjetaAcceso titulo="Elegí una contraseña nueva">
      {!token ? (
        <p role="alert" className="font-body text-body-sm text-error">El enlace está incompleto.</p>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
          {CAMPOS.map(({ nombre, etiqueta }) => (
            <div key={nombre} className="flex flex-col gap-1.5">
              <label htmlFor={nombre} className="font-label text-label-md text-on-surface">{etiqueta}</label>
              <input
                id={nombre}
                type="password"
                autoComplete="new-password"
                {...register(nombre)}
                aria-invalid={!!errors[nombre]}
                className={`w-full px-3 py-2.5 bg-surface-container-high border rounded-lg text-on-surface text-sm focus:outline-none focus:ring-2 focus:ring-primary ${errors[nombre] ? 'border-error' : 'border-outline-variant'}`}
              />
              {errors[nombre] && <p className="font-body text-xs text-error">{errors[nombre].message}</p>}
            </div>
          ))}
          {errorServidor && <p role="alert" className="font-body text-body-sm text-error">{errorServidor}</p>}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-primary text-background font-label text-sm py-3 rounded-lg cursor-pointer font-semibold hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSubmitting ? 'Guardando…' : 'Cambiar contraseña'}
          </button>
        </form>
      )}
      <Link to="/olvide-contrasenia" className="font-label text-label-md text-primary hover:underline">Pedir un enlace nuevo</Link>
    </TarjetaAcceso>
  );
}

export default RestablecerContrasenia;
