import { fireEvent, render, screen } from '@testing-library/react-native';

import { TaskCard } from '../src/components/TaskCard';
import type { Task } from '../src/types/task';

const task: Task = {
  id: 1,
  title: 'Prueba de integración',
  description: 'Detalle de la tarea',
  createdAt: '2026-11-25T12:00:00Z',
  completed: false,
};

describe('TaskCard', () => {
  it('muestra el título y el estado pendiente', async () => {
    await render(<TaskCard task={task} onToggle={jest.fn()} onDelete={jest.fn()} />);
    expect(screen.getByText('Prueba de integración')).toBeTruthy();
    expect(screen.getByText('Pendiente')).toBeTruthy();
  });

  it('expande y muestra descripción y botón eliminar sin cambiar el estado', async () => {
    const onToggle = jest.fn();
    const onDelete = jest.fn();
    await render(<TaskCard task={task} onToggle={onToggle} onDelete={onDelete} />);

    expect(screen.queryByText('Detalle de la tarea')).toBeNull();
    await fireEvent.press(screen.getByLabelText('Ver detalle'));
    expect(screen.getByText('Detalle de la tarea')).toBeTruthy();
    expect(onToggle).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByLabelText('Eliminar: Prueba de integración'));
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it('llama a onToggle al tocar el círculo', async () => {
    const onToggle = jest.fn();
    await render(<TaskCard task={task} onToggle={onToggle} onDelete={jest.fn()} />);
    await fireEvent.press(screen.getByLabelText('Completar: Prueba de integración'));
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('muestra "Completada" y "Sin descripción" cuando corresponde', async () => {
    await render(
      <TaskCard task={{ ...task, completed: true, description: '' }} onToggle={jest.fn()} onDelete={jest.fn()} />,
    );
    expect(screen.getByText('Completada')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Ver detalle'));
    expect(screen.getByText('Sin descripción.')).toBeTruthy();
  });

  it('deshabilita los botones mientras está ocupada', async () => {
    const onToggle = jest.fn();
    await render(<TaskCard task={task} busy onToggle={onToggle} onDelete={jest.fn()} />);
    await fireEvent.press(screen.getByLabelText('Completar: Prueba de integración'));
    expect(onToggle).not.toHaveBeenCalled();
  });
});
