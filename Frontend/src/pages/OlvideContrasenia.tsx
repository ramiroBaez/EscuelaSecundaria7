import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import TarjetaAcceso from '../components/layout/TarjetaAcceso';
import { apiFetch, ApiError } from '../services/api';
import { olvideContraseniaSchema, type OlvideContraseniaFormData } from '../types/schemas/recuperacionSchema';

function OlvideContrasenia() {
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [errorServidor, setErrorServidor] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(olvideContraseniaSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (datos: OlvideContraseniaFormData) => {
    setErrorServidor(null);
    try {
      const respuesta = await apiFetch<{ mensaje: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify(datos),
      });
      setMensaje(respuesta.mensaje);
    } catch (e) {
      setErrorServidor(e instanceof ApiError ? e.message : 'No se pudo enviar el pedido. Intentá de nuevo.');
    }
  };

  return (
    <TarjetaAcceso titulo="Recuperar contraseña">
      {mensaje ? (
        <p role="status" className="font-body text-body-sm text-on-surface">{mensaje}</p>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
          <p className="font-body text-body-sm text-on-surface-variant">
            Ingresá tu correo institucional y te mandamos un enlace para elegir una contraseña nueva.
          </p>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="email" className="font-label text-label-md text-on-surface">Correo institucional</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              {...register('email')}
              aria-invalid={!!errors.email}
              className={`w-full px-3 py-2.5 bg-surface-container-high border rounded-lg text-on-surface text-sm focus:outline-none focus:ring-2 focus:ring-primary ${errors.email ? 'border-error' : 'border-outline-variant'}`}
            />
            {errors.email && <p className="font-body text-xs text-error">{errors.email.message}</p>}
          </div>
          {errorServidor && <p role="alert" className="font-body text-body-sm text-error">{errorServidor}</p>}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-primary text-background font-label text-sm py-3 rounded-lg cursor-pointer font-semibold hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSubmitting ? 'Enviando…' : 'Enviar enlace'}
          </button>
        </form>
      )}
      <Link to="/login" className="font-label text-label-md text-primary hover:underline">Volver a iniciar sesión</Link>
    </TarjetaAcceso>
  );
}

export default OlvideContrasenia;
