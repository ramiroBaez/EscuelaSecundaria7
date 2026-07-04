import type { Module } from "../../components/cards/moduleCard";

export const modulesData: Module[] = [
    {
        id: 1,
        icono: "how_to_reg",
        titulo: "Inscripciones",
        descripcion: "Pestaña de gestión de las Inscripciones",
        url: "/trayectorias-estudiantiles/inscripciones"

    },
    {
        id: 2,
        icono: "school",
        titulo: "Estudiantes",
        descripcion: "Pestaña de gestión de los estudiantes",
        url: "/trayectorias-estudiantiles/estudiantes"
    },
    {
        id: 3,
        icono: "workspace_premium",
        titulo: "Mesas de Examen",
        descripcion: "Pestaña de gestión de las mesas de examen de los egresados",
        url: "/trayectorias-estudiantiles/mesas-examen"
    }
];