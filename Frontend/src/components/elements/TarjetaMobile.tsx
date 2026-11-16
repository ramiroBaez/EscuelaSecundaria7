import type { ReactNode } from 'react';

interface TarjetaMobileProps {
  /** Contenido principal: se achica (`min-w-0`) y los textos largos cortan en vez de empujar las acciones. */
  info: ReactNode;
  /** Botones de la tarjeta: van siempre en su propia fila, alineados a la derecha. */
  acciones?: ReactNode;
  /** Secciones extra debajo (bloques horarios, estado, etc.). */
  children?: ReactNode;
  /** Clases extra para estados especiales (p. ej. atenuado por período no vigente). */
  className?: string;
}

/**
 * Tarjeta de las listas en mobile/tablet (`lg:hidden`). Un único patrón para todas las
 * pantallas: info arriba, acciones en su propia fila abajo, mismo padding, gap y hover.
 * Así las acciones no saltan de línea según el largo del texto.
 */
function TarjetaMobile({ info, acciones, children, className = '' }: TarjetaMobileProps) {
  return (
    <div className={`bg-background rounded-xl border border-outline-variant shadow-sm hover:shadow-md transition-all duration-200 p-4 flex flex-col gap-3 ${className}`.trim()}>
      <div className="min-w-0 break-words">{info}</div>
      {acciones && <div className="flex flex-wrap items-center justify-end gap-xs">{acciones}</div>}
      {children}
    </div>
  );
}

export default TarjetaMobile;
