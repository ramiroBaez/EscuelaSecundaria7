# Sistema de Información para la administración de la Escuela de Educación Secundaria N7

## Descripcion

El proyecto tiene como objetivo el desarrollo de un sistema de información destinado a centralizar la gestión de las trayectorias educativas de los estudiantes de la Escuela de Educación Secundaria N°7 de Berazategui, en el marco del régimen académico vigente a partir del año 2025.

## Usuarios

| Rol | Email | Contraseña |
| :--- | :--- | :--- |
| Administrador | `adiaz@ees7.edu.ar` | `adiaz2026` |
| Preceptor | `cgomez@ees7.edu.ar` | `cgomez2026` |
| Secretario + Vicedirectivo | `mrodriguez@ees7.edu.ar` | `mrodriguez2026` |
| Docente | `lfernandez@ees7.edu.ar` | `lfernandez2026` |
| Docente + Preceptor | `spaz@ees7.edu.ar` | `spaz2026` |

## Arquitectura de software

El sistema se organiza como una **SPA (Single Page Application)** que consume una **API REST**, con una base de datos relacional propia. Es un monorepo con dos proyectos independientes (`Frontend/` y `Backend/`), orquestables en conjunto con Docker Compose.

```
Frontend (React SPA)  ── HTTP/JSON (fetch + JWT) ──▶  Backend (API REST Express)  ──▶  PostgreSQL
```

### Backend: arquitectura en capas

El API sigue una arquitectura en capas, con una carpeta por responsabilidad y un módulo por entidad del dominio (`routes` / `controllers` / `services` / `validations`):

```
Request → routes → middlewares (authenticate, authorize, validate) → controllers → services → Prisma → PostgreSQL
```

- **Routes**: declaran los endpoints de cada recurso y qué permiso exige cada uno.
- **Middlewares**: `authenticate` (valida el JWT y cuelga el usuario en `req.usuario`), `authorize` (chequea el permiso requerido) y `validate` (valida el body con Zod) antes de llegar al controller.
- **Controllers**: orquestan la request/response; no tienen lógica de negocio.
- **Services**: concentran la lógica de negocio y el acceso a datos vía Prisma.
- **Errors**: excepciones tipadas (`UnauthorizedError` 401, `ForbiddenError` 403, etc.) resueltas por un middleware de errores central.

**Autenticación y autorización**: login con JWT (payload mínimo: solo identifica al usuario) + contraseñas hasheadas con Bcrypt. Los roles y permisos se resuelven contra la base en cada request, así un cambio de rol o la baja de un usuario aplican de inmediato sin esperar a que venza el token. La autorización combina dos niveles:
- **Por permiso** (RBAC): cada rol tiene asignado un conjunto de códigos de permiso (`PERMISOS_POR_ROL`), verificados por `authorize` en cada ruta.
- **Por fila** (alcance): para roles como Preceptor o Docente, `alcance.service.ts` acota además los datos a sus propios cursos/cursadas.

### Frontend: SPA basada en componentes

Organizado por responsabilidad (`pages`, `components/{cards,elements,layout,modals}`, `context`, `hooks`, `services`, `types`, `constants`), con:

- **Ruteo protegido**: `react-router-dom` con rutas anidadas y una Layout Route (`PrivateRoute`) que resuelve, en un solo lugar, la rehidratación de sesión, el redirect a `/login` (401) y a una vista sin-permiso (403).
- **Estado global vía Context API**: sesión (`AuthContext`), tema, tamaño de letra, búsqueda y ciclo lectivo activo, cada uno con su propio hook (`useAuth`, `useTema`, etc.).
- **Autorización en la UI por rol** (`tieneRol`), como defensa en profundidad adicional a la que ya impone el backend: oculta secciones del menú y acciones según el rol del usuario logueado.
- **Formularios**: `react-hook-form` + `zod` (vía `@hookform/resolvers`), con el schema de validación como fuente de verdad del tipado del formulario.
- **Cliente HTTP propio** (`services/api.ts`): agrega el `Authorization: Bearer`, tipa los errores (`ApiError`) y desacopla la reacción a una sesión vencida (evento `sesion-expirada`) del resto de la app.

## Tecnologías utilizadas

