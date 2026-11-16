# Notas de parche — planificación

> Documento de traspaso entre sesiones. Cualquier sesión nueva debe leerlo antes de seguir y marcar el estado de cada PN al terminar cada etapa.

## Estado

| Etapa | Estado |
|---|---|
| 1 — Interfaz | PN-01 a PN-05 hechos. Salvedad PN-04: siguen con su propio markup las tarjetas con estados especiales (mesas, períodos, pasar lista, intensificaciones y los dos modales de selección). |
| 2 — Reglas de inscripción y notas | PN-06 a PN-17 hechos (back y front). Salvedades: en PN-16 no se descuenta el cupo de intensificación dentro del lote (el cupo del aula sí cuenta solo vigentes y excluye oyentes); `recalcularMatricula` excluye las inscripciones Discontinuas. |
| 3 — Estados del estudiante | PN-18 a PN-20 hechos (back y front). Salvedades: Egresado es definitivo (no se recalcula hacia atrás, así no se pisan los egresados del seed); la baja del estudiante pasa a Discontinuo sus inscripciones Regular **y Libre**. |
| 4 — Mesas y períodos | hecho (PN-21 a PN-23 back y front) |
| 5 — Acciones faltantes | hecho (PN-24 a PN-30) |
| 6 — Tests y documentación | hecho (matriz de permisos con preferencias, tests DB de regularidad y estados, tests front de oyente/nota final, `Dominio.md` y `api.http`; `Plan Entrega Final.md` no existe en el repo) |

### Traspaso (para quien siga con las etapas 4 a 6)

- Las etapas 1 a 3 están en la rama `fix/notas-de-parche`, con tests y checks en verde (back: `tsc`, `vitest`, `test:db`; front: lint, `tsc`, `vitest`).
- Ya existen y conviene reutilizar: `constants/reglasAcademicas.ts` (incluye `NOTA_APROBACION_MESA = 4`), `rendimiento.service.ts`, `estadoEstudiante.service.ts` (con `materiasAdeudadas(dni)`, pensada para PN-21) y, en el front, `Desplegable`/`Combobox`, `TarjetaMobile` y `AccionesInscripcion`.
- Etapa 6, lo que falta documentar por lo ya hecho: reglas nuevas y estados automáticos en `Dominio.md` (las preferencias ya están), endpoints nuevos en `api.http` (nota final, baja y reincorporación ya están; faltan los de las etapas 4 y 5), sección "Notas de parche" en el plan de entrega, y tests con DB para regularidad y estados contra el seed.
- Pendiente de revisar con el equipo: la regla "Recupera/Intensifica exige materia pendiente" (HU-050) y que Egresado sea definitivo.

## Contexto

Pasaste 5 notas de parche (marcadas con ★). Hay de dos tipos: **interfaz** (desplegables cortados, tarjetas mobile desparejas, preferencias visuales) y **reglas académicas** que el sistema no cumple (oyentes, regularidad, nota final, baja de inscripciones). Revisé todo el sistema buscando problemas de esa misma familia, y lo contrasté con `Documentacion/01 - Analisis Inicial/2.3 Reglas de Negocio.docx` (RN-xx), las Historias de Usuario (HU-xxx) y los diagramas de estados de Estudiante e Inscripción. Encontré unas 35 notas más.

Abajo está cada nota con el problema concreto y la solución. Ya incorpora tus respuestas a las preguntas.

**Rama:** `fix/notas-de-parche`, creada desde `feat/entrega-final-fases` (o desde `main` si ya mergeaste el PR). Hago un commit por etapa, sin co-autoría y sin push.

## Decisiones tomadas

| Tema | Decisión |
|---|---|
| Regularidad (RN-11) | Si la inscripción baja del 75% de asistencia, pasa a **Libre automáticamente**. Si vuelve a ≥ 75%, vuelve a Regular. Solo aplica a inscripciones Regular o Libre. |
| Nota final | Exige ≥ 75% de asistencia, ninguna valorativa en TED y todas las numéricas del ciclo ≥ 7 (≥ 4 si es Intensifica). Si no tiene cargas, no se permite. |
| Umbral de aprobación | 7 (RN-05), o 4 si es Intensifica (RN-13). El estado (Aprobada/Desaprobado) lo calcula el back; el cliente ya no lo envía. |
| Desinscribir | La conducción da de baja con **estado Discontinuo** (HU-053), bloqueado si la inscripción está Aprobada o Desaprobada. El Administrador además puede borrarla definitivamente si no tiene notas. |
| Estados del estudiante | Todos automáticos:<br>• **Libre** con más de 28 faltas institucionales en el ciclo actual (falta = 1, media falta = 0,5, justificadas no cuentan); vuelve solo a Regular.<br>• **Egresado** al cerrarse el ciclo en que estuvo matriculado en 6° año (puede adeudar materias).<br>• **Desertor** si estuvo matriculado en el ciclo anterior, no tiene matrícula en el actual y no egresó; vuelve a Regular si se lo matricula. |
| Preferencias visuales | Se guardan en el usuario. Al cerrar sesión, la pantalla vuelve a tema claro y letra normal. |
| Alcance | Todas las notas, por prioridad. Primero las tuyas y las críticas. |

