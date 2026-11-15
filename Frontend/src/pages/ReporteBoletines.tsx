import { useState } from 'react';
import { useApiFetch } from '../hooks/useApiFetch';
import type { Estudiante } from '../types/Estudiante';
import { nombreCicloLectivo, type CicloLectivo } from '../types/CicloLectivo';
import { imprimirConTitulo } from '../services/imprimir';
import type { Boletin } from '../types/Reportes';
import EstadoCarga from '../components/elements/EstadoCarga';
import Imprimible from '../components/elements/Imprimible';
import SelectorEstudiante from '../components/elements/SelectorEstudiante';
import BoletinDocumento from '../components/reportes/BoletinDocumento';

// Boletín de un estudiante: se elige el estudiante y el ciclo lectivo (por defecto, el actual) y
// se puede imprimir. Los datos salen de `GET /api/reportes/boletin/:dni`.
function ReporteBoletines() {
  const { data: estudiantesData, loading: loadingEstudiantes, error: errorEstudiantes } = useApiFetch<Estudiante[]>('/estudiantes');
  const { data: ciclosData } = useApiFetch<CicloLectivo[]>('/ciclos-lectivos');

  const [estudiante, setEstudiante] = useState<Estudiante | undefined>(undefined);
  const [cicloId, setCicloId] = useState('');

  const { data: boletin, loading, error } = useApiFetch<Boletin>(
    estudiante ? `/reportes/boletin/${estudiante.dni}${cicloId ? `?cicloLectivoId=${cicloId}` : ''}` : null
  );

  if (loadingEstudiantes || errorEstudiantes) return <EstadoCarga loading={loadingEstudiantes} error={errorEstudiantes} />;

  const ciclos = [...(ciclosData ?? [])].sort((a, b) => b.fechaIni.localeCompare(a.fechaIni));

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-headline text-headline-md font-bold text-on-surface">Boletines</h1>
        <p className="font-body text-body-sm text-on-surface-variant mt-1">
          Elegí un estudiante para ver y imprimir su boletín del ciclo lectivo.
        </p>
      </div>

      <div className="flex items-end gap-6 flex-wrap">
        <div className="flex-1 min-w-64">
          <SelectorEstudiante estudiantes={estudiantesData ?? []} seleccionado={estudiante} onSeleccionar={setEstudiante} />
        </div>
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-md text-on-surface-variant">Ciclo lectivo</span>
          <select
            value={cicloId}
            onChange={e => setCicloId(e.target.value)}
            className="px-3 py-2 rounded-lg border border-outline-variant bg-background text-on-surface font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container"
          >
            <option value="">Actual</option>
            {ciclos.map(ciclo => (
              <option key={ciclo.id} value={ciclo.id}>
                {nombreCicloLectivo(ciclo)}{ciclo.actual ? ' (actual)' : ''}
              </option>
            ))}
          </select>
        </label>
      </div>

      {estudiante && (loading || error) && <EstadoCarga loading={loading} error={error} />}

      {estudiante && boletin && !loading && (
        <>
          <div className="bg-background rounded-xl border border-outline-variant shadow-sm p-6">
            <BoletinDocumento boletin={boletin} />
          </div>
          <div>
            <button
              onClick={() => imprimirConTitulo(
                `Boletín ${nombreCicloLectivo(boletin.cicloLectivo)} - ${boletin.estudiante.apellido} ${boletin.estudiante.nombre} - DNI ${boletin.estudiante.dni}`
              )}
              className="cursor-pointer flex items-center gap-sm px-4 py-2.5 bg-primary text-background font-label text-label-md rounded-xl hover:opacity-90 transition-all duration-200 shadow-sm"
            >
              <span className="material-symbols-outlined text-[1.25rem]">print</span>
              Imprimir boletín
            </button>
          </div>
          <Imprimible>
            <BoletinDocumento boletin={boletin} />
          </Imprimible>
        </>
      )}
    </div>
  );
}

export default ReporteBoletines;