### Backend
- **Node.js** + **TypeScript**
- **Express 5** — framework HTTP / enrutamiento de la API REST
- **Prisma ORM 7** (`@prisma/client` + `@prisma/adapter-pg`, driver adapter sobre `pg`) — acceso a datos y migraciones
- **Zod** — validación de esquemas (body de las requests y variables de entorno)
- **JSON Web Token** (`jsonwebtoken`) — autenticación basada en tokens
- **Bcrypt** — hashing de contraseñas
- **CORS**
- **tsx** — ejecución de TypeScript en desarrollo

### Frontend
- **React 19** + **TypeScript**
- **Vite 8** — bundler y dev server
- **React Router DOM 7** — ruteo de la SPA con rutas protegidas por sesión y por rol
- **Tailwind CSS 4** — estilos
- **React Hook Form** + **Zod** (`@hookform/resolvers`) — formularios y su validación
- **Material Symbols** — iconografía
- **ESLint** — linting

### Base de datos
- **PostgreSQL 16** como DBMS, provisto vía contenedor Docker (`postgres:16-alpine`)
- **Prisma** como ORM: modela el esquema en `Backend/prisma/schema.prisma` y gestiona las migraciones

### Infraestructura / DevOps
- **Docker Compose**: levanta el servicio `api` (Backend) y el servicio `db` (PostgreSQL), con healthcheck de la base y volumen persistente

### Cómo levantarlo

1. Copiar `Backend/.env.example` a `Backend/.env` y completar las credenciales y el `JWT_SECRET`.
2. `docker compose up --build`. La API aplica sola las migraciones pendientes (`prisma migrate deploy`) y queda en `http://localhost:3000`.
3. No hace falta cargar datos: si la base está vacía, al arrancar se carga sola la población de la escuela (`Backend/prisma/seed.ts`: unos 250 estudiantes, 30 personas de personal y los ciclos 2024 a 2026). Si la base ya tiene datos, no se toca. Todos los usuarios usan como contraseña la parte local del email seguida de `2026`.

   Para reemplazar datos anteriores por esta población: `docker compose down -v` y de nuevo `docker compose up --build`. **`down -v` borra la base local**, con todo lo que se haya cargado.

El código del Backend va dentro de la imagen: después de cambiarlo hay que volver a correr `docker compose up --build`. Para desarrollar con recarga automática, levantar solo la base (`docker compose up -d db`) y correr la API desde el host (`cd Backend && npm run dev`) con la `DATABASE_URL` apuntando a `localhost` (ver `.env.example`). La base solo escucha en `127.0.0.1`.

Checks: `cd Backend && npm run typecheck` · `cd Frontend && npm run lint && npx tsc -p tsconfig.app.json`.

Hay ejemplos de todos los endpoints en `Backend/api.http`; sus ids y DNIs corresponden a los datos de `seed.pruebas.ts`.

## Testing

Se usa **Vitest** en Backend y Frontend, **supertest** para la integración de la API y **Testing Library + jsdom** para los componentes. La pirámide del TP son unitarios + integración de los endpoints que importan; E2E queda como concepto y no se implementa.

### Cómo correrlos

| Qué | Comando | Qué hace falta levantar |
|---|---|---|
| Backend (sin DB) | `cd Backend && npm test` | Nada: Prisma está mockeado y los secretos son de prueba |
| Backend (con DB) | `cd Backend && npm run test:db` | Una base aparte con los datos de `seed.pruebas.ts` (ver abajo) |
| Frontend | `cd Frontend && npm test` | Nada |

Los tests con DB modifican datos y `seed.pruebas.ts` **vacía la base antes de sembrar**: no usar la base de la escuela. Desde `Backend/`, con `docker compose up -d db` y reemplazando `<url>` por la `DATABASE_URL` con host `localhost` y base `ees7_pruebas`:

```bash
DATABASE_URL=<url> npx prisma migrate deploy
DATABASE_URL=<url> npm run seed:pruebas
DATABASE_URL=<url> npm run test:db
```

En ambos lados, `npm run test:watch` deja Vitest en modo observador para desarrollar.

### Qué cubren

