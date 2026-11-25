/**
 * Modelo de datos de una tarea, tal como la devuelve el backend.
 *
 * TypeScript ayuda a detectar usos incorrectos mientras programamos,
 * pero estos tipos NO validan por sí mismos el JSON que llega del servidor.
 */

/** Filtro de estado que ve la persona usuaria (en español). */
export type TaskStatus = 'todas' | 'pendientes' | 'completadas';

export type Task = {
  /** Lo genera el backend. */
  id: number;
  title: string;
  /** Si no se envía, el backend guarda un texto vacío. */
  description: string;
  /** Fecha ISO generada por el backend. */
  createdAt: string;
  /** Toda tarea nueva comienza en false (pendiente). */
  completed: boolean;
};

/** Datos que se envían para crear una tarea (id, fecha y estado los pone el backend). */
export type CreateTaskInput = {
  title: string;
  description?: string;
};

/** Filtros que la pantalla le pide al servidor. */
export type TaskFilters = {
  search?: string;
  status?: TaskStatus;
};

/**
 * @deprecated priority no forma parte del contrato actual del backend.
 * Se conserva solo como referencia; el modelo integrado no lo usa.
 */
export type TaskPriority = 'baja' | 'media' | 'alta';
