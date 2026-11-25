# Gestor de Tareas · App móvil (Expo + React Native + TypeScript)

App móvil que consume la API REST de tareas del backend del proyecto:

```
https://backend-proyecto.n7softwares.com/api/v1/tasks
```

Permite **listar, buscar, filtrar, crear, completar / volver a pendiente, ver el detalle y eliminar** tareas. Las tareas son compartidas y no hace falta iniciar sesión.

## Funcionalidades

| Funcionalidad | Petición al backend | Dónde está el código |
|---|---|---|
| Ver el listado de tareas | `GET /tasks?status=all` | `app/index.tsx` → `loadTasks()` |
| Buscar por título o descripción (con debounce de 275 ms) | `GET /tasks?status=…&search=…` | `app/index.tsx` → `useEffect` de filtros |
| Filtrar Todas / Pendientes / Completadas | `GET /tasks?status=pending\|completed` | `src/components/StatusTabs.tsx` |
| Crear una tarea (título + descripción opcional) | `POST /tasks` | `app/index.tsx` → `addTask()` |
| Completar o volver a pendiente | `PATCH /tasks/{id}` con `{ "completed": true\|false }` | `app/index.tsx` → `toggleTask()` |
| Eliminar una tarea | `DELETE /tasks/{id}` (204) | `app/index.tsx` → `deleteTask()` |
| Ver detalle (descripción y fecha) | — (solo visual) | `src/components/TaskCard.tsx` |
| Recargar (botón o deslizar hacia abajo) | `GET /tasks` con los filtros vigentes | `app/index.tsx` → `refresh()` |

Más detalle, archivo por archivo, en [docs/FUNCIONALIDADES.md](docs/FUNCIONALIDADES.md).

## Estructura

```
.env                          Dirección pública del backend (EXPO_PUBLIC_API_URL)
eas.json                      Perfiles de build de EAS (preview = APK)
app/_layout.tsx               Layout raíz de Expo Router
app/index.tsx                 Pantalla principal: formulario, búsqueda, carga y operaciones
src/types/task.ts             Forma de una tarea y estados de la interfaz
src/services/taskService.ts   Peticiones HTTP (tasksService + ApiError)
src/utils/taskValidation.ts   Validación de título y descripción (bytes UTF-8)
src/utils/taskFilters.ts      Filtros y contadores locales
src/components/TaskCard.tsx   Tarjeta, expansión y botones
src/components/StatusTabs.tsx Selector de estado
src/theme.ts                  Colores compartidos
__tests__/                    Pruebas automatizadas (Jest)
```

## Cómo correrlo

Requisitos: Node.js 20 o superior y npm.

```bash
npm install
npm run start:go        # abre con Expo Go (escaneá el QR con el celular)
```

- `npm start` usa `--dev-client` (para un build de desarrollo).
- Después de cambiar `.env`, cortá Expo con Ctrl+C y volvé a iniciar (`npm run start:go -- --clear`).

Comprobaciones:

```bash
npm run typecheck       # errores de tipos
npm test -- --silent    # pruebas automatizadas
```

## Generar el APK (perfil preview)

1. Crear una cuenta gratis en https://expo.dev (si no la tenés).
2. En la carpeta del proyecto:

```bash
npx eas-cli@latest login
npx eas-cli@latest init                       # vincula el proyecto a tu cuenta (solo la primera vez)
npx eas-cli@latest build -p android --profile preview
```

3. Cuando termine, EAS muestra un link y un QR para descargar el `.apk` e instalarlo en el celular.

El perfil `preview` de `eas.json` genera un APK instalable (`buildType: apk`, distribución interna) y ya trae la URL del backend en `env`.

## Verificar en Telescope

1. Abrí `https://backend-proyecto.n7softwares.com/_telescope` e iniciá sesión con las credenciales de la cátedra.
2. Usá la app (crear, completar, eliminar, buscar).
3. En **Requests** de Telescope aparecen las peticiones `GET/POST/PATCH/DELETE /api/v1/tasks` que hizo el celular.

Prueba rápida sin la app:

```bash
curl -i https://backend-proyecto.n7softwares.com/health
curl -i 'https://backend-proyecto.n7softwares.com/api/v1/tasks?status=all'
```
