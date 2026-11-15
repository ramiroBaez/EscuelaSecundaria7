interface BuscadorProps {
  value: string;
  onChange: (valor: string) => void;
  placeholder?: string;
  /** Color de fondo del campo, según la superficie donde se apoye. */
  fondo?: 'surface-container' | 'background';
  /** Texto para lectores de pantalla (por defecto, el placeholder). */
  etiqueta?: string;
  className?: string;
}

/** Campo de búsqueda con ícono: reemplaza a los buscadores con estilos en línea. */
export function Buscador({
  value,
  onChange,
  placeholder = 'Buscar por nombre o apellido...',
  fondo = 'surface-container',
  etiqueta,
  className = '',
}: BuscadorProps) {
  const claseFondo = fondo === 'background' ? 'bg-background' : 'bg-surface-container';

  return (
    <div className={`relative w-full max-w-[480px] ${className}`}>
      <span
        className="material-symbols-outlined pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[20px] leading-none text-on-surface-variant"
        aria-hidden="true"
      >
        search
      </span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={etiqueta ?? placeholder}
        className={`block w-full box-border py-2 pl-11 pr-4 text-sm text-on-surface ${claseFondo} border border-outline-variant rounded-xl outline-none focus:border-primary transition-colors`}
      />
    </div>
  );
}

export default Buscador;
