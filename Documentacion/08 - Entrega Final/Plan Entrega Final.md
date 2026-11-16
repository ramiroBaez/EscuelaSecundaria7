# Plan de Entrega Final — Sistema de Información EES N°7

## Notas de parche

Seguimiento de las correcciones de interfaz, reglas académicas, estados automáticos y documentación detalladas en [Plan Notas de Parche.md](./Plan%20Notas%20de%20Parche.md).

| ID | Título | Etapa | Estado | Observaciones |
|---|---|---|---|---|
| PN-01 | Preferencias visuales por usuario | 1 — Interfaz | Hecho | `temaOscuro` y `tamanioTexto` en `Usuario`, `PUT /api/auth/yo/preferencias`, limpieza en logout/expiración. |
| PN-02 | Desplegables cortados y scroll extra | 1 — Interfaz | Hecho | Componente compartido `Desplegable` con `createPortal` y `aria-expanded` / `role="listbox"`. |
| PN-03 | Desplegables en el resto de los modales | 1 — Interfaz | Hecho | Migrados a `Desplegable` (cursada, período, mesa, inscripción mesa, personal, inscripción). |
| PN-04 | Tarjetas mobile desparejas | 1 — Interfaz | Hecho | Unificadas con `TarjetaMobile` en todas las listas y modales de selección (solo `PasarListaCurso` conserva su card-switch táctil). |
| PN-05 | Otros problemas visuales de layout | 1 — Interfaz | Hecho | `max-h`/scroll en modales, `overflow-x-auto` en `InscriptosCursada`, `PersonalModal` responsive, filtros con `max-h`. |
| PN-06 | Oyentes sin calificaciones | 2 — Reglas | Hecho | Bloqueado en `cargaReglas.service.ts` y nota final; UI muestra `"Oyente: sin calificación"`. |
| PN-07 | Regularidad automática por asistencia | 2 — Reglas | Hecho | `recalcularRegularidad` (< 75% → `Libre`, ≥ 75% → `Regular`) al guardar cargas o `cantidadClases`. |
| PN-08 | Requisitos de nota final | 2 — Reglas | Hecho | Exige `Regular`, no `Oyente`, ≥ 75% asistencia, sin `TED`, todas las numéricas ≥ 7 (o ≥ 4 en `Intensifica`) y al menos una carga. |
| PN-09 | Umbral de aprobación calculado en backend | 2 — Reglas | Hecho | 7 (o 4 en `Intensifica`), rango 1–10; el cliente ya no envía `estado`; Docente no pisa nota final cargada. |
| PN-10 | Cargas solo para inscripciones válidas | 2 — Reglas | Hecho | Exige inscripción `Regular` o `Libre` y estudiante activo. |
| PN-11 | Edición de cargas fuera de período | 2 — Reglas | Hecho | Docente solo con período abierto; conducción y Administrador pueden corregir fuera de término. |
| PN-12 | Inasistencias y cantidad de clases | 2 — Reglas | Hecho | `inasistencias ≤ cantidadClases`; `PATCH cantidad-clases` no baja de lo cargado ni toca ciclos históricos. |
| PN-13 | Baja lógica y borrado definitivo de inscripción | 2 — Reglas | Hecho | `PATCH /inscripciones/:id` → `Discontinuo` (bloqueado si `Aprobada`/`Desaprobado`); `DELETE` solo Admin sin notas. |
| PN-14 | Reincorporar inscripción | 2 — Reglas | Hecho | `PATCH /inscripciones/:id/reincorporar` (`Discontinuo` → `Regular`). |
| PN-15 | Transiciones de estado de inscripción | 2 — Reglas | Hecho | Validadas en backend; el estado no se edita libremente por `PUT`. |
| PN-16 | Reglas de inscripción a cursada en backend | 2 — Reglas | Hecho | Cupo (solo vigentes sin oyentes), tope 12/ciclo, tope 4 intensificaciones, superposición horaria, materia aprobada, `Recupera`/`Intensifica` con materia pendiente. |
| PN-17 | Recálculo transaccional de matrícula | 2 — Reglas | Hecho | `recalcularMatricula` en backend al crear, dar de baja o borrar inscripciones. |
| PN-18 | Estados automáticos del estudiante | 3 — Estados | Hecho | Prioridad `Egresado > Desertor > Libre > Regular` en `estadoEstudiante.service.ts` (> 28 faltas → `Libre`, 6° en ciclo cerrado → `Egresado` definitivo, sin matrícula actual tras ciclo anterior → `Desertor`). |
| PN-19 | Baja de estudiante afecta inscripciones | 3 — Estados | Hecho | `PATCH /estudiantes/:id` pasa a `Discontinuo` sus inscripciones `Regular` y `Libre` en la misma transacción. |
| PN-20 | Egreso con materias pendientes | 3 — Estados | Hecho | `/reportes/certificado/:dni` informa `adeudaMaterias` y el certificado/constancia lo refleja. |
| PN-21 | Reglas de inscripción a mesa y aprobación | 4 — Mesas | Hecho | Exige `Egresado` activo que adeude la materia, máx. 3 previas en la fecha, sin baja posterior a la mesa; nota ≥ 4 aprueba la adeudada. |
| PN-22 | Cupo y superposición docente en mesas | 4 — Mesas | Hecho | Cupo ≥ inscriptos al editar; docente único por fecha y hora. |
| PN-23 | Superposición de períodos por tipo | 4 — Períodos | Hecho | Solo rechaza superposición entre períodos del mismo tipo y ciclo (permite `Intensificacion` durante un bimestre). |
| PN-24 | Botón "Guardar cambios" sin cambios | 5 — Pantallas | Hecho | Deshabilitado en `InscriptosCursada` cuando no hay modificaciones pendientes. |
| PN-25 | Eliminar cursadas con inscripciones | 5 — Pantallas | Hecho | Acción deshabilitada con explicación si tiene inscripciones; refresco ante fallo parcial. |
| PN-26 | Reactivación de entidades dadas de baja | 5 — Pantallas | Hecho | Filtro "Activos / Inactivos" y acción "Reactivar" en cursos, materias, aulas, estudiantes, personal y usuarios. |
| PN-27 | Gestión de usuarios y cuentas de personal | 5 — Pantallas | Hecho | Selector de roles en `UsuarioModal`, columna de roles, "Crear cuenta" desde Personal y habilitación por permisos. |
| PN-28 | Actualización de identidad en Mi Perfil | 5 — Pantallas | Hecho | Al editar el email propio se actualiza la identidad en sesión. |
| PN-29 | Pasar Lista con guardado parcial | 5 — Pantallas | Hecho | Actualiza el estado con lo ya guardado en `finally` para evitar colisiones al reintentar. |
| PN-30 | Asistencia de días pasados | 5 — Pantallas | Hecho | Permite registrar asistencia de días pasados sin registro en `DetalleEstudianteMiCurso`, sujeta a permisos. |

### Definiciones de dominio confirmadas

- **Recupera / Intensifica (HU-050):** exige materia pendiente o desaprobada del estudiante.
- **`Egresado` definitivo:** una vez alcanzado por matrícula en 6° año de un ciclo cerrado, no se recalcula hacia atrás.
