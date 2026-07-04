// ─────────────────────────────────────────────────────────────────────────────
// El ciclo lectivo "activo" que elige cada usuario (p.ej. desde Gestión de
// Ciclos Lectivos) se guarda en sessionStorage, no en los datos del ciclo:
//
//   - Vive mientras dure la sesión del navegador (se pierde al cerrar la
//     pestaña), a diferencia de localStorage.
//   - Es independiente por sesión/usuario: dos personas usando el sistema
//     al mismo tiempo pueden estar paradas en ciclos lectivos distintos sin
//     pisarse.
//   - Nunca se escribe de vuelta en el campo `activo` de CicloLectivo (ese
//     campo queda como el valor semilla del mock; no se persiste el cambio).
//
// Si no hay nada guardado en la sesión todavía, cada pantalla que consuma
// este contexto cae de vuelta al ciclo lectivo marcado `activo` en sus datos.
// ─────────────────────────────────────────────────────────────────────────────

import { useState, type ReactNode } from 'react';
import { CicloLectivoContext } from '../hooks/useCicloLectivo';

const CLAVE_SESSION = 'cicloLectivoActivoId';

export function CicloLectivoProvider({ children }: { children: ReactNode }) {
  const [cicloLectivoActivoId, setCicloLectivoActivoId] = useState<number | null>(() => {
    const guardado = sessionStorage.getItem(CLAVE_SESSION);
    return guardado ? Number(guardado) : null;
  });

  const seleccionarCicloLectivoActivo = (id: number) => {
    setCicloLectivoActivoId(id);
    sessionStorage.setItem(CLAVE_SESSION, String(id));
  };

  return (
    <CicloLectivoContext.Provider value={{ cicloLectivoActivoId, seleccionarCicloLectivoActivo }}>
      {children}
    </CicloLectivoContext.Provider>
  );
}
