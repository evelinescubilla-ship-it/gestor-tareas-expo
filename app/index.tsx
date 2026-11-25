import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { StatusTabs } from '../src/components/StatusTabs';
import { TaskCard } from '../src/components/TaskCard';
import {
  API_URL,
  ApiError,
  getErrorMessage,
  isAbortError,
  tasksService,
} from '../src/services/taskService';
import { colors, radius } from '../src/theme';
import type { Task, TaskFilters, TaskStatus } from '../src/types/task';
import { countTasks } from '../src/utils/taskFilters';
import { validateDescription, validateTitle } from '../src/utils/taskValidation';

/** Espera antes de consultar al escribir en el buscador (debounce). */
const SEARCH_DEBOUNCE_MS = 275;

/** Muestra solo el dominio del backend en el encabezado. */
const API_HOST = API_URL.replace(/^https?:\/\//, '').split('/')[0];

/**
 * Pantalla principal: gestor de tareas conectado al backend.
 * Recorrido de los datos:
 * Pantalla → tasksService → API → tasksService → estado de React → tarjetas
 */
export default function TaskManagerScreen() {
  // ---- Estado que se dibuja en pantalla ----
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<TaskStatus>('todas');
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState<Set<number>>(() => new Set());

  // ---- Referencias que no redibujan la pantalla ----
  /** Filtros vigentes que usa loadTasks(). */
  const filters = useRef<TaskFilters>({ search: '', status: 'todas' });
  /** Permite cancelar la consulta anterior. */
  const controller = useRef<AbortController | null>(null);
  /** Identifica la última consulta válida: una respuesta vieja no pisa a una nueva. */
  const sequence = useRef(0);
  /** Bloquea un segundo alta inmediata (doble toque) antes del próximo render. */
  const creating = useRef(false);
  /** Tareas con una operación en curso (copia síncrona de `busy`). */
  const busyIds = useRef(new Set<number>());

  /** Consulta el listado al servidor con los filtros vigentes. */
  const loadTasks = useCallback(async () => {
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    const requestId = ++sequence.current;

    setLoading(true);
    setError(null);
    try {
      const records = await tasksService.list(filters.current, current.signal);
      if (requestId === sequence.current) {
        setTasks(Array.isArray(records) ? records : []);
      }
    } catch (err) {
      // Las cancelaciones intencionales no muestran error.
      if (!isAbortError(err) && requestId === sequence.current) {
        setError(getErrorMessage(err));
      }
    } finally {
      if (requestId === sequence.current && !current.signal.aborted) {
        setLoading(false);
      }
    }
  }, []);

  // Cada vez que cambia la búsqueda o el estado, consulta después de 275 ms.
  useEffect(() => {
    filters.current = { search: query.trim(), status };
    const timer = setTimeout(() => {
      void loadTasks();
    }, SEARCH_DEBOUNCE_MS);

    // Limpieza: cancela el temporizador y la consulta en curso.
    return () => {
      clearTimeout(timer);
      controller.current?.abort();
    };
  }, [query, status, loadTasks]);

  // El aviso se oculta solo después de unos segundos.
  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 3500);
    return () => clearTimeout(timer);
  }, [feedback]);

  /** Recarga manual (botón o deslizar hacia abajo) sin perder búsqueda ni estado. */
  const refresh = async () => {
    setRefreshing(true);
    await loadTasks();
    setRefreshing(false);
  };

  /** Crea una tarea nueva. */
  const addTask = async () => {
    const titleError = validateTitle(newTitle);
    if (titleError) {
      setFeedback(titleError);
      return;
    }
    const description = newDescription.trim();
    const descriptionError = validateDescription(description);
    if (descriptionError) {
      setFeedback(descriptionError);
      return;
    }
    if (creating.current) return;

    creating.current = true;
    setSaving(true);
    setFeedback(null);
    try {
      await tasksService.create({ title: newTitle.trim(), description });
      // Se limpia solo si salió bien (no en finally: borraría el texto al fallar).
      setNewTitle('');
      setNewDescription('');
      setFeedback(
        status === 'completadas'
          ? 'Tarea creada como pendiente: elegí Todas o Pendientes para verla.'
          : 'Tarea creada.',
      );
      await loadTasks();
    } catch (err) {
      // Se conserva el texto para poder reintentar. No se reintenta solo:
      // el backend pudo haberla guardado aunque no llegara la respuesta.
      setFeedback(`No se pudo crear la tarea. ${getErrorMessage(err)}`);
    } finally {
      creating.current = false;
      setSaving(false);
    }
  };

  /**
   * Ejecuta una operación sobre una tarea bloqueándola mientras dura y
   * después recarga la lista con los filtros actuales.
   */
  const mutate = async (id: number, operation: () => Promise<string>) => {
    if (busyIds.current.has(id)) return;
    busyIds.current.add(id);
    setBusy(new Set(busyIds.current));

    let reload = true;
    try {
      setFeedback(await operation());
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setFeedback('Esa tarea ya no existe (quizás otra persona la eliminó). Lista actualizada.');
      } else {
        // Error 500 o de red: se mantienen los datos visibles para reintentar.
        reload = false;
        setFeedback(getErrorMessage(err));
      }
    } finally {
      busyIds.current.delete(id);
      setBusy(new Set(busyIds.current));
    }

    if (reload) await loadTasks();
  };

  /** Completa la tarea o la vuelve a pendiente (PATCH { completed }). */
  const toggleTask = (id: number) => {
    const task = tasks.find((item) => item.id === id);
    if (!task) return;

    void mutate(id, async () => {
      const updated = await tasksService.setCompleted(id, !task.completed);
      const next = updated && typeof updated === 'object' ? updated : { ...task, completed: !task.completed };
      setTasks((previous) => previous.map((item) => (item.id === id ? next : item)));
      return next.completed ? 'Tarea completada.' : 'Tarea marcada como pendiente.';
    });
  };

  /** Elimina la tarea (DELETE). Si falla, no se quita de la lista. */
  const deleteTask = (id: number) => {
    void mutate(id, async () => {
      await tasksService.remove(id);
      setTasks((previous) => previous.filter((item) => item.id !== id));
      return 'Tarea eliminada.';
    });
  };

  // El servidor ya filtra: se muestra lo que devolvió.
  const visibleTasks = tasks;
  // Contadores sobre los resultados cargados (con filtro no son el total global).
  const counts = useMemo(() => countTasks(tasks), [tasks]);

  const emptyMessage = query.trim()
    ? `No hay tareas que coincidan con "${query.trim()}".`
    : status === 'pendientes'
      ? 'No hay tareas pendientes.'
      : status === 'completadas'
        ? 'Todavía no hay tareas completadas.'
        : 'Todavía no hay tareas. Creá la primera arriba.';

  const header = (
    <View style={styles.headerArea}>
      <Text style={styles.title}>Gestor de tareas</Text>
      <Text style={styles.subtitle}>Conectado a {API_HOST}</Text>

      {/* Formulario de alta */}
      <View style={styles.formCard}>
        <Text style={styles.sectionLabel}>Nueva tarea</Text>
        <View style={styles.formRow}>
          <TextInput
            accessibilityLabel="Título de la nueva tarea"
            placeholder="¿Qué hay que hacer?"
            placeholderTextColor={colors.muted}
            value={newTitle}
            onChangeText={setNewTitle}
            editable={!saving}
            onSubmitEditing={addTask}
            returnKeyType="done"
            style={[styles.input, styles.flex]}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Agregar tarea"
            accessibilityState={{ disabled: saving }}
            disabled={saving}
            onPress={addTask}
            style={[styles.addButton, saving && styles.disabled]}
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.addButtonText}>Agregar</Text>
            )}
          </Pressable>
        </View>
        <TextInput
          accessibilityLabel="Descripción de la nueva tarea"
          placeholder="Detalle opcional"
          placeholderTextColor={colors.muted}
          value={newDescription}
          onChangeText={setNewDescription}
          editable={!saving}
          multiline
          style={[styles.input, styles.descriptionInput]}
        />
      </View>

      {/* Búsqueda y filtros */}
      <TextInput
        accessibilityLabel="Buscar tareas"
        placeholder="Buscar en título o descripción"
        placeholderTextColor={colors.muted}
        value={query}
        onChangeText={setQuery}
        autoCorrect={false}
        style={[styles.input, styles.searchInput]}
      />
      <StatusTabs value={status} onChange={setStatus} />

      <View style={styles.statusRow}>
        <Text style={styles.counter}>
          {counts.todas} cargadas · {counts.pendientes} pendientes · {counts.completadas} completadas
        </Text>
        {loading ? <ActivityIndicator size="small" color={colors.primary} /> : null}
        <Pressable accessibilityRole="button" onPress={refresh} hitSlop={8}>
          <Text style={styles.link}>Recargar datos</Text>
        </Pressable>
      </View>

      {feedback ? (
        <View style={styles.feedback} accessibilityLiveRegion="polite">
          <Text style={styles.feedbackText}>{feedback}</Text>
        </View>
      ) : null}

      {error ? (
        <View style={styles.errorBox} accessibilityRole="alert">
          <Text style={styles.errorText}>{error}</Text>
          <Pressable accessibilityRole="button" onPress={refresh} style={styles.retry}>
            <Text style={styles.retryText}>Reintentar</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <FlatList
          data={visibleTasks}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <TaskCard
              busy={busy.has(item.id)}
              task={item}
              onToggle={() => toggleTask(item.id)}
              onDelete={() => deleteTask(item.id)}
            />
          )}
          ListHeaderComponent={header}
          ListEmptyComponent={
            loading ? (
              <View style={styles.center}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={styles.muted}>Cargando tareas…</Text>
              </View>
            ) : error ? undefined : (
              <View style={styles.center}>
                <Text style={styles.muted}>{emptyMessage}</Text>
              </View>
            )
          }
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[colors.primary]} />
          }
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  list: { padding: 16, paddingBottom: 40 },
  headerArea: { gap: 12, marginBottom: 12 },
  title: { fontSize: 28, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: 13, color: colors.muted, marginTop: -8 },
  formCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    gap: 8,
  },
  sectionLabel: { fontSize: 12, fontWeight: '700', color: colors.muted, textTransform: 'uppercase' },
  formRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.text,
  },
  searchInput: { backgroundColor: colors.surface },
  descriptionInput: { minHeight: 64, textAlignVertical: 'top' },
  addButton: {
    backgroundColor: colors.primary,
    borderRadius: radius.sm,
    paddingHorizontal: 16,
    height: 44,
    justifyContent: 'center',
    minWidth: 92,
    alignItems: 'center',
  },
  addButtonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  counter: { flex: 1, fontSize: 12, color: colors.muted },
  link: { color: colors.primary, fontWeight: '600', fontSize: 13 },
  feedback: { backgroundColor: colors.primarySoft, borderRadius: radius.sm, padding: 10 },
  feedbackText: { color: colors.primary, fontWeight: '600' },
  errorBox: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.sm,
    padding: 12,
    gap: 8,
  },
  errorText: { color: colors.danger, fontWeight: '600' },
  retry: { alignSelf: 'flex-start' },
  retryText: { color: colors.danger, fontWeight: '800', textDecorationLine: 'underline' },
  center: { alignItems: 'center', paddingVertical: 40, gap: 10 },
  muted: { color: colors.muted, textAlign: 'center' },
  disabled: { opacity: 0.6 },
});