| Tipo | Dónde | Qué prueba |
|---|---|---|
| Unitarios | `Backend/src/validations/*.test.ts` | Los schemas Zod de las 24 entidades: límites, enums, formatos y campos opcionales |
| Unitarios | `Backend/src/middlewares/error.middleware.test.ts` | Mapeo central de `errorHandler`: `AppError`, `ZodError`, Prisma (`P2002`, `P2025`, `P2003`) y errores genéricos |
| Unitarios con mocks | `Backend/src/middlewares/auth.middleware.test.ts` | `authorize` con `vi.fn()` y `authenticate` con tokens JWT reales y Prisma mockeado |
| Unitarios con mocks | `Backend/src/services/*.service.test.ts` | Reglas de negocio, baja lógica/física y alcance por fila de los 26 servicios del Backend con Prisma mockeado |
| Integración (sin DB) | `Backend/src/routes/matrizPermisos.routes.test.ts` | La matriz de permisos (`Documentacion/06 - Matriz de Permisos`): un test por endpoint y rol (403 si no tiene permiso), más los 401 (sin token, vencido, adulterado) y el orden `authorize` antes de `validate` |
| Integración (sin DB) | `Backend/src/routes/auth.routes.test.ts`, `auth.register.routes.test.ts`, `recursos.routes.test.ts`, `usuarios.routes.test.ts` | Login, registro, validaciones de `:id`, respuestas reales de controllers y alcance Preceptor/Docente por fila sin DB |
| Integración (con DB) | `Backend/src/routes/auth.routes.db.test.ts`, `integracion.db.test.ts`, `seguridad.db.test.ts` | Login contra la base real con el seed, `GET /api/auth/yo`, CRUD completo de entidades base, alcance real por rol, conflictos `409` P2002/P2003, solapamiento de preceptores, registro y baja de usuarios; que ninguna respuesta incluya la contraseña, contactos de emergencia solo con permiso y reportes por rol |
| Unitarios | `Frontend/src/types/schemas/*.test.ts`, `Frontend/src/constants/*.test.ts` | Todos los schemas Zod de formularios, helpers puros (fechas, regex, estilos, jerarquía, cobertura) y coherencia de roles front↔back |
| Servicios, hooks y contextos | `Frontend/src/services/*.test.ts`, `Frontend/src/hooks/*.test.ts`, `Frontend/src/context/contexts.test.tsx` | `apiFetch`/`ApiError`/sesión expirada, `auth`, `asignaciones`, `useApiFetch`, hooks de modales y Providers |
| Componentes, modals y páginas | `Frontend/src/components/{cards,elements,layout,modals}/*.test.tsx`, `Frontend/src/pages/*.test.tsx`, `Frontend/src/App.test.tsx` | Ruteo protegido (`PrivateRoute`), `Sidebar`, `Topbar`, `Layout`, cards, elementos, modales, `Login` y páginas principales |

El test del grupo (Dado/Cuando/Entonces): dado un usuario existente, cuando hace login con una contraseña incorrecta, entonces recibe 401 con `Email o contraseña incorrectos`. Está en `auth.routes.test.ts` (sin DB) y en `auth.routes.db.test.ts` (con DB).

### Convenciones

- Los tests viven junto al archivo que prueban: `*.test.ts(x)`.
- Los que necesitan la base de datos se llaman `*.db.test.ts`, empiezan con un comentario ⚠️ y no forman parte de `npm test`.
- Los tests son independientes entre sí y no dependen del orden; cada test borra lo que crea.
- La verdad esperada de la matriz de permisos se transcribe a mano en `Backend/src/test/matrizPermisos.datos.ts`, no se deriva del código.
- No se commitean `.only`.

## Miembros del equipo

Ramiro Baez | 33976 | baezz3893 | github.com/ramiroBaez <br>
Máximo López | 34465 | aguante_larenga | github.com/MaxiL-Dev <br>
Santino Maya | 34633 | abajoeningles | github.com/santinl9 <br>
Zoe Ramljak | 34092 | zeo4847 | github.com/zroaem <br>
Santiago Marini | 34535 | santimarini22 | github.com/SantiagoMarini <br>
Milagros Olivera | 34231 | milagrosbelenolivera | github.com/oliveramilagrosb 
