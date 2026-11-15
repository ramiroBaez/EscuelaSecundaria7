# Plan de puesta a punto para la entrega final

> Documento de traspaso entre sesiones. Contiene el plan aprobado, la lista completa de hallazgos de la auditoría (con `archivo:línea`) y el estado de avance. **Cualquier sesión nueva debe leerlo antes de seguir** y actualizar la sección "Estado de avance" al terminar cada etapa.

Rutas: `B/` = `Backend/src`, `F/` = `Frontend/src`.

---

## Estado de avance

- [x] Auditoría completa (Backend, Frontend de gestión, Frontend académico y contrato front↔back).
- [x] Rama `fix/entrega-final` creada desde `test/c21-testing`.
- [x] **Etapa 0, base compartida:** permisos del Preceptor y `REPORTES` (p101-p104) en el back, `F/constants/permisos.ts`, `tienePermiso` en `AuthContext`/`useAuth`, `Buscador.tsx` y `useApiFetch` (loading inicial, `AbortController`, `recargar()`). Rama de trabajo: `feat/entrega-final-fases`. Commit `chore(entrega): base compartida de permisos y helpers`.
- [x] Etapa 1: Backend, seguridad, alcance y permisos. Hecho: `omit` global de `contrasenia` (login con `omit: { contrasenia: false }`), alcance en altas/ediciones de cargas y asistencias, `alcance.service` con lista blanca y asignaciones vigentes, includes sin datos sensibles, roles del sistema y último Administrador protegidos, `Permiso.codigo` no editable, `POST /usuarios` eliminado y `PUT /usuarios/:id` con `rolIds`, alta de personal con usuario transaccional (exige `USUARIOS.crear`), baja de personal que desactiva la cuenta, sin `.trim()` en contraseñas, email en minúsculas, `jwt.verify` con HS256 y los endpoints nuevos (`auth/yo/perfil`, `auth/yo/contrasenia`, `cursadas/:id/cantidad-clases`, `inscripciones/:id/nota-final`, `personal/:id/asignaciones`). Pendiente de esta etapa: tests nuevos (van en la Etapa 7). `npm run test:db` falla solo en el test de permisos del Administrador hasta re-sembrar la DB (Etapa 2).
- [x] Etapa 2: Backend, reglas, migración, errores y seed. Migración `20261115000000_restricciones_unicas` (hecha a mano con `migrate diff`, porque `migrate dev --create-only` no corre en una terminal no interactiva) ya aplicada con `migrate deploy`; reglas en services (cargas, inscripción, mesa, cursada, ciclo actual, asignación horaria, edad derivada), Zod (rangos, fechas/horas en orden, nullables, id máximo), `error.middleware` (400 JSON/body grande, P2002 con campos, P2003 400/409, `PrismaClientValidationError`), domicilio sin POST/DELETE con comparación normalizada, seed re-ejecutable y corregido (verificado con SQL: tipos de período, ciclos, niveles, bloques en todas las cursadas, edades 12-18, un solo ciclo actual). Para correr Prisma desde el host hay que reemplazar `@db:` por `@localhost:` en `DATABASE_URL`.
- [x] Etapa 3: Frontend, shell, permisos y pantallas rotas. Hecho: botones por `tienePermiso`, tarjetas/índices/"Revisar"/"Gestionar períodos" filtrados por rol (`puedeAccederARuta`), Intensificaciones solo Admin/Docente/EMATP, cargas como consulta secundaria (sin permiso no se piden), Mi Perfil con `/auth/yo/perfil` y cambio de contraseña, personal sin `/usuarios` (alta con cuenta solo para quien puede crear usuarios, un único PUT de asignaciones), `useApiFetch`/`useApiFetchMany` con loading inicial y cancelación, ciclo actual (marcado o el que contiene hoy, "Marcar como actual", `recargarCiclosLectivos`), login sin JSON mock ni "Olvidaste"/"Recordarme", logout que limpia sesión, 404, toasts `exito`/`error` con `aria-live` sin los "Cancelando...", `useAccionUnica` contra el doble envío en todos los modales, y cursos con `orientacionId: null`. Las inscripciones ahora matriculan al estudiante antes de inscribirlo (el back lo exige). Pendiente para la Etapa 4: fechas con `hoyISO()` en el resto de las pantallas y las rutas de Reportes (Etapa 5).
- [x] Etapa 4: Frontend, lógica académica. Hecho: PasarLista (marcas recién con todo cargado y `?? true`, botón deshabilitado al guardar, combinación de aperturas, edición de la primera apertura), hook `useMatriculadosDeCurso` (fuente única, sin inactivos/Desertores/Egresados) usado en DetalleMiCurso, MatriculadosCurso, PasarLista e Intensificaciones, MisCursos con solo los cursos propios, % de asistencia corregido y acotado, colores de falta, fechas con `hoyISO()`, edad con `calcularEdad`, Totalizadora con `GET /api/reportes/totalizadora/:cursoId` (intensificación, nota final, estado, inasistencias y selector de ciclo), Intensificaciones por ciclo de la cursada de intensificación, calificación numérica con decimales, período activo según tipo de carga y formularios (`z.email`, `.trim()`, número de domicilio > 0, nota de mesa opcional sin asistencia, fechas de período y mesa dentro del ciclo, `{ error }` en los refine). Backend: se adelantó el módulo `reportes` con solo la totalizadora (con `validateQuery`); en la Etapa 5 se suman boletín, certificado y métricas.
- [x] Etapa 5: Reportes. Backend: `GET /api/reportes/boletin/:dni`, `certificado/:dni` y `metricas` (más la totalizadora de la Etapa 4), todos con `REPORTES.ver` y en la matriz de tests. Frontend: páginas `ReporteBoletines`, `ReporteCertificados` y `ReporteMetricas` (barras con CSS, sin librerías), `CertificadoModal` con datos reales (el de alumno regular solo se emite si lo es), impresión con `window.print()` mediante `<Imprimible>` (portal fuera de `#root` + `@media print` en `App.css`), rutas, sidebar y tarjeta en Home. El detalle del estudiante muestra los certificados solo con `REPORTES.ver`.
- [x] Etapa 6: Pulido de interfaz, accesibilidad y textos (casi completa). Hecho: modo oscuro (`@custom-variant dark`, tokens `--danger`/`--on-danger`, `ConfirmEliminar` sin color fijo), clases inexistentes (se agregaron `surface-container-lowest`, `surface-bright`, `on-error-container` y `text-body-md` al tema y se corrigieron las `font-*`), tema y tamaño de letra en `localStorage` (aplicados antes de pintar desde `index.html`), `<Buscador/>` en todos los buscadores, modales con `role="dialog"`, `aria-modal`, `aria-labelledby`, Esc y cierre con `aria-label`, `aria-label` en los botones de solo ícono, en los interruptores de Pasar Lista y en el de tema, sidebar (`lg:hidden`, `inert`, lista válida, `aria-expanded`), menú de usuario que cierra al tocar afuera o con Esc, `index.html` (`lang="es"`, favicon en `public/`, fuentes en `<head>`), Home sin métricas falsas ni "Ciclo Lectivo 2026" fijo (ciclo en vista, estado de carga/error y solo lo que el usuario puede ver), voseo y tildes (`Numérica`, `Intensificación`, `Miércoles`, `Sábado`, `Períodos`), `ConfirmEliminar` que distingue "Dar de baja" de "Eliminar", código muerto borrado, el admin no puede darse de baja, sin pedidos a `/roles/0`, navegación al listado después de dar de baja, pie de Roles y Usuarios con los filtrados y mesas con materia/docente inactivos conservados. Pendiente: `aria-expanded` e inertes en los desplegables propios de los modales.
- [x] Etapa 7: Infra, documentación y tests. Docker: la imagen genera el cliente (`postinstall`) y al arrancar corre `prisma migrate deploy` (`npm run docker:start`); sin volúmenes de código; sin el puerto 5555; la base solo en `127.0.0.1:5432` (la usan los tests con DB y Prisma desde el host). Scripts `postinstall` y `typecheck`; `.env.example` con la variante para el host; README con cómo levantarlo. `api.http` con perfil propio, endpoints acotados del Docente, personal con cuenta y asignaciones, usuarios/roles/permisos, reglas de negocio, reportes y un GET de cada módulo (corregidos `POST /aulas` y `POST /estudiantes`). Comentarios: `authenticate` está en `app.ts`. `Dominio.md` (notas anulables, edad derivada, restricciones únicas y reglas) y `Cambios v1.1.md`. Tests: `seguridad.db.test.ts` (sin `contrasenia`, contactos solo con permiso, alcance, 409 con campos, reportes por rol), alcance en altas/ediciones de cargas y asistencias, reglas de servicios, mapeo de errores, matriz con REPORTES, `tienePermiso` y sidebar real (de ahí salió que EMATP no veía el menú Seguimiento). No se separaron las variables de la base: Compose no permite filtrar un `env_file` sin cambiar cómo se levanta.

