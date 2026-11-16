import Desplegable from './Desplegable';
import type { TipoInscripcion } from '../../types/Inscripcion';
import { TIPOS_INSCRIPCION_OPCIONES } from '../../constants/inscripcionForm';

interface SelectTipoInscripcionProps {
  valor: TipoInscripcion;
  onSelect: (valor: TipoInscripcion) => void;
  // Cuando está presente, el estudiante solo puede anotarse como 'Oyente' (tope de
  // inscripciones u horario superpuesto): el select queda fijo, sin poder abrirse.
  soloOyente?: string;
  // Cupo de intensificación restante del estudiante: si es 0, esa opción queda deshabilitada;
  // si está definido, se muestra al lado de la opción "Intensifica" en la lista.
  intensificacionesRestantes?: number;
}

// Select del tipo de inscripción — mismo dropdown que se usa en el resto de la app
// (ver el campo "Tipo" de CursadaModal), montado por fila cuando se activa la inscripción.
function SelectTipoInscripcion({ valor, onSelect, soloOyente, intensificacionesRestantes }: SelectTipoInscripcionProps) {
  if (soloOyente) {
    return (
      <div
        className="w-full sm:w-44 flex items-center justify-between px-3 py-2 rounded-lg border border-outline-variant font-body text-body-sm text-left bg-surface-container text-on-surface-variant cursor-not-allowed"
        title={soloOyente}
      >
        <span>Oyente</span>
        <span className="material-symbols-outlined text-[1.1rem] leading-none">lock</span>
      </div>
    );
  }

  return (
    <Desplegable
      className="w-full sm:w-44"
      opciones={TIPOS_INSCRIPCION_OPCIONES.map(t => ({
        valor: t,
        etiqueta: t,
        deshabilitada: t === 'Intensifica' && intensificacionesRestantes === 0,
        detalle: t === 'Intensifica' && intensificacionesRestantes !== undefined
          ? (intensificacionesRestantes > 0 ? `(${intensificacionesRestantes} disponibles)` : '(sin cupo)')
          : undefined,
      }))}
      valor={valor}
      onChange={v => onSelect(v as TipoInscripcion)}
    />
  );
}

export default SelectTipoInscripcion;
