import type { CreateTaskInput, Task, TaskFilters, TaskStatus } from '../types/task';

/**
 * Dirección base del backend.
 * Se lee de .env (EXPO_PUBLIC_API_URL). El replace quita las barras finales
 * para que `${API_URL}/tasks` no quede con doble barra.
 */
export const API_URL = (
  process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8080/api/v1'
).replace(/\/+$/, '');

/** Error con el código HTTP para que la pantalla pueda decidir qué mostrar. */
export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

/** La interfaz usa nombres en español; la API espera estos valores. */
const STATUS_TO_API: Record<TaskStatus, string> = {
  todas: 'all',
  pendientes: 'pending',
  completadas: 'completed',
};

/** Intenta sacar un mensaje legible del cuerpo de error del backend. */
function extractMessage(data: unknown, status: number): string {
  if (data && typeof data === 'object') {
    const body = data as { message?: unknown; error?: unknown };
    if (typeof body.message === 'string' && body.message) return body.message;
    if (typeof body.error === 'string' && body.error) return body.error;
  }
  if (typeof data === 'string' && data.trim()) return data.trim().slice(0, 200);
  return `El servidor respondió con el código ${status}.`;
}

/**
 * Función interna que usan todas las operaciones. Hace cinco cosas:
 * 1. Prepara los encabezados (Content-Type solo si hay cuerpo).
 * 2. Ejecuta fetch con la URL y las opciones.
 * 3. Lee la respuesta como texto e intenta convertirla a JSON.
 * 4. Si el código HTTP indica error, lanza ApiError con status y mensaje.
 * 5. Devuelve el resultado convertido al tipo pedido.
 *
 * Leer primero como texto permite manejar respuestas vacías (DELETE 204)
 * o que no son JSON sin romper la app.
 */
async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_URL}${path}`, { ...options, headers });

  const text = await response.text();
  let data: unknown = undefined;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    throw new ApiError(response.status, extractMessage(data, response.status));
  }

  return data as T;
}

/** Arma "?status=...&search=..." (URLSearchParams codifica tildes y espacios). */
function buildQuery(filters: TaskFilters): string {
  const params = new URLSearchParams();
  params.append('status', STATUS_TO_API[filters.status ?? 'todas']);
  const search = filters.search?.trim();
  if (search) {
    params.append('search', search);
  }
  return params.toString();
}

/**
 * Todas las operaciones contra /tasks.
 * No se envía autenticación ni cookies: según el contrato las tareas son
 * compartidas y no hace falta iniciar sesión.
 */
export const tasksService = {
  /** GET /tasks?status=&search= → 200 y Task[] (array directo, [] si no hay resultados). */
  list(filters: TaskFilters = {}, signal?: AbortSignal): Promise<Task[]> {
    return request<Task[]>(`/tasks?${buildQuery(filters)}`, { method: 'GET', signal });
  },

  /** GET /tasks/{id} → 200 y Task (puede responder 404 si fue eliminada). */
  get(id: number, signal?: AbortSignal): Promise<Task> {
    return request<Task>(`/tasks/${id}`, { method: 'GET', signal });
  },

  /** POST /tasks → 201 y Task. Solo se envía título y, si hay, descripción. */
  create(input: CreateTaskInput): Promise<Task> {
    const body: CreateTaskInput = { title: input.title };
    if (input.description) {
      body.description = input.description;
    }
    return request<Task>('/tasks', { method: 'POST', body: JSON.stringify(body) });
  },

  /** PATCH /tasks/{id} con { completed } → 200 y Task. Solo cambia el estado. */
  setCompleted(id: number, completed: boolean): Promise<Task> {
    return request<Task>(`/tasks/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ completed }),
    });
  },

  /** DELETE /tasks/{id} → 204 sin cuerpo (resuelve como undefined). */
  remove(id: number): Promise<void> {
    return request<void>(`/tasks/${id}`, { method: 'DELETE' });
  },
};

/** true si el error viene de cancelar la petición a propósito (AbortController). */
export function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

/** Traduce cualquier error a un mensaje para mostrar en pantalla. */
export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 404) return 'No se encontró el recurso (404). Refrescá la lista.';
    if (error.status >= 500) return 'El servidor tuvo un problema. Probá de nuevo en un momento.';
    return error.message;
  }
  // fetch lanza TypeError cuando no hay conexión o el dominio no responde.
  return 'No se pudo conectar con el servidor. Revisá tu conexión a internet.';
}
