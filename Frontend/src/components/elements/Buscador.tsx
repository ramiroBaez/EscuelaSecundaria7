interface BuscadorProps {
  valor: string;
  onChange: (valor: string) => void;
  placeholder?: string;
  /** Texto para lectores de pantalla (por defecto, el placeholder). */
  etiqueta?: string;
  className?: string;
}

/** Campo de búsqueda con ícono. Reemplaza a los buscadores con estilos en línea. */
function Buscador({ valor, onChange, placeholder = 'Buscar...', etiqueta, className = '' }: BuscadorProps) {
  return (
    <div className={`relative w-full max-w-120 ${className}`}>
      <span
        className="material-symbols-outlined pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xl leading-none text-on-surface-variant"
        aria-hidden="true"
      >
        search
      </span>
      <input
        type="search"
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={etiqueta ?? placeholder}
        className="block w-full rounded-xl border border-outline-variant bg-surface-container py-2 pl-11 pr-4 text-sm text-on-surface outline-none focus:border-primary"
      />
    </div>
  );
}

export default Buscador;
