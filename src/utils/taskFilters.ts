import type { Task, TaskStatus } from '../types/task';

/**
 * Filtrado LOCAL de tareas.
 *
 * Importante: la pantalla integrada NO usa esta función, porque le pide los
 * filtros directamente al servidor (GET /tasks?status=&search=). Se deja como
 * utilidad (y con pruebas) por si se necesita filtrar sin conexión.
 */
export function filterTasks(tasks: Task[], status: TaskStatus, search = ''): Task[] {
  const term = search.trim().toLowerCase();

  return tasks.filter((task) => {
    if (status === 'pendientes' && task.completed) return false;
    if (status === 'completadas' && !task.completed) return false;
    if (!term) return true;
    return (
      task.title.toLowerCase().includes(term) ||
      task.description.toLowerCase().includes(term)
    );
  });
}

/** Cuenta tareas por estado sobre una lista ya cargada. */
export function countTasks(tasks: Task[]) {
  const completadas = tasks.filter((task) => task.completed).length;
  return {
    todas: tasks.length,
    pendientes: tasks.length - completadas,
    completadas,
  };
}