**Estado de los checks al iniciar** (antes de cualquier cambio):
- Backend: `tsc` OK y 1183 tests OK.
- Frontend: `tsc` OK y 46 tests OK. `lint` da 1 error (`F/hooks/useApiFetch.ts:14`, setState en un efecto) y 1 warning (`F/hooks/useApiFetchMany.ts:38`, dependencias).

La DB corre en Docker (`utn-ds26-grupo06-db-1`). Se pueden crear migraciones con `--create-only`.

---

## Decisiones tomadas por el usuario
1. **Permisos:** revisar caso por caso contra `Documentacion/06 - Matriz de Permisos/Matriz de Permisos.docx` v1.0.0. La matriz manda; se amplía solo cuando un rol no puede cumplir su función principal.
2. **Reportes:** implementar los tres (Boletines, Certificados y Métricas) con datos reales.
3. **Migraciones:** agregar `@@unique` con migraciones `--create-only` más validación en los services.
4. **Plazo:** la entrega es mañana. Hacer todo.

Restricciones (`CLAUDE.md`):
- Sin dependencias nuevas, así que no entran helmet ni rate-limit.
- Nunca `migrate reset` ni `db push`.
- Commits convencionales en español, sin trailers de co-autoría.
- Nada de push ni PR.
- `Dominio.md` manda.

