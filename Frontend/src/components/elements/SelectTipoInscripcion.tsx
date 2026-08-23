import { useState, useRef, useEffect } from 'react';
import type { TipoInscripcion } from '../../types/Inscripcion';
import { TIPOS_INSCRIPCION_OPCIONES } from '../../constants/inscripcionForm';

interface SelectTipoInscripcionProps {
  valor: TipoInscripcion;
  onSelect: (valor: TipoInscripcion) => void;
}

// Select del tipo de inscripción — mismo dropdown que se usa en el resto de la app
// (ver el campo "Tipo" de CursadaModal), montado por fila cuando se activa la inscripción.
function SelectTipoInscripcion({ valor, onSelect }: SelectTipoInscripcionProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={ref} className="relative w-44">
      <button
        type="button"
        onClick={() => setOpen(prev => !prev)}
        style={{ backgroundColor: 'var(--background)' }}
        className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-outline-variant font-body text-body-sm text-left focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 cursor-pointer"
      >
        <span style={{ color: 'var(--on-surface)' }}>{valor}</span>
        <span className={`material-symbols-outlined text-on-surface-variant text-[1.1rem] leading-none transition-transform duration-200 ${open ? 'rotate-180' : ''}`}>
          expand_more
        </span>
      </button>

      <div
        className={`absolute z-20 left-0 right-0 mt-1 bg-background border border-outline-variant rounded-lg shadow-md transition-opacity duration-150 ease-in-out ${
          open ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none'
        }`}
      >
        <ul className="max-h-48 overflow-y-auto scrollbar-custom">
          {TIPOS_INSCRIPCION_OPCIONES.map(t => (
            <li key={t}>
              <button
                type="button"
                onClick={() => { onSelect(t); setOpen(false); }}
                className={`w-full text-left px-3 py-2 font-body text-body-sm transition-colors duration-150 cursor-pointer ${
                  valor === t ? 'bg-secondary-container text-on-secondary-container font-semibold' : 'text-on-surface hover:bg-surface-container-high'
                }`}
              >
                {t}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default SelectTipoInscripcion;
