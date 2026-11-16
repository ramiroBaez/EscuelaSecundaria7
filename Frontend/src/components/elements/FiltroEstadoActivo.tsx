export type ValorEstadoActivo = 'activo' | 'inactivo' | '';

interface FiltroEstadoActivoProps {
  valor: ValorEstadoActivo;
  onChange: (valor: ValorEstadoActivo) => void;
  etiquetas?: { activo: string; inactivo: string; todos: string };
}

const OPCIONES_POR_DEFECTO = [
  { valor: 'activo' as const,   clave: 'activo' as const,   label: 'Activos' },
  { valor: 'inactivo' as const, clave: 'inactivo' as const, label: 'Inactivos' },
  { valor: '' as const,         clave: 'todos' as const,    label: 'Todos' },
];

/** Selector segmentado para filtrar listados entre registros activos, inactivos o todos. */
function FiltroEstadoActivo({ valor, onChange, etiquetas }: FiltroEstadoActivoProps) {
  return (
    <div className="flex items-center flex-wrap gap-1 p-1 rounded-xl bg-surface-container border border-outline-variant">
      {OPCIONES_POR_DEFECTO.map(opcion => (
        <button
          key={opcion.valor}
          type="button"
          onClick={() => onChange(opcion.valor)}
          className={`cursor-pointer shrink-0 px-3 py-1.5 rounded-lg font-label text-label-md transition-colors duration-150 whitespace-nowrap ${
            valor === opcion.valor
              ? 'bg-secondary-container/80 text-on-secondary-container'
              : 'text-on-surface-variant hover:bg-surface-container-high'
          }`}
        >
          {etiquetas ? etiquetas[opcion.clave] : opcion.label}
        </button>
      ))}
    </div>
  );
}

export default FiltroEstadoActivo;