## Resolución de permisos
La matriz `.docx` coincide con `B/constants/roles.ts`, salvo en Docente: ya tenía lectura de catálogo como "ajuste" documentado.

| Caso | Resolución |
|---|---|
| Preceptor sin `ver` de cursos, cursadas, ciclos, bloques, aulas ni materias: Mis Cursos, DetalleMiCurso, PasarLista, `CicloLectivoContext` y Home dan 403 | **Ampliar** esos 6 `ver`, igual que en Docente. |
| Conducción sin `/usuarios`: GestionPersonal (`:34`) y DetallePersonal (`:36`) fallan | **No ampliar.** `/personal` (listado y detalle) incluye `usuario: { select: { id: true, activo: true } }`. La baja de personal desactiva su usuario en el back, en una transacción. El front deja de pedir `/usuarios`. |
| Conducción sin `ver` de cargas: Totalizadora, Intensificaciones, InscriptosCursada, GestionInscripcionesCursada y DetalleEstudiante | **No ampliar el CRUD.** Las notas para conducción salen del módulo Reportes (`REPORTES.ver`). En esas pantallas, la consulta de cargas pasa a ser secundaria: si da 403 se muestra "—" y la pantalla no se rompe. Intensificaciones queda solo para Admin, Docente y EMATP (`F/constants/accesos.ts`). |
| Mi Perfil da 403 para casi todos (`F/pages/MiPerfil.tsx:93-109,188`) | `GET/PUT /api/auth/yo/perfil` (contacto) y `PUT /api/auth/yo/contrasenia`, para cualquier usuario autenticado. |
| Docente no puede guardar `cantidadClases` (`PUT /cursadas`) ni la nota final (`PUT /inscripciones`) | `PATCH /api/cursadas/:id/cantidad-clases` y `PATCH /api/inscripciones/:id/nota-final`, solo para Admin y Docente. Al Docente se le aplica su alcance. |
| Conducción no puede hacer `DELETE /asignaciones-horarias` y la edición de personal queda a medias (`F/services/asignaciones.ts:55-77`) | `PUT /api/personal/:id/asignaciones` (`ASIGNACIONES_HORARIAS.editar`), transaccional. |
| Botones que dan 403 | El front decide qué mostrar con `tienePermiso(codigo)` en vez de `tieneRol(...)`. |
| Permiso nuevo `REPORTES.ver` (p101) | Admin, los 4 de conducción y EMATP. |

Documentar las ampliaciones en `Documentacion/06 - Matriz de Permisos/Cambios v1.1.md`. El `.docx` lo actualiza el usuario.

---

## Etapa 1: Backend, seguridad, alcance y permisos
1. **[CRÍTICO] Se filtra el hash de las contraseñas.**
   - `B/services/personal.service.ts:18` (`usuario: true`) y `B/services/rol.service.ts:17` (`usuarios: true`) devuelven `contrasenia`.
   - **Arreglo:** `omit: { usuario: { contrasenia: true } }` global en `new PrismaClient(...)` (`B/config/prisma.ts`). En `auth.service` (login) pedirla explícitamente con `omit: { contrasenia: false }`. Consultar Context7 por Prisma 7 global omit.
2. **[CRÍTICO] El alcance no se aplica en las altas.**
   - `create` de `cargaNumerica`, `cargaValorativa`, `cargaIntensificacion` (`service.ts:70`) y `asistenciaInstitucional` (`service.ts:68`) no reciben alcance. Los controllers (`cargaNumerica.controller.ts:23`, etc.) no lo resuelven.
   - En `update`, `asegurarEnAlcance` valida solo la fila actual: el body puede traer otra FK.
   - **Arreglo:** verificar `inscripcionId` (vía `inscripcion.cursadaId` o `cursadaIntensificacionId`) o `estudianteDni` contra el alcance. Si no corresponde, 404.
