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
//   <BusquedaProvider>          ← "canal": pone { busqueda, setBusqueda }
//     <App>
//       <GestionEstudiantes />  ← useBusqueda() lee y escribe la búsqueda
//     </App>
//   </BusquedaProvider>
// ─────────────────────────────────────────────────────────────────────────────

import { createContext, useContext, useState, type ReactNode } from 'react';

interface BusquedaContextType {
  busqueda: string;
  setBusqueda: (valor: string) => void;
}

// 1. Canal de comunicación para la búsqueda de estudiantes
const BusquedaContext = createContext<BusquedaContextType | null>(null);

// ── Provider ──────────────────────────────────────────────────────────────────
export function BusquedaProvider({ children }: { children: ReactNode }) {
  const [busqueda, setBusqueda] = useState<string>('');

  // 2. Expone el texto de búsqueda y su setter a todos los descendientes
  return (
    <BusquedaContext.Provider value={{ busqueda, setBusqueda }}>
      {children}
    </BusquedaContext.Provider>
  );
}

// ── Hook personalizado ────────────────────────────────────────────────────────
export function useBusqueda(): BusquedaContextType {
  // 3. Cualquier componente dentro del Provider puede leer/escribir la búsqueda
  const ctx = useContext(BusquedaContext);
  if (!ctx) throw new Error('useBusqueda debe usarse dentro de <BusquedaProvider>');
  return ctx;
}