**Supuestos que aplico (avisame si alguno no va):**
- **S1.** Las `inasistencias` de cada carga son las **de ese período**. Las de la cursada son la **suma** de todos sus períodos. Hoy el front toma solo el último período como acumulado, y lo hace de tres formas distintas.
- **S2.** En una mesa, una nota **≥ 4** aprueba la materia adeudada (como ya muestra la UI). La inscripción adeudada pasa a Aprobada, con esa nota como nota final.
- **S3.** El Docente edita sus cargas solo con el período abierto. La conducción y el Administrador pueden corregirlas fuera de término.

---

## Etapa 1 — Interfaz

**PN-01 ★ Preferencias visuales por usuario.**
- **Problema:** el tema y el tamaño de letra viven en `localStorage` (`TemaContext.tsx`, `TamanioTextoContext.tsx`, script de `index.html`). El siguiente usuario del navegador hereda los del anterior.
- **Back:**
  - Agrego a `Usuario` los campos `temaOscuro Boolean @default(false)` y `tamanioTexto` (enum `TamanioTexto` = normal/grande/extra_grande, con `@map("extra-grande")`). La migración es `20261116000000_preferencias_usuario` (se crea con `migrate diff` + `deploy`).
  - `aUsuarioPublico()` (`auth.service.ts`) suma `preferencias`, así vienen en el login y en `/auth/yo`.
  - Endpoint nuevo `PUT /api/auth/yo/preferencias` para cualquier usuario autenticado, con schema estricto.
- **Front:**
  - Los contexts exponen `aplicarTema(bool)` y `aplicarTamanio(valor)`, y siguen usando `localStorage` como caché previa al pintado.
  - Al cambiar el tema o la letra se hace el PUT.
  - `AuthContext` aplica las preferencias del usuario en `login()` y al rehidratar la sesión. En `logout()` y cuando la sesión expira, vuelve a claro y normal.
- **Dominio:** los campos no son del dominio; los anoto en "Decisiones de implementación" de `Dominio.md`.

**PN-02 ★ Desplegables cortados en los formularios de materia y curso, más el scroll.**
- **Causa:**
  - La lista es `absolute` dentro del cuerpo del modal, que es `overflow-y-auto` y lo recorta (`MateriaModal.tsx:72`, `CursoModal.tsx:98`).
  - Encima, la lista cerrada solo se oculta con `invisible`, así que sigue ocupando lugar y agrega scroll de más.
- **Solución:** un componente compartido `components/elements/Desplegable.tsx`.
  - Reutiliza el patrón que ya funciona en `InscriptosCursada.tsx:200-206` y `DetalleEstudianteMiCurso.tsx:60-63`: `createPortal` a `body` con `position: fixed` calculada desde el botón.
  - Sube o baja la lista según el espacio disponible, la limita a `max-h` con su propio scroll y la desmonta cuando está cerrada.
  - Se cierra al tocar afuera, con Esc o al hacer scroll del modal.
  - Incluye `aria-expanded` y `role="listbox"`, que quedó pendiente de la Etapa 6 anterior.
  - Variantes: simple, con buscador (combobox) y múltiple.

**PN-03 El mismo recorte en todos los demás modales con desplegable.**
- **Archivos:** `CursadaModal` (materia, aula, tipo, día), `PeriodoCargaModal`, `MesaExamenModal`, `InscripcionMesaModal`, `PersonalModal` (`DropdownCampo`, `ComboBoxOpciones`, `ComboBoxMultiple`), `SelectTipoInscripcion` y `ComboboxCursadaIntensificacion` (usados en `SeleccionEstudianteInscripcionModal` y `SeleccionCursadaInscripcionModal`, donde la tabla los recorta dos veces).
- **Solución:** todos pasan a usar `Desplegable` y se borran las copias locales.