3. **`B/services/alcance.service.ts`:**
   - `:62-72`: filtrar asignaciones vigentes (`OR: [{fechaFin: null}, {fechaFin: {gte: hoy}}]`).
   - `:98-101`: limitar a cursadas del ciclo `actual`.
   - `:164-178`: el profesor también ve inscripciones y cargas donde `cursadaIntensificacionId ∈ cursadasIds`.
   - `:37,53`: invertir la lógica. Hoy, cualquier rol que no se llame "Preceptor" o "Docente" obtiene `ALCANCE_TOTAL`. Debe ser restringido salvo una whitelist (Administrador, conducción y EMATP).
4. **Includes que filtran datos** (Docente y Preceptor tienen `ver` de catálogo):
   - `cursada.service.ts:21-29` (inscripciones con notas)
   - `curso.service.ts:18-23` (matrículas)
   - `aula.service.ts:15-17` y `cicloLectivo.service.ts:15-19` (cursadas)

   Sacar esos hijos, o filtrarlos por alcance. `matricula.service.ts:11-15`: para el Preceptor, filtrar por `estudiantesDni` del ciclo actual.
5. **Roles del sistema protegidos.** No borrar ni renombrar roles del sistema (los de `PERMISOS_POR_ROL`) ni borrar el último Administrador. `Permiso.codigo` no editable en `PUT /permisos`.
6. **Usuarios:**
   - Se elimina `POST /usuarios` sin roles (viola la multiplicidad `1..*`). El alta se hace con `auth.service.register` y roles.
   - `PUT /usuarios/:id` acepta `rolIds` y no acepta `personalId`.
   - El alta de personal con usuario se hace en un único request transaccional.
7. **Contraseñas y emails.**
   - Sacar `.trim()` de la contraseña en `B/validations/auth.validation.ts:28-31` y `usuario.validation.ts:14-17` (el login no lo hace) y ajustar `auth.validation.test.ts:60`.
   - `emailSchema` con `toLowerCase()` (`common.validation.ts`), aplicado también en el login.
8. `jwt.verify(token, secret, { algorithms: ['HS256'] })` en `B/middlewares/auth.middleware.ts:34`.
9. Endpoints nuevos de la tabla de permisos: `auth/yo/perfil`, `auth/yo/contrasenia`, `cursadas/:id/cantidad-clases`, `inscripciones/:id/nota-final`, `personal/:id/asignaciones`, y `usuario {id, activo}` en personal con baja transaccional.

## Etapa 2: Backend, reglas, migración, errores y seed
1. **Migración** `npx prisma migrate dev --create-only --name restricciones_unicas` con estas restricciones:
   - `@@unique` en `Inscripcion(estudianteDni, cursadaId)`.
   - `CargaNumerica`, `CargaValorativa` y `CargaIntensificacion` con `(inscripcionId, periodoCargaId)`.
   - `AsistenciaInstitucional(estudianteDni, fecha)`.
   - `InscripcionMesa(mesaId, estudianteDni)`.
   - `Cursada(cursoId, materiaId, cicloLectivoId)`.
   - `Personal.dni @unique`.
   - SQL a mano: `CREATE UNIQUE INDEX ... ON "CicloLectivo"(actual) WHERE actual`.
2. **Reglas en services** (`ConflictoError` y `SolicitudInvalidaError`, mensajes en español):
   - **Cargas:** el tipo coincide con `periodoCarga.tipo`, hoy cae dentro de `fechaIni..fechaFin` y el período es del mismo ciclo que la cursada.
   - **Inscripción:** el estudiante está activo, no es Egresado ni Desertor y tiene matrícula en el ciclo. `Intensifica` si y solo si tiene `cursadaIntensificacionId`, distinta de `cursadaId`.
   - **InscripcionMesa:** cupo (`inscripcionMesa.service.ts:49`), `fechaInscripcion` menor o igual a la fecha de la mesa, `nota` solo si `asistio`.
   - **Cursada:** `materia.nivel === curso.nivel`, aula habilitada, curso y materia activos.
   - **Ciclo actual:** no se puede borrar.
   - **`edad`:** calcularla siempre en el service a partir de `fechaNacimiento` (`estudiante.validation.ts:35-38`, hoy la manda el cliente).
