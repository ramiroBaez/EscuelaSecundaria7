import { useState } from 'react';
import { useCicloLectivo } from '../hooks/useCicloLectivo';
import { useApiFetch } from '../hooks/useApiFetch';
import type { Estudiante } from '../types/Estudiante';
import { nombreCicloLectivo } from '../types/CicloLectivo';
import { imprimirConTitulo } from '../services/imprimir';
import type { Boletin } from '../types/Reportes';
import EstadoCarga from '../components/elements/EstadoCarga';
import CicloEnVista from '../components/elements/CicloEnVista';
import Imprimible from '../components/elements/Imprimible';
import SelectorEstudiante from '../components/elements/SelectorEstudiante';
import BoletinDocumento from '../components/reportes/BoletinDocumento';
import { BotonExportar } from '../components/elements/BotonExportar';
import EnviarReporteModal from '../components/modals/EnviarReporteModal';
import { useAuth } from '../hooks/useAuth';
import { ACCESO } from '../constants/accesos';

// Boletín de un estudiante: se elige el estudiante y el ciclo lectivo activo y
// se puede imprimir. Los datos salen de `GET /api/reportes/boletin/:dni`.
function ReporteBoletines() {
  const { data: estudiantesData, loading: loadingEstudiantes, error: errorEstudiantes } = useApiFetch<Estudiante[]>('/estudiantes');
  // Ciclo activo de la sesión (se cambia en Estructura institucional › Ciclos lectivos).
  const { cicloLectivoActivoId } = useCicloLectivo();

  const [estudiante, setEstudiante] = useState<Estudiante | undefined>(undefined);
  const [enviando, setEnviando] = useState(false);
  const { tieneRol } = useAuth();

  const { data: boletin, loading, error } = useApiFetch<Boletin>(
    estudiante ? `/reportes/boletin/${estudiante.dni}${cicloLectivoActivoId !== null ? `?cicloLectivoId=${cicloLectivoActivoId}` : ''}` : null
  );

  if (loadingEstudiantes || errorEstudiantes) return <EstadoCarga loading={loadingEstudiantes} error={errorEstudiantes} />;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-headline text-headline-md font-bold text-on-surface">Boletines</h1>
        <p className="font-body text-body-sm text-on-surface-variant mt-1">
          Elegí un estudiante para ver y imprimir su boletín del ciclo lectivo en vista.
        </p>
      </div>

      <div className="flex items-end gap-6 flex-wrap">
        <div className="flex-1 min-w-64">
          <SelectorEstudiante estudiantes={estudiantesData ?? []} seleccionado={estudiante} onSeleccionar={setEstudiante} />
        </div>
        {boletin && <CicloEnVista ciclo={boletin.cicloLectivo} />}
      </div>

      {estudiante && (loading || error) && <EstadoCarga loading={loading} error={error} />}

      {estudiante && boletin && !loading && (
        <>
          <div className="bg-background rounded-xl border border-outline-variant shadow-sm p-6">
            <BoletinDocumento boletin={boletin} />
          </div>
          <div className="flex gap-3 flex-wrap">
            <button
              onClick={() => imprimirConTitulo(
                `Boletín ${nombreCicloLectivo(boletin.cicloLectivo)} - ${boletin.estudiante.apellido} ${boletin.estudiante.nombre} - DNI ${boletin.estudiante.dni}`
              )}
              className="cursor-pointer flex items-center gap-sm px-4 py-2.5 bg-primary text-background font-label text-label-md rounded-xl hover:opacity-90 transition-all duration-200 shadow-sm"
            >
              <span className="material-symbols-outlined text-[1.25rem]">print</span>
              Imprimir boletín
            </button>
            <BotonExportar
              ruta="/exportaciones/boletin"
              parametros={{ dni: boletin.estudiante.dni, cicloLectivoId: boletin.cicloLectivo.id }}
            />
            {tieneRol(...ACCESO.REPORTES) && (
              <button
                onClick={() => setEnviando(true)}
                className="cursor-pointer flex items-center gap-sm px-4 py-2.5 border border-outline-variant text-on-surface-variant font-label text-label-md rounded-xl hover:bg-surface-container-high transition-colors duration-150"
              >
                <span className="material-symbols-outlined text-[1.25rem]">mail</span>
                Enviar a la familia
              </button>
            )}
          </div>
          <Imprimible>
            <BoletinDocumento boletin={boletin} />
          </Imprimible>
          {enviando && estudiante && (
            <EnviarReporteModal
              estudiante={estudiante}
              tipo="boletin"
              titulo={`Boletín ${nombreCicloLectivo(boletin.cicloLectivo)}`}
              cicloLectivoId={boletin.cicloLectivo.id}
              onClose={() => setEnviando(false)}
            />
          )}
        </>
      )}
    </div>
  );
}

export default ReporteBoletines;