**PN-04 ★ Tarjetas mobile desparejas (Gestión de Cursos y el resto).**
- **Causa:**
  - Algunas tarjetas ponen la info y las acciones en una fila con `flex-wrap` y acciones `shrink-0`. Si la fila no entra, las acciones saltan de línea según el largo del texto (`GestionCursos.tsx:390-401`, `GestionMaterias:259`, `GestionAulas:176`, `GestionOrientaciones:172`, `MisCursos:127`).
  - En las tarjetas apiladas, a la info le falta `min-w-0` y los `gap` y el hover varían.
- **Solución:** un único patrón en todas las vistas mobile, con la info arriba (`min-w-0`, textos truncables) y las acciones en su propia fila abajo (`flex justify-end gap-xs`), mismo padding, gap y hover.
  - Lo encapsulo en un componente chico `TarjetaMobile` (props `info` y `acciones`) para que no se vuelva a desalinear.
  - Lo aplico en todas las páginas con `lg:hidden`.

**PN-05 Otros problemas visuales de la misma familia.**
- `UsuarioModal` y `SeleccionCursadaIntensificacionModal` no tienen `max-h` ni scroll en el cuerpo.
- La tabla de `InscriptosCursada.tsx:634` no tiene `overflow-x-auto`.
- `PersonalModal` usa `grid-cols-2` sin versión de una columna para mobile.
- `SelectTipoInscripcion` tiene un ancho fijo `w-44` que desborda.
- Hay clases `overflow-hidden` y `overflow-y-auto` juntas en el mismo elemento (`CursadaModal:75`, `GestionCursadas:126`, `Intensificaciones:158`).
- Los filtros de `GestionCursos` y `GestionMaterias` no tienen `max-h`.

## Etapa 2 — Reglas de inscripción y de notas (back + front)

**Base común:** constantes en `Backend/src/constants/reglasAcademicas.ts` (`UMBRAL_ASISTENCIA = 75`, `NOTA_APROBACION = 7`, `NOTA_APROBACION_INTENSIFICA = 4`, `LIMITE_FALTAS_INSTITUCIONALES = 28`). Un servicio `rendimiento.service.ts` calcula la asistencia y las condiciones de aprobación de una inscripción en un solo lugar.
- El front usa una única función equivalente: `porcentajeAsistenciaInscripcion` en `types/Inscripcion.ts`. Reemplaza los tres cálculos distintos de `InscriptosCursada`, `GestionInscripcionesCursada` y `DetalleEstudiante`.
- Los reportes (totalizadora y boletín) exponen el % que calcula el back.

**PN-06 ★ Los oyentes no deben tener calificaciones (HU-051).**
- **Back:** `validarCarga` (`cargaReglas.service.ts`) rechaza cargas para inscripciones `Oyente`, y la nota final también (`PATCH nota-final` y `PUT`).
- **Front:** en `InscriptosCursada` la fila del oyente muestra "Oyente: sin calificación" en lugar de los campos. Tampoco se ofrece la nota final en `DetalleInscripcionModal` ni en Gestión de Inscripciones.

**PN-07 ★ Subir inasistencias no desregulariza (RN-11 y diagrama de Inscripción).**
- **Back:** `recalcularRegularidad(inscripcionId)` se ejecuta después de crear o editar cualquier carga y después de cambiar la cantidad de clases. Con < 75% la inscripción pasa a Libre; con ≥ 75% vuelve a Regular. Solo toca inscripciones Regular o Libre.
- **Front:** después de guardar, se vuelve a pedir el estado y se muestra; aparece un aviso cuando alguien queda Libre.

**PN-08 ★ Nota final sin asistencia ni notas suficientes (HU-052).**
- **Back:** antes de guardar, ambos caminos (`PATCH /inscripciones/:id/nota-final` y `PUT /inscripciones/:id` con `notaFinal`) validan:
  - la inscripción está Regular;
  - no es Oyente;
  - tiene ≥ 75% de asistencia;
  - ninguna valorativa en TED;
  - todas las numéricas del ciclo ≥ 7, o la carga de intensificación ≥ 4 si es Intensifica;
  - hay al menos una carga.
  - Si algo no se cumple, responde 409 con el motivo concreto.
- **Front:** el campo de nota final queda deshabilitado y muestra el motivo.