3. **Zod:**
   - Rango 1 a 10 o 0 a 10: `.max(10)` en `cargaNumerica.validation.ts:17-20`, `cargaIntensificacion.validation.ts:16-19`, `inscripcion.validation.ts:32-36` e `inscripcionMesa.validation.ts:19-23`.
   - Fechas y horas: `fechaFin >= fechaIni` en ciclo y período, `horaFin > horaIni` en bloque.
   - Campos anulables con `.nullable().optional()`: `curso.orientacionId`, `bloque.cursadaId`, `inscripcion.cursadaIntensificacionId` y `notaFinal`, `inscripcionMesa.nota`, `calificacion` e `inasistencias`.
   - `idParamSchema` con `.max(2147483647)` (`common.validation.ts:9-14`).
4. **`B/middlewares/error.middleware.ts:41-54`:**
   - `entity.parse.failed` y payload demasiado grande → 400. Hoy responde 500.
   - P2002 con el campo de `meta.target`.
   - P2003 → 400 "Referencia inexistente".
   - `PrismaClientValidationError` → 400.
5. **Seed** (`Backend/prisma/seed.ts`):
   - Hacerlo re-ejecutable con `TRUNCATE ... RESTART IDENTITY CASCADE`.
   - Cargas numéricas en el período 9 (Valorativa) y en el 5 (`:510-516`): no coinciden con el tipo.
   - Valorativas en los períodos 10 y 6, que son Numerica (`:553-566`).
   - El período 5 tiene que ser `Intensificacion` (`:702`).
   - "Intensifica" con `cursadaIntensificacionId === cursadaId` (`:599-600`).
   - Cursada 6: curso de nivel 1 con materia de nivel 3 (`:162`).
   - Cursadas sin bloques: 11, 12, 14 a 21 y 27.
   - Bloques de preceptor asociados a cursadas (8, 11, 15).
   - Edades calculadas, estudiantes de 12 a 18 años.
   - Un solo ciclo `actual`.
   - Que cumpla todas las `@@unique` nuevas.
6. **Domicilio:** sacar `POST` y `DELETE` públicos. `resolverDomicilio` (`estudiante.service.ts:61-70`) compara sin distinguir mayúsculas ni espacios.
7. **Asignación horaria** (`asignacionHoraria.service.ts`): el titular existe y no es suplente, el personal está activo y las fechas del suplente caen dentro de las del titular.

## Etapa 3: Frontend, shell, permisos y pantallas rotas
1. **`tienePermiso`** reemplaza a `tieneRol(...GESTION)` en los botones. Botones visibles hoy para roles que reciben 403:
   - `GestionAulas.tsx:134-146,174-186`
   - `GestionMaterias.tsx:217-229,259-272`
   - `GestionOrientaciones.tsx:130-142,167-179`
   - `GestionCiclosLectivos.tsx:172-186`
   - `GestionCursos.tsx:345-357,411-423`
   - `GestionEstudiantes.tsx:289,296,339,346`
   - `DetalleEstudiante.tsx:370-383`
   - `GestionMesasExamen.tsx:243-257`
   - `InscriptosMesaExamen.tsx` (~260-272)
   - `GestionPeriodosCarga.tsx` (~202-214)
   - `GestionPersonal.tsx:408,415,466,473`
   - `CursadasCurso.tsx:317-332,368-383`
   - `DetalleMatriculadoCurso.tsx:223-229`
   - `InscriptosCursada.tsx:158-175,386-420`
   - `GestionInscripcionesCursada.tsx:272`

   Filtrar por permiso las tarjetas de `Home.tsx:61` y `homeProps.ts`, las páginas índice (Estructura, RecursosHumanos, Seguimiento, Trayectorias, Reportes), "Revisar" (`alertasRegularidad.tsx:53`) y "Gestionar períodos" (`periodosCarga.tsx`). Alinear `F/constants/accesos.ts`.
2. **Mi Perfil** con `/auth/yo` y `/auth/yo/perfil` más el cambio de contraseña. `MiPerfil.tsx:136`: `cursadaId != null`. `:120`: no hacer `.sort()` sobre el estado. GestionPersonal y DetallePersonal sin `/usuarios`.
3. **Asignaciones y alta de personal.** `F/services/asignaciones.ts` usa `PUT /personal/:id/asignaciones`. El alta de personal crea un usuario real con roles: se borra el usuario ficticio con `Math.max+1` (`GestionPersonal.tsx:160-172`, `DetallePersonal.tsx:157-169`).
4. **Hooks de carga de datos:**
   - `useApiFetch`: `useState(path !== null)` para `loading`, `AbortController` y `recargar()`. Corrige el error de lint y el pantallazo de "no encontrado".
   - `useApiFetchMany`: arreglar dependencias y sumarlo al `loading`/`error` (GestionPersonal `:51-53`, DetallePersonal `:73-75`, MiPerfil `:117`, InscriptosCursada `:54`, GestionInscripcionesCursada `:57`).
   - Los contactos de GestionEstudiantes (`:25,74`) entran en el `loading`.
   - Editar queda deshabilitado mientras carga.
