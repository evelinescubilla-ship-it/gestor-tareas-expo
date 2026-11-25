import type { Task } from '../src/types/task';
import { countTasks, filterTasks } from '../src/utils/taskFilters';

const tasks: Task[] = [
  { id: 1, title: 'Comprar pan', description: '', createdAt: '2026-11-25T10:00:00Z', completed: false },
  { id: 2, title: 'Estudiar', description: 'Unidad 3 de React', createdAt: '2026-11-25T11:00:00Z', completed: true },
  { id: 3, title: 'Lavar ropa', description: 'unidad de lavado', createdAt: '2026-11-25T12:00:00Z', completed: false },
];

describe('filterTasks', () => {
  it('filtra por estado', () => {
    expect(filterTasks(tasks, 'todas')).toHaveLength(3);
    expect(filterTasks(tasks, 'pendientes').map((t) => t.id)).toEqual([1, 3]);
    expect(filterTasks(tasks, 'completadas').map((t) => t.id)).toEqual([2]);
  });

  it('busca en título y descripción sin distinguir mayúsculas', () => {
    expect(filterTasks(tasks, 'todas', 'UNIDAD').map((t) => t.id)).toEqual([2, 3]);
    expect(filterTasks(tasks, 'pendientes', 'unidad').map((t) => t.id)).toEqual([3]);
  });
});

describe('countTasks', () => {
  it('cuenta por estado', () => {
    expect(countTasks(tasks)).toEqual({ todas: 3, pendientes: 2, completadas: 1 });
    expect(countTasks([])).toEqual({ todas: 0, pendientes: 0, completadas: 0 });
  });
});
