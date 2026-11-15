interface BuscadorProps {
  value: string;
  onChange: (valor: string) => void;
  placeholder?: string;
  fondo?: 'surface-container' | 'background';
}

export function Buscador({
  value,
  onChange,
  placeholder = 'Buscar por nombre o apellido...',
  fondo = 'surface-container',
}: BuscadorProps) {
  const claseFondo = fondo === 'background' ? 'bg-background' : 'bg-surface-container';

  return (
    <div className="relative w-full max-w-[480px]">
      <span
        className="material-symbols-outlined pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[20px] leading-none text-on-surface-variant"
        aria-hidden="true"
      >
        search
      </span>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`block w-full box-border py-2 pl-11 pr-4 text-sm text-on-surface ${claseFondo} border border-outline-variant rounded-xl outline-none focus:border-primary transition-colors`}
      />
    </div>
  );
}