5. **Ciclo lectivo:**
   - `F/types/CicloLectivo.ts:19-24`: usar el ciclo marcado `actual` o, si no hay, el que contiene `hoyISO()`.
   - "Marcar como actual" en GestionCiclosLectivos (hoy siempre se crea con `false`, `:55`).
   - `recargar()` en `CicloLectivoContext`.
   - `Login.tsx:39`: el reinicio del ciclo no hace efecto. `AuthContext.tsx:29-32`: el logout debe limpiar `sessionStorage` y las búsquedas y navegar a `/login` sin `state`.
   - Login sin `public/data/ciclosLectivos.json` (borrar el archivo).
   - Sacar "Olvidaste tu contraseña" y "Recordarme" (`Login.tsx:159-164,198-207`).
   - `loginSchema` sin `min(6)`.
6. **Rutas.** Ruta `path="*"` con una página 404 propia en `App.tsx`. Agregar las rutas de Reportes.
7. **Toasts** (`ToastContext.tsx:349-359`): tipos `exito` y `error`, `aria-live`, sin `whitespace-nowrap` y sin el toast "Cancelando...".
8. **Doble envío.** Estado `guardando` en todos los modales. Los guardados de varios pasos (`InscriptosCursada.tsx:301-345`, `GestionInscripcionesCursada.tsx:183-242`, `DetalleEstudiante.tsx:307-342`, `CursadasCurso.tsx:78-151`) actualizan el estado en cada iteración o vuelven a pedir los datos en `finally`.
9. **Cursos.**
   - `useCursoModal.ts:27`: `orientacionId != null ? String(...) : ''`.
   - `GestionCursos.tsx:82-85`: mandar `orientacionId: null` al bajar de nivel.
   - `:438`: filtrar orientaciones activas.

## Etapa 4: Frontend, lógica académica
1. **[CRÍTICO] PasarListaCurso.**
   - Las marcas iniciales (`:133-144`) se arman antes de que lleguen inscripciones, cursadas y ciclos. Además, `:175` usa `!presentes[id]` (undefined da falta) mientras `:320` muestra `?? true`. Resultado: se guarda `FaltaCompleta` a alumnos que se ven presentes.
   - **Arreglo:** armar las marcas recién cuando todo cargó y usar `?? true` en todas las lecturas (incluido el toggle y `:150`).
   - Botón deshabilitado mientras guarda (`:192-230`).
   - La media falta se calcula con la marca de la apertura anterior (`:174-188`).
   - "Editar lista de hoy" permite corregir la primera apertura (`:154-162`).
   - Excluir inactivos, Desertores y Egresados (`:62-67`; también en Matriculados, Totalizadora, Intensificaciones y DetalleMiCurso).
2. **Hook `useMatriculadosDeCurso`.** Hoy el cálculo está duplicado en DetalleMiCurso `:42`, PasarLista `:62`, MatriculadosCurso `:37`, Totalizadora `:81` e Intensificaciones `:99`. Fuente única: `Matricula.cursoId` del ciclo actual, igual que el back.
3. **MisCursos** (`:12,29`): mostrar solo los cursos del alcance del usuario y corregir el texto "todos los cursos del sistema".
4. **% de asistencia.**
   - `DetalleEstudiante.tsx:175`: el cálculo está invertido (hoy muestra % de inasistencia).
   - `PorcentajeAsistencia.tsx`: acotar entre 0 y 100.
   - `F/constants/estadoClases.ts:14-16`: los colores de Media y Completa están invertidos.
   - `cantidadClases` se guarda con el endpoint nuevo.
5. **Fechas.** `new Date().toISOString().slice(0,10)` se corre a UTC. Reemplazar por `hoyISO()` en `DetalleMatriculadoCurso.tsx:99`, `DetalleEstudiante.tsx:163,301`, `GestionInscripcionesCursada.tsx:179`, `GestionPersonal.tsx:139` e `InscriptosMesaExamen.tsx:94`. La edad, con `calcularEdad` (`DetalleEstudiante.tsx:410`).
6. **Totalizadora:** usa `GET /api/reportes/totalizadora/:cursoId`, incluye intensificación (hoy muestra "—", `:65-68`) y nota final, estado e inasistencias, y permite elegir ciclo.
7. **Intensificaciones:** filtrar por el ciclo de la cursada de intensificación (`:80-92`) y usar la materia original como respaldo (`:302`).
8. **Notas.**
   - `F/types/schemas/cargaSchema.ts:15-16`: `calificacion` acepta decimales (es float).
   - Nota final con el endpoint nuevo.
   - Período activo según el tipo de carga (`InscriptosCursada.tsx:84-86`).
