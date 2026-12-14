# Matriz de Permisos — Cambios v1.1

Cambios respecto de `Matriz de Permisos.docx` v1.0.0. Criterio: **la matriz manda**; se amplía solo cuando un rol no puede cumplir su función principal. El `.docx` se actualiza a mano a partir de este documento.

La fuente de verdad en el código es `Backend/src/constants/roles.ts` (`PERMISOS_POR_ROL`) y la matriz de tests `Backend/src/test/matrizPermisos.datos.ts`.

## Permisos nuevos

| Código | Permiso | Roles |
|---|---|---|
| p101 | Ver Reportes | Administrador, Directivo, Vicedirectivo, Secretario, Prosecretario, EMATP |
| p102 – p104 | Crear / Editar / Eliminar Reportes | Administrador (reservados: los reportes son de solo lectura) |

## Ampliaciones

| Rol | Se agrega | Motivo |
|---|---|---|
| Preceptor | Ver de Cursos, Cursadas, Materias, Aulas, Ciclos Lectivos y Bloques Horarios | Sin ese catálogo de solo lectura, Mis Cursos, Pasar Lista y el ciclo lectivo de la sesión daban 403. Igual que en el Docente, el alcance por fila sigue limitando lo sensible. |
| Equipo de conducción | Crear y Editar Cursadas (p38, p39) | La conducción carga y corrige las cursadas, además de abrir el ciclo lectivo. Eliminarlas sigue siendo del Administrador. |
| Equipo de conducción | Ver Reportes (p101) | Las notas para conducción salen de los reportes (totalizadora, boletín, métricas), no del CRUD de cargas. |

**No se amplió** (se resolvió de otra forma):

- **Conducción sin `Ver Usuarios`**: `/personal` (listado y detalle) trae el estado de la cuenta (`usuario: { id, activo }`) y dar de baja a un personal desactiva su usuario en la misma transacción.
- **Conducción sin `Ver` de cargas**: en sus pantallas la consulta de cargas es secundaria (si no tiene permiso, no se pide). Intensificaciones queda para Administrador, Docente y EMATP.

## Endpoints nuevos y quién los usa

| Endpoint | Permiso exigido | Roles | Notas |
|---|---|---|---|
| `GET/PUT /api/auth/yo/perfil` | autenticado | todos | Solo el propio Personal; el `PUT` acepta email y teléfono. |
| `PUT /api/auth/yo/contrasenia` | autenticado | todos | Exige la contraseña actual. |
| `PATCH /api/cursadas/:id/cantidad-clases` | `CARGAS_NUMERICAS.editar` | Administrador, Docente | Al Docente se le aplica su alcance (404 fuera de sus cursadas). |
| `PATCH /api/inscripciones/:id/nota-final` | `CARGAS_NUMERICAS.editar` | Administrador, Docente | Ídem; acepta también el `estado` resultante. |
| `PUT /api/personal/:id/asignaciones` | `ASIGNACIONES_HORARIAS.editar` | Administrador, conducción | Transaccional. |
| `GET /api/reportes/totalizadora/:cursoId` | `REPORTES.ver` | ver p101 | `?cicloLectivoId=` opcional. |
| `GET /api/reportes/boletin/:dni` | `REPORTES.ver` | ver p101 | `?cicloLectivoId=` opcional. |
| `GET /api/reportes/certificado/:dni` | `REPORTES.ver` | ver p101 | |
| `GET /api/reportes/metricas` | `REPORTES.ver` | ver p101 | `?cicloLectivoId=` opcional. |
| `GET /api/cursadas/mias` | `CURSADAS.ver` | Administrador, Docente | Solo las que dicta (el Administrador, todas). `?cicloLectivoId=` opcional. |
| `GET /api/cursos/mios` | `CURSOS.ver` | Administrador, Preceptor, Docente | Los que supervisa o en los que dicta (el Administrador, todos). `?cicloLectivoId=` opcional. |

## Alta de ciclo lectivo

`POST /api/ciclos-lectivos` (`CICLOS_LECTIVOS.crear`) acepta `copiarCursadasAnteriores` y `cicloOrigenId` para copiar las cursadas y horarios de un ciclo anterior.

## Pantallas y roles

- **Mis Cursadas** y **Mis Cursos**: la conducción ya no las ve; consulta cursos y cursadas desde Estructura institucional.
- Al guardar un cargo de Profesor o Preceptor, la cuenta del personal recibe el rol `Docente` o `Preceptor` si le falta (nunca se quitan roles).

## Endpoints quitados o restringidos

- `POST /api/usuarios`: eliminado (un usuario sin roles viola la multiplicidad `1..*`). El alta se hace con `POST /api/auth/register` o junto con el personal (`POST /api/personal` con `usuario`, que además exige `USUARIOS.crear`).
- `PUT /api/usuarios/:id`: acepta `rolIds`; ya no acepta `personalId`.
- `POST` y `DELETE /api/domicilios`: eliminados (el domicilio se crea y se borra con el estudiante).
- `PUT /api/permisos/:id`: el `codigo` no se puede editar.
- Roles del sistema: no se pueden renombrar ni borrar. Tampoco se puede dejar el sistema sin un Administrador activo.

## Datos sensibles

- El hash de la contraseña no sale en ninguna respuesta (omitido globalmente en Prisma).
- Los contactos de emergencia que trae `/estudiantes` solo se envían a quien tiene `CONTACTOS_EMERGENCIA.ver`.
- Los detalles de cursada, curso, aula y ciclo lectivo ya no incluyen inscripciones, matrículas ni cursadas de otros: se consultan por sus propios endpoints, que aplican el alcance.
