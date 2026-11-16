import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { useBusqueda } from '../hooks/useBusqueda';
import { useTema } from '../hooks/useTema';
import { useTamanioTexto } from '../hooks/useTamanioTexto';
import { guardarToken, borrarToken, obtenerToken, EVENTO_SESION_EXPIRADA } from '../services/api';
import { iniciarSesion, obtenerIdentidad } from '../services/auth';
import type { Credenciales, UsuarioAutenticado } from '../types/Auth';
import type { RolSistema } from '../constants/roles';

export function AuthProvider({ children }: { children: ReactNode }) {
  const { mostrarToast } = useToast();
  const { reiniciarBusquedas } = useBusqueda();
  const navigate = useNavigate();
  const { aplicarTema } = useTema();
  const { aplicarTamanio } = useTamanioTexto();
  const [usuarioActual, setUsuarioActual] = useState<UsuarioAutenticado | null>(null);
  // Mientras haya un token guardado de una sesión anterior y todavía no se confirmó que sea
  // válido, no se sabe si hay que mostrar el login o la app: bloquea el render de las rutas
  // para no mandar a /login por un instante y después "saltar" a la pantalla que corresponda.
  const [cargando, setCargando] = useState(() => obtenerToken() !== null);

  const personalIdActual = usuarioActual?.personalId ?? null;
  const estaAutenticado = usuarioActual !== null;

  const tieneRol = (...roles: RolSistema[]) =>
    usuarioActual !== null && roles.some(rol => usuarioActual.roles.includes(rol));

  const tienePermiso = (codigo: string) =>
    usuarioActual !== null && usuarioActual.permisos.includes(codigo);

  // El tema y la letra son del usuario: se aplican al entrar y se vuelve a claro/normal al salir.
  const aplicarPreferencias = useCallback((usuario: UsuarioAutenticado | null) => {
    const { temaOscuro = false, tamanioTexto = 'normal' } = usuario?.preferencias ?? {};
    aplicarTema(temaOscuro);
    aplicarTamanio(tamanioTexto === 'extra_grande' ? 'extra-grande' : tamanioTexto);
  }, [aplicarTema, aplicarTamanio]);

  const login = async (credenciales: Credenciales) => {
    const { token, usuario } = await iniciarSesion(credenciales);
    guardarToken(token);
    aplicarPreferencias(usuario);
    setUsuarioActual(usuario);
  };

  const actualizarUsuarioActual = useCallback((cambios: Partial<UsuarioAutenticado>) => {
    setUsuarioActual(prev => (prev ? { ...prev, ...cambios } : prev));
  }, []);

  const logout = () => {
    borrarToken();
    // Nada de la sesión anterior (ciclo elegido, búsquedas) tiene que quedar para el próximo usuario.
    sessionStorage.clear();
    reiniciarBusquedas();
    aplicarPreferencias(null);
    setUsuarioActual(null);
    // Sin `state`: así el login no "vuelve" a la pantalla de la que se salió.
    navigate('/login', { replace: true, state: null });
  };

  // `apiFetch` ya borró el token y avisó con este evento (ver services/api.ts) ante
  // cualquier 401 con token, sin importar qué pantalla lo haya disparado. Acá solo se
  // limpia el estado en memoria y se avisa: no se navega, porque en cuanto
  // `estaAutenticado` pasa a `false`, `PrivateRoute` redirige solo a /login.
  useEffect(() => {
    const alExpirar = () => {
      aplicarPreferencias(null);
      setUsuarioActual(null);
      mostrarToast('Tu sesión expiró, iniciá sesión de nuevo');
    };
    window.addEventListener(EVENTO_SESION_EXPIRADA, alExpirar);
    return () => window.removeEventListener(EVENTO_SESION_EXPIRADA, alExpirar);
  }, [mostrarToast, aplicarPreferencias]);

  // Al recargar la página, `usuarioActual` se pierde (solo vive en memoria) pero el token
  // sigue en localStorage: se reconstruye la identidad pidiéndole al backend los datos y
  // permisos vigentes de ese token, en vez de forzar un login de nuevo en cada F5. Si el
  // token ya no es válido, el propio apiFetch dispara EVENTO_SESION_EXPIRADA -> el efecto de arriba.
  useEffect(() => {
    if (!obtenerToken()) return;
    obtenerIdentidad()
      .then(usuario => {
        aplicarPreferencias(usuario);
        setUsuarioActual(usuario);
      })
      .catch(() => {})
      .finally(() => setCargando(false));
    // Solo al montar: rehidrata la sesión una vez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // El spinner mientras `cargando` lo muestra `PrivateRoute`/`RutaPublica`, no acá: así
  // el árbol de rutas sigue montado y cada una decide qué mostrar según su propio caso.
  return (
    <AuthContext.Provider
      value={{
        usuarioActual,
        personalIdActual,
        cargando,
        estaAutenticado,
        tieneRol,
        tienePermiso,
        login,
        logout,
        actualizarUsuarioActual,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