9. **Formularios.**
   - `z.email()` en lugar de `EMAIL_REGEX`.
   - `.trim()` en los textos.
   - Número de domicilio mayor que 0 (`estudianteSchema.ts:84-87`).
   - Nota de mesa opcional si no asistió (`inscripcionMesaSchema.ts`, `useInscripcionMesaModal.ts:194`).
   - Fechas de período y mesa dentro del ciclo.
   - En los refine, `{ error }` en lugar de `{ message }`.

## Etapa 5: Reportes
- **Backend:** módulo `reportes` (routes, controller, service y validations), registrado en `B/index.ts`, con `authorize(P.REPORTES.ver)`:
  - `GET /api/reportes/boletin/:dni?cicloLectivoId=`
  - `GET /api/reportes/certificado/:dni`
  - `GET /api/reportes/metricas?cicloLectivoId=` (matrícula por curso, % de aprobación por materia, libres, inasistencias promedio)
  - `GET /api/reportes/totalizadora/:cursoId?cicloLectivoId=`

  Agregar las filas a `matrizPermisos.datos.ts`.
- **Frontend:**
  - Páginas `ReporteBoletines`, `ReporteCertificados` y `ReporteMetricas` en `/reportes-estadisticas/boletines`, `/certificados` y `/metricas` (`F/types/props/reportesProps.ts`).
  - `CertificadoModal.tsx:16-20,57-59` con datos reales (hoy es Lorem ipsum), `window.print()` y estilos `@media print`.
  - Descomentar Reportes en `layoutProps.ts:55-66`.
  - Sin librerías nuevas de gráficos.

## Etapa 6: Pulido de interfaz, accesibilidad y textos
- **Modo oscuro:** `@custom-variant dark (&:where(.dark, .dark *));` en `F/assets/App.css`, tokens `--danger` y `--on-danger`, y `ConfirmEliminar.tsx:45` sin `bg-[#800000]`.
- **Clases que no existen en el tema:** `bg-surface-container-lowest`, `hover:bg-surface-bright`, `text-on-error-container`, `text-body-md`, `font-headline-md`, `font-label-md` y `font-body-sm`. Aparecen en `alertasRegularidad.tsx`, `Login.tsx:121`, `GestionEstudiantes.tsx:228`, `moduleCard.tsx:35` y `seccionCard.tsx:34`.
- **Preferencias:** tema y tamaño de letra se guardan en `localStorage`.
- **`<Buscador/>`** reemplaza los buscadores con estilos en línea en px: GestionEstudiantes `:184-222`, RolesYUsuarios `:146-184`, GestionPersonal `:243`, GestionInscripcionesCursada `:400-437`, `Seleccion*Modal` y los de las páginas académicas.
- **Modales:** `role="dialog"`, `aria-modal`, `aria-labelledby`, Esc y `aria-label` en el botón de cerrar. `aria-label` en todos los botones de solo ícono, en los interruptores de Pasar Lista (`:342-350`) y en el de tema (`topbar.tsx:311`, `sidebar.tsx:208`). Los desplegables, con `aria-expanded` y opciones inertes cuando están cerrados.
- **Layout:**
  - `sidebar.tsx:65`: `md:hidden` pasa a `lg:hidden`.
  - `:71-73`: `inert` cuando está cerrado.
  - `:149-150`: `<ul><div><li>` es inválido.
  - Menú de usuario (`topbar.tsx:328-361`): cerrar al tocar afuera o con Esc.
  - `index.html`: `lang="es"`, favicon en `public/`, fuentes en `<head>`.
- **Home:**
  - `:51`: "Ciclo Lectivo 2026" está escrito a mano.
  - `homeProps.ts`: métricas falsas.
  - Estado de error en lugar de "..." para siempre.
  - `metricaCard.tsx:79`: `xl:grid-cols-3`.
- **Textos.**
  - Voseo unificado: "Administrá" y "Accedé", no "Administra" ni "Accede".
  - Etiquetas con tilde: "Numérica", "Intensificación", "Miércoles", "Sábado", "Períodos", "Métricas" (`periodosCarga.tsx`, `PeriodoCargaModal.tsx:125`, `GestionPeriodosCarga.tsx:191`, `BloqueHorario.ts:20-21`, `seguimientoProps.ts:24`, `reportesProps.ts:22`).
  - Redacción: `Trayectorias.tsx:13` ("inscribir registrar y/o inscribir"), `EstructuraInstitucional.tsx:81`, `GestionCursadas.tsx:91-96`.
  - `ConfirmEliminar`: distinguir baja lógica de borrado definitivo, cambiar el título por defecto "Eliminar Estudiante" y advertir la cascada de notas al desinscribir.
  - Textos falsos: `CursadasCurso.tsx:435`.
