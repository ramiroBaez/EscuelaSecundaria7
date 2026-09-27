import { Navigate, Outlet, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '../../hooks/useAuth';
import type { RolSistema } from '../../constants/roles';

function Spinner() {
  return (
    <div className="flex justify-center items-center h-screen">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-outline-variant border-t-primary" />
    </div>
  );
}

export interface PrivateRouteProps {
  /** Si se omite, la ruta solo exige estar autenticado (sin restricción de rol). */
  roles?: RolSistema[];
}

/**
 * Layout Route que protege todo lo que cuelga de ella (`<Outlet/>`):
 * - Mientras `cargando` (rehidratando la sesión desde el token) muestra un spinner.
 * - Sin sesión, manda a `/login` guardando la ruta de origen en el state, para
 *   volver ahí después de loguearse.
 * - Con sesión pero sin el rol requerido, manda a `/sin-permiso` (403).
 */
function PrivateRoute({ roles }: PrivateRouteProps) {
  const { cargando, estaAutenticado, tieneRol } = useAuth();
  const location = useLocation();

  if (cargando) {
    return <Spinner />;
  }

  if (!estaAutenticado) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (roles && !tieneRol(...roles)) {
    return <Navigate to="/sin-permiso" replace />;
  }

  return <Outlet />;
}

export default PrivateRoute;

/** Ruta pública (Login): si ya hay sesión, redirige al inicio en vez de mostrarla. */
export function RutaPublica({ children }: { children: ReactNode }) {
  const { cargando, estaAutenticado } = useAuth();

  if (cargando) {
    return <Spinner />;
  }

  if (estaAutenticado) {
    return <Navigate to="/" replace />;
  }

  return children;
}
