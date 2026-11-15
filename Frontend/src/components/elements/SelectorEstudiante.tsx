import { useState } from 'react';
import type { Estudiante } from '../../types/Estudiante';
import { normalizarBusqueda as norm } from '../../constants/normalizarTexto';
import { Buscador } from './Buscador';

interface SelectorEstudianteProps {
  estudiantes: Estudiante[];
  seleccionado: Estudiante | undefined;
  onSeleccionar: (estudiante: Estudiante | undefined) => void;
}

const MAX_RESULTADOS = 8;

/** Buscador de estudiantes por apellido, nombre o DNI, con una lista corta de resultados. */
function SelectorEstudiante({ estudiantes, seleccionado, onSeleccionar }: SelectorEstudianteProps) {
  const [busqueda, setBusqueda] = useState('');

  if (seleccionado) {
    return (
      <div className="flex items-center gap-3 flex-wrap">
        <p className="font-body text-body-sm text-on-surface">
          <strong>{seleccionado.apellido}, {seleccionado.nombre}</strong> — DNI {seleccionado.dni}
        </p>
        <button
          onClick={() => onSeleccionar(undefined)}
          className="cursor-pointer px-3 py-1.5 border border-outline-variant text-on-surface-variant font-label text-label-md rounded-lg hover:bg-surface-container-high transition-colors duration-150"
        >
          Cambiar
        </button>
      </div>
    );
  }

  const texto = norm(busqueda);
  const resultados = texto === ''
    ? []
    : estudiantes
        .filter(e => norm(`${e.apellido} ${e.nombre} ${e.dni}`).includes(texto))
        .slice(0, MAX_RESULTADOS);

  return (
    <div className="flex flex-col gap-2">
      <Buscador value={busqueda} onChange={setBusqueda} placeholder="Buscar estudiante por apellido, nombre o DNI..." />
      {texto !== '' && (
        resultados.length === 0 ? (
          <p className="font-body text-body-sm text-on-surface-variant">No se encontraron estudiantes.</p>
        ) : (
          <ul className="bg-background rounded-xl border border-outline-variant shadow-sm divide-y divide-outline-variant max-w-120">
            {resultados.map(e => (
              <li key={e.id}>
                <button
                  onClick={() => { onSeleccionar(e); setBusqueda(''); }}
                  className="cursor-pointer w-full text-left px-4 py-2.5 font-body text-body-sm text-on-surface hover:bg-surface-container-high transition-colors duration-150"
                >
                  {e.apellido}, {e.nombre}
                  <span className="text-on-surface-variant"> — DNI {e.dni}</span>
                </button>
              </li>
            ))}
          </ul>
        )
      )}
    </div>
  );
}

export default SelectorEstudiante;
