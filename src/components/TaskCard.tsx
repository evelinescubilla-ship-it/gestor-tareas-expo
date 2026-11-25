import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius } from '../theme';
import type { Task } from '../types/task';

type Props = {
  task: Task;
  /** true mientras hay una operación en curso sobre esta tarea. */
  busy?: boolean;
  onToggle: () => void;
  onDelete: () => void;
};

/** Formatea la fecha que manda el backend (ISO) para mostrarla. */
export function formatDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleString('es-AR');
}

/**
 * Tarjeta de una tarea.
 * - El botón de estado completa la tarea o la vuelve a pendiente.
 * - "Ver detalle" expande la tarjeta: muestra descripción, fecha y el botón
 *   Eliminar. Expandir es solo visual: no llama al backend ni cambia el estado.
 */
export function TaskCard({ task, busy = false, onToggle, onDelete }: Props) {
  const [expanded, setExpanded] = useState(false);

  return (
    <View style={[styles.card, task.completed && styles.cardDone]} testID={`task-${task.id}`}>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: task.completed, disabled: busy }}
          accessibilityLabel={
            task.completed ? `Volver a pendiente: ${task.title}` : `Completar: ${task.title}`
          }
          disabled={busy}
          onPress={onToggle}
          hitSlop={8}
          style={[styles.check, task.completed && styles.checkDone, busy && styles.disabled]}
        >
          {task.completed ? <Text style={styles.checkMark}>✓</Text> : null}
        </Pressable>

        <View style={styles.body}>
          <Text style={[styles.title, task.completed && styles.titleDone]}>{task.title}</Text>
          <View style={[styles.badge, task.completed ? styles.badgeDone : styles.badgePending]}>
            <Text style={[styles.badgeText, task.completed ? styles.badgeTextDone : styles.badgeTextPending]}>
              {task.completed ? 'Completada' : 'Pendiente'}
            </Text>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={expanded ? 'Ocultar detalle' : 'Ver detalle'}
          onPress={() => setExpanded((value) => !value)}
          hitSlop={8}
          style={styles.expand}
        >
          <Text style={styles.expandText}>{expanded ? 'Ocultar' : 'Ver detalle'}</Text>
        </Pressable>
      </View>

      {expanded ? (
        <View style={styles.details}>
          <Text style={styles.label}>Descripción</Text>
          <Text style={[styles.description, !task.description && styles.empty]}>
            {task.description || 'Sin descripción.'}
          </Text>
          <Text style={styles.label}>Creada</Text>
          <Text style={styles.description}>{formatDate(task.createdAt)}</Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Eliminar: ${task.title}`}
            accessibilityState={{ disabled: busy }}
            disabled={busy}
            onPress={onDelete}
            style={[styles.delete, busy && styles.disabled]}
          >
            <Text style={styles.deleteText}>{busy ? 'Procesando…' : 'Eliminar'}</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 10,
  },
  cardDone: { backgroundColor: '#FBFDFB' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  check: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkDone: { backgroundColor: colors.success, borderColor: colors.success },
  checkMark: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  body: { flex: 1, gap: 6 },
  title: { fontSize: 16, fontWeight: '600', color: colors.text },
  titleDone: { color: colors.muted, textDecorationLine: 'line-through' },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill },
  badgePending: { backgroundColor: colors.warningSoft },
  badgeDone: { backgroundColor: colors.successSoft },
  badgeText: { fontSize: 12, fontWeight: '600' },
  badgeTextPending: { color: colors.warning },
  badgeTextDone: { color: colors.success },
  expand: { paddingVertical: 4, paddingHorizontal: 6 },
  expandText: { color: colors.primary, fontWeight: '600', fontSize: 13 },
  details: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 4,
  },
  label: { fontSize: 12, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', marginTop: 4 },
  description: { fontSize: 14, color: colors.text, lineHeight: 20 },
  empty: { color: colors.muted, fontStyle: 'italic' },
  delete: {
    marginTop: 12,
    alignSelf: 'flex-start',
    backgroundColor: colors.dangerSoft,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.sm,
  },
  deleteText: { color: colors.danger, fontWeight: '700' },
  disabled: { opacity: 0.5 },
});
