import PeriodosCarga from '../components/periodosCarga';
import MetricaCard from '../components/metricaCard';
import SeccionCard from '../components/seccionCard';
import AlertasRegularidad from '../components/alertasRegularidad.tsx';
import { useFetch } from '../hooks/useFetch';

import { periodosData, metricasData, seccionesData } from '../types/homeProps';
import type { Estudiante } from '../types/Estudiante';

function Home() {
    const { data: estudiantes } = useFetch<Estudiante[]>('/data/estudiantes.json');

    const metricas = metricasData.map(m =>
        m.titulo === 'Total Alumnos'
            ? { ...m, valor: estudiantes ? estudiantes.length.toString() : '...' }
            : m
    );

    return (
        <div className="flex flex-col gap-8">

            <div>
                <h1 className="font-headline text-headline-md font-bold text-on-surface">
                    Bienvenido al Sistema de Gestión Institucional - EES 7
                </h1>
                <p className="font-body text-body-sm text-on-surface-variant mt-1">
                    Ciclo Lectivo 2026. Resumen general del estado de la institución.
                </p>
            </div>

            <MetricaCard metricas={metricas} />

            <div className="flex flex-col gap-4">
                <p className="font-headline text-headline-md font-bold text-on-surface">
                    Secciones Principales
                </p>
                <SeccionCard secciones={seccionesData} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                <AlertasRegularidad mas_12_faltas={4} />
                <PeriodosCarga periodos={periodosData} />
            </div>
            
        </div>
    );
}

export default Home;