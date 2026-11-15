import { useApiFetch } from '../hooks/useApiFetch';
import { useAuth } from '../hooks/useAuth';
import { useCicloLectivo } from '../hooks/useCicloLectivo';
import PeriodosCarga from '../components/cards/periodosCarga';
import MetricaCard, { type Metrica } from '../components/cards/metricaCard';
import SeccionCard from '../components/cards/seccionCard';
import AlertasRegularidad from '../components/cards/alertasRegularidad';

import { metricasData, seccionesData } from '../types/props/homeProps';
import type { Estudiante } from '../types/Estudiante';
import type { Personal } from '../types/Personal';
import type { Curso } from '../types/Curso';
import type { PeriodoCarga } from '../types/PeriodoCarga';
import { nombreCicloLectivo, type CicloLectivo } from '../types/CicloLectivo';
import { PERMISOS } from '../constants/permisos';
import { estaVigente } from '../constants/fechas';

/** Valor de una métrica mientras carga ('…'), si falló ('—') o ya con el dato real. */
const valorMetrica = (estado: { data: unknown[] | null; loading: boolean; error: string | null }, contar: (datos: never[]) => number) => {
    if (estado.error) return '—';
    if (estado.loading || !estado.data) return '…';
    return contar(estado.data as never[]);
};

function Home() {
    const { tienePermiso } = useAuth();
    const { cicloLectivoActivoId } = useCicloLectivo();

    // Cada consulta se pide solo si el usuario tiene permiso para ver ese recurso: sin él la
    // métrica o el panel correspondiente no se muestra (en vez de dar 403 o quedar en "...").
    const veEstudiantes = tienePermiso(PERMISOS.ESTUDIANTES.ver);
    const vePersonal = tienePermiso(PERMISOS.PERSONAL.ver);
    const veCursos = tienePermiso(PERMISOS.CURSOS.ver);
    const vePeriodos = tienePermiso(PERMISOS.PERIODOS_CARGA.ver);
    const veCiclos = tienePermiso(PERMISOS.CICLOS_LECTIVOS.ver);

    const estudiantes = useApiFetch<Estudiante[]>(veEstudiantes ? '/estudiantes' : null);
    const personal = useApiFetch<Personal[]>(vePersonal ? '/personal' : null);
    const cursos = useApiFetch<Curso[]>(veCursos ? '/cursos' : null);
    const periodosCarga = useApiFetch<PeriodoCarga[]>(vePeriodos ? '/periodos-carga' : null);
    const ciclos = useApiFetch<CicloLectivo[]>(veCiclos ? '/ciclos-lectivos' : null);

    const cicloEnVista = (ciclos.data ?? []).find(c => c.id === cicloLectivoActivoId);

    // Un período de carga está activo cuando la fecha de hoy cae dentro de su rango.
    // Si hay varios activos a la vez, se muestra solo el que cierra primero
    // (el más urgente para el usuario).
    const periodoActivo = [...(periodosCarga.data ?? [])]
        .filter(p => estaVigente(p.fechaIni, p.fechaFin))
        .sort((a, b) => a.fechaFin.localeCompare(b.fechaFin))[0];
    const periodosActivos = periodoActivo ? [periodoActivo] : [];

    const valores: Record<string, { visible: boolean; valor: string | number }> = {
        'Total Estudiantes': { visible: veEstudiantes, valor: valorMetrica(estudiantes, d => d.length) },
        'Personal Activo': { visible: vePersonal, valor: valorMetrica(personal, d => (d as Personal[]).filter(p => p.activo).length) },
        'Cursos Activos': { visible: veCursos, valor: valorMetrica(cursos, d => (d as Curso[]).filter(c => c.activo).length) },
    };
    const metricas: Metrica[] = metricasData
        .filter(m => valores[m.titulo]?.visible)
        .map(m => ({ ...m, valor: valores[m.titulo].valor }));

    const casosLibres = (estudiantes.data ?? []).filter(e => e.estado === 'Libre').length;

    return (
        <div className="flex flex-col gap-8">

            <div>
                <h1 className="font-headline text-headline-md font-bold text-on-surface">
                    Bienvenido al Sistema de Gestión Institucional - EES N°7
                </h1>
                <p className="font-body text-body-sm text-on-surface-variant mt-1">
                    {cicloEnVista ? `Ciclo Lectivo ${nombreCicloLectivo(cicloEnVista)}. ` : ''}
                    Resumen general del estado de la institución.
                </p>
            </div>

            {metricas.length > 0 && <MetricaCard metricas={metricas} />}

            <div className="flex flex-col gap-4">
                <p className="font-headline text-headline-md font-bold text-on-surface">
                    Secciones Principales
                </p>
                <SeccionCard secciones={seccionesData} />
            </div>

            {(veEstudiantes || vePeriodos) && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                    {veEstudiantes && <AlertasRegularidad casosLibres={casosLibres} />}
                    {vePeriodos && <PeriodosCarga periodos={periodosActivos} />}
                </div>
            )}

        </div>
    );
}

export default Home;
