import { API_URL, ApiError, getErrorMessage, tasksService } from '../src/services/taskService';

type MockResponse = { ok: boolean; status: number; text: () => Promise<string> };

function mockFetch(status: number, body: string) {
  const response: MockResponse = { ok: status >= 200 && status < 300, status, text: async () => body };
  const fn = jest.fn().mockResolvedValue(response);
  global.fetch = fn as unknown as typeof fetch;
  return fn;
}

describe('tasksService', () => {
  it('arma la base terminada en /api/v1 y sin barra final', () => {
    expect(API_URL).toMatch(/\/api\/v1$/);
  });

  it('el .env apunta al backend del proyecto', () => {
    // Jest no carga .env (Expo sí): se lee el archivo para comprobar la configuración.
    const env = require('fs').readFileSync(require('path').join(__dirname, '..', '.env'), 'utf8');
    expect(env).toContain('EXPO_PUBLIC_API_URL=https://backend-proyecto.n7softwares.com/api/v1');
  });

  it('list traduce el estado y codifica la búsqueda', async () => {
    const fetchMock = mockFetch(200, '[]');
    const result = await tasksService.list({ search: 'mi tarea', status: 'pendientes' });

    expect(result).toEqual([]);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API_URL}/tasks?status=pending&search=mi+tarea`);
    expect(options.method).toBe('GET');
    expect(options.headers['Content-Type']).toBeUndefined();
  });

  it('create envía JSON con título y descripción', async () => {
    const task = { id: 7, title: 'Nueva', description: 'Detalle', createdAt: '2026-11-25T12:00:00Z', completed: false };
    const fetchMock = mockFetch(201, JSON.stringify(task));

    await expect(tasksService.create({ title: 'Nueva', description: 'Detalle' })).resolves.toEqual(task);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API_URL}/tasks`);
    expect(options.method).toBe('POST');
    expect(options.headers['Content-Type']).toBe('application/json');
    expect(JSON.parse(options.body)).toEqual({ title: 'Nueva', description: 'Detalle' });
  });

  it('setCompleted manda PATCH con el booleano', async () => {
    const fetchMock = mockFetch(200, JSON.stringify({ id: 3, completed: true }));
    await tasksService.setCompleted(3, true);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API_URL}/tasks/3`);
    expect(options.method).toBe('PATCH');
    expect(options.body).toBe('{"completed":true}');
  });

  it('remove resuelve undefined con 204 sin cuerpo', async () => {
    mockFetch(204, '');
    await expect(tasksService.remove(3)).resolves.toBeUndefined();
  });

  it('lanza ApiError con el código y el mensaje del backend', async () => {
    mockFetch(400, JSON.stringify({ message: 'El título es obligatorio' }));
    const error = await tasksService.create({ title: '' }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(400);
    expect(getErrorMessage(error)).toBe('El título es obligatorio');
  });

  it('traduce un fallo de red a un mensaje claro', () => {
    expect(getErrorMessage(new TypeError('Network request failed'))).toMatch(/conectar/);
  });
});
