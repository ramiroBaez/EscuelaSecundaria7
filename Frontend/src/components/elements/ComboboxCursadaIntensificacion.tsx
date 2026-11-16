import { Combobox } from './Desplegable';
import type { CursadaOpcion } from '../../types/Cursada';

interface ComboboxCursadaIntensificacionProps {
  opciones: CursadaOpcion[];
  valor?: number;
  onSeleccionar: (cursadaId: number) => void;
  error?: boolean;
}

const nombreOpcion = (c: CursadaOpcion) => `${c.materiaNombre} · ${c.cursoNombre}`;

// Combobox con búsqueda en tiempo real para elegir la cursada en la que un estudiante
// intensificará (misma materia, cualquier curso). Se muestra inline debajo del select de
// tipo de inscripción apenas se elige "Intensifica", en vez de abrir un modal aparte.
function ComboboxCursadaIntensificacion({ opciones, valor, onSeleccionar, error }: ComboboxCursadaIntensificacionProps) {
  return (
    <Combobox
      opciones={opciones.map(c => ({ valor: String(c.id), etiqueta: nombreOpcion(c) }))}
      valor={valor !== undefined ? String(valor) : ''}
      onChange={v => onSeleccionar(Number(v))}
      placeholder="Buscá la cursada de intensificación..."
      sinOpcionesTexto="No se encontraron cursadas"
      error={error}
      className="py-1.5"
    />
  );
}

export default ComboboxCursadaIntensificacion;
