import type { Module } from "../../components/cards/moduleCard";

export const seguimientoData: Module[] = [
    {
        id: 1,
        icono: "assignment", 
        titulo: "Calificaciones",
        descripcion: "Seguimiento del rendimiento académico de estudiantes",
        url: "/seguimiento-evaluacion/calificaciones"
    },

    {
        id: 2,
        icono: "rule",
        titulo: "Asistencias",
        descripcion: "Control de estados de regularidad y asistencia",
        url: "/seguimiento-evaluacion/asistencias"
    },

    {
        id: 3,
        icono: "calendar_today",
        titulo: "Periodos de Carga",
        descripcion: "Gestión de periodos de carga",
        url: "/seguimiento-evaluacion/periodos-carga"
    },

    {
        id: 4,
        icono: "school",
        titulo: "Mis Cursos",
        descripcion: "Listado de todos los cursos del sistema",
        url: "/seguimiento-evaluacion/mis-cursos"
    }
];
