# Modelo de Dominio — EES N°7

**Fuente de verdad:** el diagrama de clases de Enterprise Architect (paquete `Model / Starter Class Diagram`, diagrama *Starter Class Diagram*). Su exportación está en [`2.1 Modelado de Dominio.png`](./2.1%20Modelado%20de%20Dominio.png).

Este archivo transcribe ese diagrama para que se pueda trabajar sin EA. Si el diagrama cambia, hay que actualizar este archivo y la imagen. Si el código (`Backend/prisma/schema.prisma`, `types`/`validations` del back, `types`/`schemas` del front) no coincide con lo que dice acá, el error está en el código.

La sección [Decisiones de implementación](#decisiones-de-implementación) explica todo lo que el código agrega y que **no** es dominio (ids, claves foráneas, baja lógica, autorización, etc.).

---

## Enumeraciones

| Enum | Valores |
|---|---|
| `TipoAsistencia` | `Asistencia Completa`, `Falta Completa`, `Media Falta` |
| `Turno` | `Maniana`, `Tarde`, `Noche` |
| `TipoInscripcion` | `Normal`, `Recupera`, `Intensifica`, `Oyente` |
| `SituacionRevista` | `Titular`, `Provisional`, `Suplente`, `Titular Interino`, `Servicio Provisorio` |
| `TipoCursada` | `Curricular`, `Extracurricular` |
| `TipoCargo` | `Directivo`, `EMATP`, `Preceptor`, `Profesor`, `Prosecretario`, `Secretario`, `Vicedirectivo`, `Auxiliar` |
| `EstadoInscripcion` | `Aprobada`, `Libre`, `Regular`, `Desaprobado`, `Discontinuo` |
| `EstadoEstudiante` | `Regular`, `Libre`, `Desertor`, `Egresado` |
| `NotaValorativa` | `TEA`, `TEP`, `TED` |
| `TipoCalificacion` | `Numerica`, `Valorativa`, `Intensificacion` |
| `DiaSemana` | `Lunes`, `Martes`, `Miercoles`, `Jueves`, `Viernes`, `Sabado` |
| `Nivel` | `1`, `2`, `3`, `4`, `5`, `6` |

---

## Clases

Tipos: `date` → texto ISO `AAAA-MM-DD`; `time` → texto `HH:mm`; `int`/`float` → número. `/` indica atributo derivado.

| Clase | Atributos |
|---|---|
| **Persona** *(abstracta)* | `nombre`: string, `apellido`: string, `dni`: int, `email`: string, `telefono`: string, `activo`: boolean, `cuil`: string |
| **Estudiante** *(hereda de Persona)* | `estado`: EstadoEstudiante, `fechaNacimiento`: date, `/edad`: int, `libro`: int, `folio`: int, `nacionalidad`: string |
| **Personal** *(hereda de Persona)* | `fechaIngreso`: date |
| **ContactoEmergencia** *(hereda de Persona)* | — |
| **Domicilio** | `calle`: string, `numero`: int |
| **Usuario** | `contrasenia`: string, `activo`: boolean |
| **Rol** | `nombre`: string |
| **CicloLectivo** | `fechaIni`: date, `fechaFin`: date, `actual`: boolean (a lo sumo un ciclo es el actual) |
| **Orientacion** | `nombre`: string |
| **Curso** | `nivel`: Nivel, `nombre`: string, `turno`: Turno |
| **Materia** | `nombre`: string, `nivel`: Nivel |
| **Aula** | `capacidad`: int, `nombre`: string, `habilitada`: boolean |
| **Cursada** | `cantidadClases`: int, `tipo`: TipoCursada |
| **BloqueHorario** | `dia`: DiaSemana, `horaIni`: time, `horaFin`: time |
| **AsignacionHoraria** | `fechaIni`: date, `fechaFin`: date, `situacionRevista`: SituacionRevista, `tipoCargo`: TipoCargo |
| **Matricula** | `fecha`: date |
| **Inscripcion** | `estado`: EstadoInscripcion, `tipo`: TipoInscripcion, `fecha`: date, `notaFinal`: int |
| **PeriodoCarga** | `fechaIni`: date, `fechaFin`: date, `descripcion`: string, `tipo`: TipoCalificacion |
| **CargaNumerica** | `inasistencias`: int, `calificacion`: float |
| **CargaValorativa** | `inasistencias`: int, `calificacion`: NotaValorativa |
| **CargaIntensificacion** | `calificacionFinal`: int |
| **AsistenciaInstitucional** | `fecha`: date, `tipo`: TipoAsistencia, `justificada`: boolean |
| **MesasDeExamen** | `fecha`: date, `cupo`: int, `hora`: time |
| **InscripcionMesa** | `fechaInscripcion`: date, `nota`: int, `asistio`: boolean |

---

## Relaciones

Multiplicidad del lado de cada clase. Los roles van entre paréntesis.

**Personas**
- **Estudiante**, **Personal** y **ContactoEmergencia** heredan de **Persona**.
- **Estudiante** `1` — `1..*` **ContactoEmergencia**: todo estudiante tiene al menos un contacto de emergencia.
- **Estudiante** `1..*` — `1` **Domicilio**: cada estudiante vive en un domicilio, que pueden compartir varios estudiantes (hermanos).
- **Personal** `1` — `0..1` **Usuario**
- **Usuario** `0..*` — `1..*` **Rol**

**Estructura institucional**
- **Curso** `0..*` — `0..1` **Orientacion**
- **Cursada** `0..*` — `1` **Curso**
- **Cursada** `0..*` — `1` **Materia**
- **Cursada** `0..*` — `1` **Aula**
- **CicloLectivo** `1` — `0..*` **Cursada**
- **CicloLectivo** `1` — `0..*` **Matricula**
- **CicloLectivo** `1` — `0..*` **PeriodoCarga**
- **CicloLectivo** `1` — `0..*` **MesasDeExamen**
- **Cursada** `0..1` — `1..*` **BloqueHorario**

**Recursos humanos**
- **Personal** `1` — `0..*` **AsignacionHoraria**
- **AsignacionHoraria** `0..*` — `0..*` **BloqueHorario**: los bloques son opcionales para cualquier cargo. Lo que dicta un Profesor (curso y materia) se deduce de la Cursada de sus bloques.
- **AsignacionHoraria** `0..1` (*preceptor*) — `1..*` **Curso**: cada curso tiene a lo sumo un preceptor.
- **AsignacionHoraria** `0..1` (*titular*) — `0..*` (*suplente*) **AsignacionHoraria**: cobertura de un titular por sus suplentes.

**Trayectoria del estudiante**
- **Estudiante** `1` — `0..*` **Matricula** `0..*` — `1` **Curso**: una matrícula por estudiante en cada ciclo lectivo.
- **Estudiante** `1` — `0..*` **AsistenciaInstitucional**
- **Estudiante** `1` — `0..*` **Inscripcion** `0..*` — `1` **Cursada**
- **Inscripcion** `0..*` — `0..1` **Cursada** (*cursadaIntensificacion*)
- **Inscripcion** `1` — `0..*` **CargaNumerica** / **CargaValorativa** / **CargaIntensificacion**, y cada carga `0..*` — `1` **PeriodoCarga**

**Mesas de examen**
- **Materia** `1` — `0..*` **MesasDeExamen** `0..*` — `1` **Personal**
- **MesasDeExamen** `1` — `0..*` **InscripcionMesa** `0..*` — `1` **Estudiante**

---

## Decisiones de implementación

Son cosas del sistema, no del dominio. Por eso no aparecen en el diagrama.

### Identidad y claves
- Toda tabla tiene un `id` autoincremental. Las asociaciones se guardan como `<rol>Id` (claves foráneas) del lado "muchos". Las relaciones muchos a muchos usan tablas intermedias implícitas de Prisma.
- Las entidades que cuelgan de un **Estudiante** lo referencian por `estudianteDni` (único) y no por `id`: Inscripcion, Matricula, AsistenciaInstitucional, InscripcionMesa y ContactoEmergencia.
- La relación **Estudiante — Domicilio** se guarda en `Estudiante.domicilioId`. Al dar de alta o editar un estudiante, el backend reutiliza el domicilio que tenga la misma calle y número, y así lo comparten los hermanos. Cuando un domicilio queda sin habitantes, se borra.

### Preferencias visuales
- `Usuario` guarda `temaOscuro` (booleano) y `tamanioTexto` (`normal`, `grande`, `extra_grande`) para que el tema y la letra acompañen al usuario y no al navegador. No son del dominio. Se editan con `PUT /api/auth/yo/preferencias`.

### Herencia
- Prisma no tiene herencia: **Estudiante**, **Personal** y **ContactoEmergencia** repiten las columnas de **Persona**, y **Persona** no tiene tabla propia. En TypeScript se modela con `extends Persona`.

### Baja lógica
- `activo` es el atributo que usa el sistema para la baja lógica (`PATCH /:id`). Por eso existe en la base aunque el diagrama no lo tenga: **Curso**, **Materia** y **Orientacion**.
- Donde la baja tiene un significado de dominio, el atributo usa el nombre del dominio: **Aula** `habilitada` (el `PATCH` la deshabilita) y **CicloLectivo** `actual` (el `PATCH` hace que deje de ser el actual; al marcar un ciclo como actual, los demás dejan de serlo).
- La regla `1..*` de **ContactoEmergencia** se aplica sobre los contactos **activos**: el alta de estudiante exige al menos uno, y no se puede dar de baja ni borrar el último.

### Atributos y valores
- `/edad` es derivado, pero se **guarda**. La API no lo recibe: el backend lo calcula siempre a partir de `fechaNacimiento` al dar de alta o editar (`calcularEdad` en `Backend/src/utils/fechas.ts`), y el front lo vuelve a calcular al mostrarlo.
- Las notas y cargas son **anulables**: `CargaNumerica.calificacion` e `inasistencias`, `CargaValorativa.calificacion` e `inasistencias`, `Inscripcion.notaFinal` e `InscripcionMesa.nota` pueden ser `null` (todavía sin cargar). Las numéricas van de 0 a 10; la calificación numérica admite decimales (es `float`).
- `AsignacionHoraria.fechaFin` es opcional en la base: `null` significa que la asignación sigue vigente.
- Los enums con espacios usan `@map` en Prisma (por ejemplo, `TitularInterino @map("Titular Interino")`). `@map` solo cambia el valor guardado en la columna: **la API y el front trabajan con la clave sin espacios** (`TitularInterino`, `AsistenciaCompleta`, …) y el front la muestra con etiquetas legibles (`situacionRevistaLabel`, `tipoAsistenciaLabel`).
- `Nivel` se guarda como `Int` del 1 al 6.

### Matrículas
- Una por estudiante y ciclo lectivo (`@@unique([estudianteDni, cicloLectivoId])`). Las de ciclos anteriores quedan como historial: el front solo crea o actualiza la del ciclo actual, y los listados por curso muestran solo esa.
- El alcance del Preceptor incluye a los estudiantes matriculados en sus cursos durante el ciclo actual.

### Asignaciones horarias
- **Profesor**: no tiene materia ni cursos propios. Lo que dicta (curso y materia) sale de la cursada de sus bloques horarios, que son opcionales; si tiene bloques, todos tienen que ser de cursadas. `alcance.service.ts` acota sus datos por esas cursadas.
- Al editar un personal, sus asignaciones se reemplazan en **un solo pedido transaccional** (`PUT /api/personal/:id/asignaciones`): las que traen id se actualizan en el lugar (así no se pierden las coberturas), las nuevas se crean y las que ya no están se borran.
- Una suplencia (`titularId`) tiene que cubrir a una asignación que no sea a su vez suplente, y sus fechas tienen que caer dentro de las del titular. Solo se asignan cargos a personal activo.
- **Preceptor**: los cursos a cargo se guardan en una tabla intermedia (`cursos` en la asignación, `preceptores` en el curso) para conservar el historial. El service garantiza que en cada curso haya **a lo sumo un preceptor vigente** a la vez; un suplente que cubre al titular no cuenta como un segundo preceptor.
- Cobertura: `titularId` / `titular` / `suplentes`, los mismos nombres que los roles del diagrama.

### Restricciones únicas y reglas validadas por el backend
- Únicas en la base (migración `restricciones_unicas`): `Inscripcion(estudianteDni, cursadaId)`, las tres cargas `(inscripcionId, periodoCargaId)`, `AsistenciaInstitucional(estudianteDni, fecha)`, `InscripcionMesa(mesaId, estudianteDni)`, `Cursada(cursoId, materiaId, cicloLectivoId)`, `Personal.dni` y un índice parcial que garantiza **un único ciclo `actual`**.
- **Cargas**: el período tiene que ser del mismo tipo que la carga y del ciclo de la cursada (en una intensificación, el de la cursada donde se intensifica); al crearla, hoy tiene que estar dentro de las fechas del período. El Docente solo edita con el período abierto (la conducción y el Administrador pueden corregir fuera de término). Los `Oyente` no tienen calificaciones; solo se cargan inscripciones `Regular` o `Libre` de estudiantes activos y con `inasistencias ≤ cantidadClases`.
- **Regularidad de inscripción**: si la asistencia baja del 75% (al guardar cargas o cambiar `cantidadClases`), la inscripción pasa automáticamente a `Libre`; si vuelve a ≥ 75%, vuelve a `Regular` (solo aplica a `Regular` y `Libre`).
- **Nota final y transiciones de inscripción**: `notaFinal` (1–10) exige inscripción `Regular`, no `Oyente`, ≥ 75% de asistencia, ninguna valorativa en `TED`, todas las numéricas ≥ 7 (o carga de intensificación ≥ 4 si es `Intensifica`) y al menos una carga. El backend calcula `Aprobada`/`Desaprobado` según el umbral (7, o 4 en `Intensifica`); el Docente no puede pisar una nota final ya cargada. La baja (`PATCH /inscripciones/:id`) pasa a `Discontinuo` (bloqueada si `Aprobada` o `Desaprobado`), la reincorporación (`PATCH /inscripciones/:id/reincorporar`) vuelve a `Regular`, y el `DELETE` definitivo exige que no tenga cargas ni nota final.
- **Inscripción a cursada**: el estudiante tiene que estar activo, no ser `Egresado` ni `Desertor` y estar matriculado en el ciclo. `Intensifica` si y solo si tiene `cursadaIntensificacionId`, distinta de `cursadaId`. Valida cupo del aula (solo vigentes, sin `Oyente`, `Discontinuo` ni `Aprobada`), máximo 12 inscripciones y 4 intensificaciones por ciclo, sin superposición horaria con otra cursada regular, materia no aprobada previamente, y `Recupera`/`Intensifica` solo con materia pendiente/desaprobada. Al crear, dar de baja o borrar, recalcula la matrícula del curso base en la misma transacción.
- **Mesas de examen e inscripción a mesa**: solo `Egresado` activos que adeuden la materia, máximo 3 previas en la misma fecha de mesa, respeta el cupo, la fecha de inscripción no supera la de la mesa, no se puede dar de baja después de la fecha de la mesa y la nota solo se carga si asistió. Con nota ≥ 4, la inscripción adeudada pasa a `Aprobada` con esa nota final. Al editar una mesa, el cupo no puede quedar por debajo de los inscriptos y un docente no puede estar en dos mesas en la misma fecha y hora.
- **Períodos de carga**: solo se rechaza la superposición de fechas entre períodos del mismo tipo y ciclo.
- **Cursada**: materia del mismo nivel que el curso, curso y materia activos y aula habilitada. `PATCH cantidad-clases` rechaza valores menores a las inasistencias ya cargadas y cursadas de ciclos históricos.
- El ciclo lectivo actual no se puede borrar.

### Estados automáticos del estudiante
- El cliente no envía `estado` al crear ni al editar un estudiante: el backend lo calcula automáticamente con prioridad `Egresado > Desertor > Libre > Regular`.
  - **Libre**: más de 28 faltas institucionales no justificadas en el ciclo actual (`FaltaCompleta` = 1, `MediaFalta` = 0,5); vuelve solo a `Regular` si baja a ≤ 28.
  - **Egresado**: estuvo matriculado en 6° año en un ciclo ya cerrado (definitivo; el certificado indica `adeudaMaterias`).
  - **Desertor**: estuvo matriculado en el ciclo anterior, no tiene matrícula en el actual y no egresó; vuelve a `Regular` al matricularse en el ciclo actual.
- Se recalcula al guardar/borrar asistencias institucionales, al crear/editar/borrar matrículas, al marcar un ciclo como actual y al arrancar la API.
- Al dar de baja lógica a un estudiante (`PATCH /estudiantes/:id`), sus inscripciones `Regular` y `Libre` pasan a `Discontinuo` en la misma transacción.

### Fuera del dominio: autorización
- **Permiso** y la relación **Rol — Permiso** son restricciones de rutas y de lo que se muestra en pantalla, no conceptos del dominio. Están en `Backend/src/constants/permisos.ts` y `roles.ts` y en la tabla `Permiso`. Ver `Documentacion/06 - Matriz de Permisos`.

### Fuera del dominio: envío de correo
- `MailJob` (cola de envíos), `MailProviderUsage` (cupo diario por proveedor) y `MailSuppression` (direcciones a las que no se envía más), con los enums `MailJobStatus` y `MailSuppressionReason`, son infraestructura técnica, no conceptos del dominio. No se relacionan con ninguna entidad.
- `PasswordResetToken` (recuperación de contraseña, con relación a `Usuario`) y `EnvioReporte` / `EnvioReporteDestinatario` (trazabilidad de los reportes enviados a contactos de emergencia) también son infraestructura. `Usuario.contraseniaCambiadaEn` sirve para cerrar las sesiones anteriores a un cambio de contraseña y no se expone por la API.