- **Código muerto:**
  - `CargaIntensificacionModal.tsx` (mover `CursadaOpcion` a `types/`), `useCargaIntensificacionModal.ts`, `cargaIntensificacionSchema.ts`, `cargaIntensificacionForm.ts` y `cargaIntensificacionFormTypes.ts`.
  - `formVacioCarga`, `useFetch.ts` y su test, `rolesYusuariosProps.ts`, `EstadoSesion` y `TopbarProps.nombreEscuela`.
  - `InscriptosCursada.tsx:49` (`/bloques-horarios`).
- **Otros:**
  - Que el admin no pueda darse de baja a sí mismo (`RolesYUsuarios.tsx:233,276`).
  - Sin pedidos a `/roles/0` (`:32`) ni `/usuarios/0` (`DetallePersonal.tsx:61`, `MiPerfil.tsx:109`).
  - Después de eliminar, navegar al listado en lugar de `navigate(-1)`.
  - El pie de RolesYUsuarios cuenta los filtrados (`:250`).
  - GestionMesasExamen conserva la materia y el docente inactivos (`:66-76`).

## Etapa 7: Infra, documentación y tests
- **Docker:**
  - `Backend/Dockerfile` y `docker-compose.yml`: `prisma generate` y `migrate deploy` y luego `npm start`.
  - No exponer 5555 ni 5432. La DB recibe solo sus variables.
  - En `package.json`: `postinstall: prisma generate` y el script `typecheck`.
  - `.env.example` con la variante para correr desde el host.
- **`Backend/api.http`:** todos los módulos y los endpoints nuevos. Corregir el `POST /estudiantes` (`:663-684`) y `POST /aulas` (`:280`, usa `habilitada`).
- **Comentarios:** en las rutas y en `Backend/CLAUDE.md`, `authenticate` está en `app.ts`, no en `index.ts`.
- **`Dominio.md`**, en "Decisiones de implementación": notas y cargas nullable, edad derivada y restricciones únicas.
- **`Documentacion/06 - Matriz de Permisos/Cambios v1.1.md`.**
- **Tests:**
  - Backend: alcance en create y update, que no aparezca `contrasenia`, reglas de carga, inscripción y mesa, mapeo de errores y matriz con REPORTES.
  - Frontend: `tienePermiso` y sidebar filtrada.

## Fuera de alcance
Helmet y rate limiting (dependencias), paginación, refactor completo a `<Modal/>` y `<Dropdown/>`, y asistencia por apertura (cambia el dominio).

---

## Ejecución sugerida
1. Terminar la Etapa 0 a mano y commitear.
2. Backend en paralelo con `implementador-backend` (worktrees), sin pisar archivos:
   - **BE-A:** auth, usuario, personal, rol, permiso, prisma.ts, asignacionHoraria y `common.validation.ts`.
   - **BE-B:** alcance, cargas ×3, asistencia, inscripcion e inscripcionMesa.
   - **BE-C:** cursada, curso, aula, cicloLectivo, matricula, bloque, periodo, estudiante, domicilio y `error.middleware`.
   - **BE-D:** `schema.prisma`, migración y seed.
3. Frontend en paralelo con `implementador-frontend`:
   - **FE-1:** shell, contexts, layout, Login, Home, índices, Toast, App.css e index.html.
   - **FE-2a:** pantallas de estructura (Aulas, Materias, Orientaciones, Cursos, Ciclos, Períodos, Mesas, InscriptosMesa) y sus modals.
   - **FE-2b:** pantallas de personas (Personal, DetallePersonal, MiPerfil, RolesYUsuarios, asignaciones, Estudiantes, DetalleEstudiante, GestionInscripcionesCursada).
   - **FE-3:** pantallas académicas.
4. Reportes (back y front) después de BE-A.
5. Etapas 6 y 7 al final. `integrador` para los hotspots (`App.tsx`, `B/index.ts`, `roles.ts`, sidebar).
6. Un commit por etapa.

## Verificación
1. **Backend:** `npx prisma generate`, `npx prisma migrate dev`, `npx prisma db seed`, `npx tsc --noEmit` y `npx vitest run`.
2. **Frontend:** `npm run lint` (0 errores), `npx tsc -p tsconfig.app.json` y `npx vitest run`.
3. **Docker:** `docker compose up --build` desde un clon limpio.
4. **Smoke por rol** con `api.http`:
   - Ninguna pantalla habilitada da 403.
   - Sin `contrasenia` en las respuestas.
   - Docente fuera de alcance → 404.
   - Duplicados → 409.
   - Pasar Lista correcto.
   - Los reportes devuelven datos.
5. **Playwright** (`qa-webapp`) solo si el usuario lo pide.