**PN-09 Umbral de aprobación según el tipo, calculado en el back.**
- **Problema:** hoy `umbralAprobacionNotaFinal` (`Frontend/src/types/Inscripcion.ts:41-53`) depende del mes (4 en dic/ene/feb, 7 el resto). Además el back guarda el `estado` que manda el cliente (`inscripcion.service.ts:169`), así que se puede mandar nota 2 con estado Aprobada.
- **Solución:** el back calcula el estado con el umbral según el tipo (RN-05 y RN-13), y se borra el parámetro `estado` de `notaFinalSchema`.
- **Otros arreglos:**
  - El rango queda 1–10 en back y front (hoy el back acepta 0).
  - Corrijo los comentarios que dicen que `null` no se acepta.
  - El back impide que el Docente pise una nota final ya cargada (hoy solo lo frena la UI).

**PN-10 Cargas para inscripciones que no corresponden.**
- **Problema:** hoy se aceptan cargas para inscripciones Discontinuo, Aprobada o Desaprobado, y para estudiantes inactivos o egresados.
- **Solución:** `validarCarga` exige que la inscripción esté Regular o Libre y que el estudiante esté activo.

**PN-11 Edición de cargas fuera del período (S3).**
- **Problema:** hoy, si al editar no cambia la inscripción ni el período, no se valida nada (`cargaNumerica.service.ts:83`).
- **Solución:** el Docente solo edita con el período abierto. El Administrador y la conducción pueden corregir fuera de término; el controller le pasa al service el permiso de corrección.

**PN-12 Inasistencias y cantidad de clases.**
- El back valida que `inasistencias ≤ cantidadClases` (hoy solo lo valida el front, en `cargaSchema.ts:34-37`).
- `PATCH cantidad-clases` (`cursada.service.ts:119`) rechaza valores menores a las inasistencias ya cargadas, y no se puede usar en cursadas de ciclos históricos (tampoco en `InscriptosCursada.tsx:598-607`).

**PN-13 ★ No se puede eliminar una inscripción desde Gestión de Inscripciones de la cursada.**
- **Problema:** `GestionInscripcionesCursada.tsx:474-483` y `:518-525` solo tienen la acción "Ver detalle".
- **Solución:**
  - Acción **"Dar de baja"**: `PATCH /inscripciones/:id`, que exige `INSCRIPCIONES.editar` (es la convención de baja lógica del proyecto). Pasa la inscripción a **Discontinuo** y se bloquea si está Aprobada o Desaprobada.
  - Acción **"Eliminar definitivamente"**, solo para el Administrador (`INSCRIPCIONES.eliminar`) y solo si no tiene cargas ni nota final; el back lo valida.
  - Las mismas acciones van en `DetalleEstudiante` (hoy su lista de inscripciones no tiene acciones) y en `DetalleMatriculadoCurso` (hoy borra sin chequear el ciclo, con lo que se borran notas de ciclos históricos).

**PN-14 Reincorporar una inscripción (HU-055).** Agrego la acción "Reincorporar" (Discontinuo → Regular) en las mismas pantallas, con el mismo permiso.

**PN-15 Transiciones de estado sin validar.**
- **Problema:** hoy `PUT /inscripciones` acepta cualquier cambio de estado, incluso Aprobada → Regular (`inscripcion.service.ts:141-159`).
- **Solución:**
  - El back aplica las transiciones del diagrama de Inscripción. El estado ya no se edita libremente por PUT: cambia por las acciones (baja, reincorporar, nota final, regularidad automática).
  - El back valida también `cursadaId` y `estudianteDni` al editar.

**PN-16 Reglas de inscripción que hoy solo valida el front (`evaluarElegibilidadCursada`).**
- **Las que pasan al back:** cupo (RN-07), máximo 12 por ciclo (RN-02), máximo 4 intensificaciones (RN-01), horarios superpuestos (RN-03), materia ya aprobada y que Intensifica/Recupera exijan una materia pendiente o desaprobada (HU-050).
- **Front:**
  - el cupo cuenta solo las inscripciones vigentes (no Oyente, Discontinuo ni Aprobada);
  - el cupo de intensificaciones se descuenta dentro del mismo lote;
  - la cursada de intensificación no se ofrece a sí misma;
  - una superposición de horario bloquea la inscripción en lugar de convertirla en Oyente (HU-051).

**PN-17 La matrícula se mantiene solo desde el front.**
- **Problema:** la matrícula se recalcula desde `GestionInscripcionesCursada.tsx:218-249` y `DetalleMatriculadoCurso.tsx:75-112`.
- **Solución:** el back recalcula el curso base (RN-14) al crear, dar de baja o borrar inscripciones (`recalcularMatricula`), en la misma transacción. El front deja de hacerlo en varios pasos.

