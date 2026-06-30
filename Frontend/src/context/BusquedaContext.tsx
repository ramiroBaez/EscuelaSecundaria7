// ─────────────────────────────────────────────────────────────────────────────
// ¿Por qué useContext para la búsqueda de estudiantes?
//
// Sin context, `busqueda` vive en GestionEstudiantes como estado local.
// Esto tiene dos limitaciones:
//
//   1. Si otro componente (p.ej. el Topbar) quisiera mostrar u operar sobre
//      la búsqueda, no podría sin hacer prop drilling hasta la raíz.
//
//   2. Al navegar a DetalleEstudiante y volver, el estado local se destruye
//      y la búsqueda se resetea a ''. Con context, el valor persiste mientras
//      el Provider esté montado (toda la sesión).
//
// Estructura (ver TemaContext para la explicación completa de useContext):
//
//   <BusquedaProvider>          ← "canal": pone { busqueda, setBusqueda, ... }
//     <App>
//       <GestionEstudiantes />  ← useBusqueda() lee y escribe busqueda
//       <RolesYUsuarios />      ← useBusqueda() lee y escribe busquedaUsuarios
//     </App>
//   </BusquedaProvider>
// ─────────────────────────────────────────────────────────────────────────────

import { createContext, useContext, useState, type ReactNode } from 'react';

interface BusquedaContextType {
  busqueda: string;
  setBusqueda: (valor: string) => void;
  busquedaUsuarios: string;
  setBusquedaUsuarios: (valor: string) => void;
  filtroEstado: string;
  setFiltroEstado: (valor: string) => void;
}

// 1. Canal de comunicación para las búsquedas del sistema
const BusquedaContext = createContext<BusquedaContextType | null>(null);

// ── Provider ──────────────────────────────────────────────────────────────────
export function BusquedaProvider({ children }: { children: ReactNode }) {
  const [busqueda,          setBusqueda]          = useState<string>('');
  const [busquedaUsuarios,  setBusquedaUsuarios]  = useState<string>('');
  const [filtroEstado,      setFiltroEstado]      = useState<string>('');

  // 2. Expone todos los textos de búsqueda y sus setters a todos los descendientes
  return (
    <BusquedaContext.Provider value={{ busqueda, setBusqueda, busquedaUsuarios, setBusquedaUsuarios, filtroEstado, setFiltroEstado }}>
      {children}
    </BusquedaContext.Provider>
  );
}

// ── Hook personalizado ────────────────────────────────────────────────────────
export function useBusqueda(): BusquedaContextType {
  // 3. Cualquier componente dentro del Provider puede leer/escribir las búsquedas
  const ctx = useContext(BusquedaContext);
  if (!ctx) throw new Error('useBusqueda debe usarse dentro de <BusquedaProvider>');
  return ctx;
}
