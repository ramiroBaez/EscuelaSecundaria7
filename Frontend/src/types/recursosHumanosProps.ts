import type { Module } from "../components/cards/moduleCard";

export const modulesData: Module[] = [
    {
        id: 1,
        icono: "person",
        titulo: "Docentes",
        descripcion: "Gestión del plantel docente, asignaciones de materias y cursos.",
        url: "/recursos-humanos/docentes"
    },
    {
        id: 2,
        icono: "work",
        titulo: "Cargos",
        descripcion: "Administración de cargos institucionales.",
        url: "/recursos-humanos/cargos"
    },
    {
        id: 3,
        icono: "event_busy",
        titulo: "Licencias",
        descripcion: "Registro y seguimiento de licencias del personal activo.",
        url: "/recursos-humanos/licencias"
    }
];