## Etapa 3 — Estados del estudiante automáticos

**PN-18 Ningún estado del estudiante cambia hoy (diagrama de Estudiante, RN-15).**
- **Problema:** ninguna pantalla cambia el estado y `GestionEstudiantes.tsx:121` crea siempre con `Regular`. Por eso nadie puede llegar a una mesa (solo admiten Egresados) y las alertas de libres y las métricas usan un valor que nadie actualiza.
- **Servicio nuevo:** `estadoEstudiante.service.ts` con `recalcularEstado(dni)`. Prioridad: Egresado > Desertor > Libre > Regular.
  - **Libre:** más de 28 faltas en el ciclo actual (falta = 1, media falta = 0,5, justificadas no cuentan); vuelve solo a Regular.
  - **Egresado:** estuvo matriculado en 6° año en un ciclo ya cerrado.
  - **Desertor:** estuvo matriculado en el ciclo anterior, no tiene matrícula en el actual y no egresó.
- **Cuándo se recalcula:**
  - al guardar o borrar asistencias institucionales (para ese estudiante);
  - al crear, editar o borrar matrículas;
  - al marcar un ciclo como actual (recalcula todos);
  - al arrancar la API (todos), para tomar los ciclos que cerraron por fecha.
- **Formularios:** el estado deja de venir del cliente en el alta y la edición; el formulario lo muestra solo como lectura.

**PN-19 La baja de un estudiante no afecta sus inscripciones (HU-010).**
- **Problema:** `PATCH /estudiantes/:id` (`estudiante.service.ts:195`) solo pone `activo = false`.
- **Solución:** sus inscripciones Regular pasan a Discontinuo en la misma transacción. El diálogo de confirmación avisa cuántas inscripciones vigentes tiene.

**PN-20 Egreso con materias pendientes (RN-06).** El certificado y la constancia indican si el egresado adeuda materias. El back marca `adeudaMaterias` en `/reportes/certificado`.

## Etapa 4 — Mesas de examen y períodos

**PN-21 Reglas de inscripción a mesa que no valida el back** (`inscripcionMesa.service.ts`).
- **Las que agrego al back:**
  - solo egresados activos (RN-09; hoy solo lo filtra el front);
  - el egresado tiene que adeudar esa materia (HU-062);
  - máximo 3 materias previas en la misma fecha de mesa (RN-16);
  - no se puede dar de baja después de la fecha de la mesa (HU-063).
- **Nota de mesa (S2):** con nota ≥ 4, la materia adeudada pasa a Aprobada.

**PN-22 Mesas: cupo y docente.**
- Al editar una mesa, el cupo no puede quedar por debajo de los inscriptos (hoy sí, `useMesaExamenModal.ts:52-80`); lo valida front y back.
- El docente no puede estar en dos mesas con la misma fecha y hora (RN-04; hoy `esDocenteDisponible` en `GestionMesasExamen.tsx:43` ignora la fecha).

**PN-23 No se puede crear un período de Intensificación durante un bimestre.**
- **Problema:** `usePeriodoCargaModal.ts:71-77` rechaza cualquier superposición de períodos, aunque `InscriptosCursada` espera que convivan.
- **Solución:** solo se rechaza la superposición entre períodos del mismo tipo, en front y back.

## Etapa 5 — Acciones faltantes y consistencia de pantallas

**PN-24 "Guardar cambios" sin cambios.** En `InscriptosCursada` el botón está siempre habilitado y muestra el aviso de éxito sin haber guardado nada. Queda deshabilitado si no hubo cambios.

**PN-25 Eliminar cursadas con inscripciones.**
- "Eliminar cursada" queda deshabilitado, con explicación, si la cursada tiene inscripciones (hoy el usuario recibe un error del back).
- Si falla a mitad de camino, se vuelven a pedir los datos (`CursadasCurso.tsx:161-176`).

**PN-26 No se puede reactivar lo dado de baja.**
- **Problema:** cursos, materias, estudiantes, personal y usuarios dados de baja desaparecen de la lista, y el diálogo dice "no se puede deshacer".
- **Solución:**
  - filtro "Activos / Inactivos" y acción **"Reactivar"** (PUT con `activo: true`, o `habilitada` en aulas);
  - "Dar de baja" se oculta en los que ya están inactivos (`GestionPersonal.tsx:372`, `DetallePersonal.tsx:204`);
  - el texto del diálogo se corrige.

