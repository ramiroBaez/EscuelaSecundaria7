// ─────────────────────────────────────────────────────────────────────────────
// El ciclo lectivo "activo" que elige cada usuario (p.ej. desde Gestión de
// Ciclos Lectivos) se guarda en sessionStorage, no en los datos del ciclo:
//
//   - Vive mientras dure la sesión del navegador (se pierde al cerrar la
//     pestaña), a diferencia de localStorage.
//   - Es independiente por sesión/usuario: dos personas usando el sistema
//     al mismo tiempo pueden estar paradas en ciclos lectivos distintos sin
//     pisarse.
//   - Nunca se escribe de vuelta en el campo `actual` de CicloLectivo: ese
//     campo es el ciclo en curso para toda la institución, no la elección de
//     una sesión.
//
// Mientras la sesión no eligió nada todavía (sessionStorage vacío, p.ej. al
// reiniciar el navegador), se usa como valor por defecto el ciclo lectivo
// actual (ver `cicloLectivoActual`) sin necesidad de que nadie lo marque a mano. Al iniciar sesión (login) se vuelve a parar explícitamente
// en el ciclo actual, pisando cualquier elección de una sesión anterior.
// ─────────────────────────────────────────────────────────────────────────────

import { useState, type ReactNode } from 'react';
import { useApiFetch } from '../hooks/useApiFetch';
import { useAuth } from '../hooks/useAuth';
import { CicloLectivoContext } from '../hooks/useCicloLectivo';
import { cicloLectivoActual, type CicloLectivo } from '../types/CicloLectivo';

const CLAVE_SESSION = 'cicloLectivoActivoId';

export function CicloLectivoProvider({ children }: { children: ReactNode }) {
  // Sin sesión todavía no hay token: recién se pide cuando hay usuario logueado
  // (si no, el pedido siempre daría 401 y nunca se reintentaría solo).
  const { usuarioActual } = useAuth();
  const { data: ciclosData, recargar: recargarCiclosLectivos } = useApiFetch<CicloLectivo[]>(usuarioActual ? '/ciclos-lectivos' : null);
  const ciclos = ciclosData ?? [];

  const [cicloLectivoActivoIdSesion, setCicloLectivoActivoIdSesion] = useState<number | null>(() => {
    const guardado = sessionStorage.getItem(CLAVE_SESSION);
    return guardado ? Number(guardado) : null;
  });

  const cicloLectivoActivoId = cicloLectivoActivoIdSesion ?? cicloLectivoActual(ciclos)?.id ?? null;

  const seleccionarCicloLectivoActivo = (id: number) => {
    setCicloLectivoActivoIdSesion(id);
    sessionStorage.setItem(CLAVE_SESSION, String(id));
  };

  // Se invoca al iniciar sesión (login): descarta la elección de una sesión previa. Al volver a
  // `null`, el ciclo activo pasa a ser el actual de los datos, aunque todavía no hayan llegado
  // (en el login no hay usuario, así que la lista de ciclos recién se pide después).
  const reiniciarCicloLectivoActivo = () => {
    sessionStorage.removeItem(CLAVE_SESSION);
    setCicloLectivoActivoIdSesion(null);
  };

  return (
    <CicloLectivoContext.Provider
      value={{ cicloLectivoActivoId, seleccionarCicloLectivoActivo, reiniciarCicloLectivoActivo, recargarCiclosLectivos }}
    >
      {children}
    </CicloLectivoContext.Provider>
  );
}
