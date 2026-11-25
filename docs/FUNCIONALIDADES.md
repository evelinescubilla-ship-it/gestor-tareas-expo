# Funcionalidades del proyecto · guion para explicarlo en VS Code

Tip para la presentación: en VS Code usá **Ctrl+P** para abrir un archivo por nombre y **Ctrl+Shift+O** para saltar a una función dentro del archivo (por ejemplo `loadTasks`).

---

## 1. Recorrido de los datos

```
Pantalla (app/index.tsx) → tasksService → API → tasksService → estado de React → tarjetas
```

- La pantalla nunca llama a `fetch` directamente: siempre pasa por `tasksService`.
- El frontend solo habla con el backend. No necesita credenciales de base de datos.
- No hay login: según el contrato, las tareas son compartidas.

## 2. Configuración: `.env`

```
EXPO_PUBLIC_API_URL=https://backend-proyecto.n7softwares.com/api/v1
```

- El prefijo `EXPO_PUBLIC_` hace que Expo la incluya en la app.
- Es pública: nunca se guardan contraseñas ni tokens acá.
- `eas.json` repite la misma URL en cada perfil, así el APK siempre apunta al backend correcto.

## 3. Modelo de datos: `src/types/task.ts`

- `Task`: `id`, `title`, `description`, `createdAt`, `completed`.
- `TaskStatus`: `'todas' | 'pendientes' | 'completadas'` (nombres en español para la interfaz).
- El backend genera `id`, `createdAt` y el estado inicial pendiente. Al crear solo se manda título y descripción.

## 4. Servicio HTTP: `src/services/taskService.ts`

**`request<T>()`** es la función interna que usan todas las operaciones:
1. Arma los encabezados (agrega `Content-Type: application/json` solo si hay cuerpo).
2. Ejecuta `fetch`.
3. Lee la respuesta como **texto** y después intenta convertirla a JSON. Por eso un `DELETE` con 204 sin cuerpo no rompe la app.
4. Si el código HTTP es de error, lanza `ApiError` con `status` y mensaje.
5. Devuelve el resultado con el tipo pedido.

| Método | Petición | Respuesta |
|---|---|---|
| `list(filters, signal)` | `GET /tasks?status=…&search=…` | 200 y `Task[]` |
| `get(id)` | `GET /tasks/{id}` | 200 y `Task` |
| `create(input)` | `POST /tasks` | 201 y `Task` |
| `setCompleted(id, completed)` | `PATCH /tasks/{id}` | 200 y `Task` |
| `remove(id)` | `DELETE /tasks/{id}` | 204 sin cuerpo |

- `buildQuery()` traduce los estados: `todas → all`, `pendientes → pending`, `completadas → completed`. `URLSearchParams` codifica espacios y tildes de la búsqueda.
- `getErrorMessage()` convierte cualquier error en un texto entendible (404, 500, sin conexión).

## 5. Pantalla principal: `app/index.tsx`

### Estado (`useState`) y referencias (`useRef`)
- `tasks`, `loading`, `error`: lo que se ve en la lista.
- `query`, `status`: búsqueda y filtro elegidos.
- `newTitle`, `newDescription`, `saving`, `feedback`: formulario de alta y avisos.
- `busy`: tareas con una operación en curso (sus botones se deshabilitan).
- `filters`, `controller`, `sequence`, `creating`: referencias que no redibujan la pantalla y evitan errores de concurrencia.

### Cargar y mostrar · `loadTasks()`
- Cancela la consulta anterior con `AbortController`.
- Usa `sequence` para que una respuesta vieja no pise a una más nueva.
- Si falla, guarda el mensaje en `error` y muestra el botón **Reintentar**. Las cancelaciones intencionales no muestran error.
- `FlatList` dibuja una `TaskCard` por tarea, usando el `id` como clave.

### Buscar y filtrar · `useEffect` con `[query, status]`
- Espera **275 ms** antes de consultar (*debounce*): no se manda una petición por cada tecla.
- La limpieza del efecto cancela el temporizador y la consulta en curso.
- El filtro se resuelve **en el servidor** (`?status=` y `?search=`).

### Crear · `addTask()`
- Valida el título (no vacío, máximo 200 bytes UTF-8) y la descripción (máximo 10000 bytes).
- `creating.current` bloquea el doble toque. `saving` deshabilita el botón y muestra un indicador.
- Si sale bien, limpia el formulario y recarga. Si falla, conserva el texto. Nunca reintenta un POST solo.

### Completar / volver a pendiente · `toggleTask()`
- Manda `PATCH` con `{ "completed": true }` o `{ "completed": false }`.
- Reemplaza la tarea en el estado con la que devuelve el backend y después recarga con los filtros vigentes.

### Eliminar · `deleteTask()`
- Manda `DELETE`. La tarjeta se quita solo cuando el backend confirma.
- Si la tarea ya no existía (404), avisa y recarga la lista.

### `mutate()`
Función común a completar y eliminar: bloquea esa tarjeta mientras dura la operación, muestra el resultado y recarga. Ante un 500 o falta de conexión mantiene los datos visibles para poder reintentar.

## 6. Componentes

### `src/components/TaskCard.tsx`
- Círculo para completar, título, etiqueta **Pendiente / Completada** y botón **Ver detalle**.
- Al expandir muestra descripción, fecha de creación (`toLocaleString`) y el botón **Eliminar**.
- Expandir es solo visual: no llama al backend.

### `src/components/StatusTabs.tsx`
Selector **Todas / Pendientes / Completadas** con estado accesible (`accessibilityState.selected`).

## 7. Validaciones: `src/utils/taskValidation.ts`
- `utf8ByteLength()` cuenta **bytes**, no caracteres: “á” ocupa 2 bytes y un emoji, 4.
- `validateTitle()` y `validateDescription()` devuelven el mensaje de error o `null`.

## 8. Pruebas: `__tests__/`
```bash
npm run typecheck
npm test -- --silent
```
- `TaskCard.test.tsx`: renderizado, expansión, botones y estado ocupado.
- `taskService.test.ts`: URLs, métodos, cuerpo JSON, 204 y errores (con `fetch` simulado).
- `taskValidation.test.ts` y `taskFilters.test.ts`: utilidades.

## 9. Demo sugerida (con Telescope abierto)
1. Abrir la app: aparece el indicador de carga y después la lista.
2. Crear **Prueba de integración** con una descripción → en Telescope aparece `POST /api/v1/tasks` (201).
3. Escribir en el buscador → `GET /api/v1/tasks?status=all&search=…`.
4. Filtro **Pendientes** → completar la tarea → `PATCH /api/v1/tasks/{id}` y desaparece de ese filtro.
5. Filtro **Completadas** → volverla a pendiente.
6. **Ver detalle** → muestra descripción y fecha sin llamar al backend.
7. **Eliminar** → `DELETE /api/v1/tasks/{id}` (204).
8. Probar un título con solo espacios → se rechaza sin enviar nada.
