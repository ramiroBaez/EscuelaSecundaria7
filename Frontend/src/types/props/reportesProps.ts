import type { Module } from "../../components/cards/moduleCard";

export const modulesData: Module[] = [
    {
        id: 1,
        icono: "assignment",
        titulo: "Boletines",
        descripcion: "Boletín de notas de un estudiante por ciclo lectivo",
        url: "/reportes-estadisticas/boletines"

    },
    {
        id: 2,
        icono: "file_export",
        titulo: "Certificados",
        descripcion: "Certificado de alumno regular y constancia de analítico en trámite",
        url: "/reportes-estadisticas/certificados"
    },
    {
        id: 3,
        icono: "query_stats",
        titulo: "Métricas",
        descripcion: "Matrícula, aprobación por materia, libres e inasistencias",
        url: "/reportes-estadisticas/metricas"
    }
];