import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { apiFetch, guardarToken, borrarToken, obtenerToken, setOnUnauthorized } from '../services/api';
import type { UsuarioAutenticado } from '../types/Auth';

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const { mostrarToast } = useToast();
  const [usuarioActual, setUsuarioActual] = useState<UsuarioAutenticado | null>(null);
  // Mientras haya un token guardado de una sesión anterior y todavía no se confirmó que sea
  // válido, no se sabe si hay que mostrar el login o la app: bloquea el render de las rutas
  // para no mandar a /login por un instante y después "saltar" a la pantalla que corresponda.
  const [verificandoSesion, setVerificandoSesion] = useState(() => obtenerToken() !== null);

  const personalIdActual = usuarioActual?.personalId ?? null;

  const tienePermiso = (codigo: string) => usuarioActual?.permisos.includes(codigo) ?? false;

  const login = (usuario: UsuarioAutenticado, token: string) => {
    guardarToken(token);
    setUsuarioActual(usuario);
  };

  const logout = () => {
    borrarToken();
    setUsuarioActual(null);
  };

  // Cualquier 401 (sin importar qué pantalla lo haya disparado) significa que
  // la sesión ya no es válida: se cierra y se manda a Login desde acá, en un
  // solo lugar, en vez de que cada página reaccione por su cuenta.
  useEffect(() => {
    setOnUnauthorized(() => {
      logout();
      mostrarToast('Tu sesión expiró, iniciá sesión de nuevo');
      navigate('/login', { replace: true });
    });
    return () => setOnUnauthorized(null);
  }, [navigate]);

  // Al recargar la página, `usuarioActual` se pierde (solo vive en memoria) pero el token
  // sigue en localStorage: se reconstruye la identidad pidiéndole al backend los datos y
  // permisos vigentes de ese token, en vez de forzar un login de nuevo en cada F5. Si el
  // token ya no es válido, el propio apiFetch dispara el 401 -> onUnauthorized de arriba.
  useEffect(() => {
    if (!obtenerToken()) return;
    apiFetch<UsuarioAutenticado>('/auth/yo')
      .then(usuario => setUsuarioActual(usuario))
      .catch(() => {})
      .finally(() => setVerificandoSesion(false));
  }, []);

  if (verificandoSesion) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-outline-variant border-t-primary" />
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ usuarioActual, personalIdActual, tienePermiso, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