**PN-27 Usuarios.**
- No se pueden cambiar los roles de un usuario existente. `UsuarioModal` pasa a tener un selector de roles (`PUT /usuarios/:id` con `rolIds`, que ya existe).
- No se puede crear la cuenta de un personal que no tiene: agrego "Crear cuenta" en `DetallePersonal` y en Roles y Usuarios (`POST /auth/register`).
- La tabla suma una columna de roles.
- Los botones se habilitan por permiso (`RolesYUsuarios.tsx:181,190`).

**PN-28 Mi Perfil.** Al cambiar el email, se actualiza también la identidad de la sesión (hoy queda el email viejo hasta recargar).

**PN-29 Pasar Lista con guardado parcial.**
- **Problema:** si una fila falla a mitad del guardado, el reintento vuelve a crear las ya guardadas y choca con la restricción única (`PasarListaCurso.tsx:212-237`).
- **Solución:** el estado se actualiza con lo ya guardado (`finally`), igual que en las otras pantallas.

**PN-30 Asistencia de días pasados.**
- En `DetalleEstudianteMiCurso` no se puede registrar la asistencia de un día pasado sin registro (`:283-285`); agrego esa acción.
- Los controles de edición pasan a depender del permiso.

## Etapa 6 — Tests y documentación

- **Back:**
  - unitarios de cada regla (oyente, regularidad, nota final, transiciones, reglas de inscripción, estados del estudiante, mesas, períodos, preferencias);
  - filas nuevas en la matriz de permisos (`PUT /auth/yo/preferencias`, baja y reincorporación por `PATCH`);
  - `*.db.test.ts` para regularidad y estados contra el seed.
- **Front:**
  - `Desplegable` (portal, que no se recorte, teclado);
  - `TarjetaMobile`;
  - aplicación de preferencias en el login y el logout;
  - nota final deshabilitada con motivo;
  - oyentes sin campos de nota.
- **Docs:**
  - `Dominio.md`: reglas nuevas, estados automáticos y preferencias como decisión de implementación;
  - `api.http`: endpoints y reglas nuevas;
  - `Plan Entrega Final.md`: nueva sección "Notas de parche" con el estado de cada PN.

## Archivos centrales

- **Back:**
  - `services/cargaReglas.service.ts`, `inscripcion.service.ts`, `inscripcionMesa.service.ts`, `asistenciaInstitucional.service.ts`, `matricula.service.ts`, `estudiante.service.ts`, `cursada.service.ts`, `periodoCarga.service.ts`, `mesasDeExamen.service.ts`, `auth.service.ts`, `reportes.service.ts`;
  - nuevos: `services/rendimiento.service.ts`, `services/estadoEstudiante.service.ts` y `constants/reglasAcademicas.ts`;
  - `validations/inscripcion.validation.ts`, `prisma/schema.prisma` y la migración.
- **Front:**
  - nuevos: `components/elements/Desplegable.tsx` y `TarjetaMobile.tsx`;
  - todos los modales con desplegable;
  - `pages/InscriptosCursada.tsx`, `GestionInscripcionesCursada.tsx`, `DetalleEstudiante.tsx`, `DetalleMatriculadoCurso.tsx`, `GestionCursos.tsx` y las demás vistas mobile;
  - `types/Inscripcion.ts`, `context/TemaContext.tsx`, `TamanioTextoContext.tsx` y `AuthContext.tsx`.

## Verificación

1. **Back:** `npx prisma generate`, migración con `migrate deploy`, `npx tsc --noEmit`, `npx vitest run` y `npm run test:db` con el seed.
2. **Front:** `npm run lint`, `npx tsc -p tsconfig.app.json` y `npx vitest run`.
3. **Docker:** `docker compose up --build` y luego `docker compose exec api npx prisma db seed`.
4. **Recorrido manual por rol** (no uso Playwright salvo que lo pidas):
   - abrir los desplegables de materia, curso, cursada, personal y mesa al final del formulario;
   - en mobile, Gestión de Cursos y el resto de las listas;
   - cambiar tema y letra con dos usuarios en el mismo navegador;
   - cargar inasistencias hasta bajar del 75% y ver la inscripción pasar a Libre;
   - intentar una nota final sin requisitos;
   - con un oyente, ver que no hay campos de nota;
   - dar de baja y reincorporar una inscripción desde Gestión de Inscripciones;
   - superar las 28 faltas institucionales y ver el estudiante Libre;
   - marcar un ciclo nuevo como actual y ver egresados y desertores.
