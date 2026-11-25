import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius } from '../theme';
import type { TaskStatus } from '../types/task';

const OPTIONS: { value: TaskStatus; label: string }[] = [
  { value: 'todas', label: 'Todas' },
  { value: 'pendientes', label: 'Pendientes' },
  { value: 'completadas', label: 'Completadas' },
];

type Props = {
  value: TaskStatus;
  onChange: (status: TaskStatus) => void;
  /** Cantidades sobre los resultados cargados (opcional). */
  counts?: Partial<Record<TaskStatus, number>>;
};

/** Selector de estado: Todas / Pendientes / Completadas. */
export function StatusTabs({ value, onChange, counts }: Props) {
  return (
    <View style={styles.container} accessibilityRole="tablist">
      {OPTIONS.map((option) => {
        const selected = option.value === value;
        const count = counts?.[option.value];
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={option.label}
            onPress={() => onChange(option.value)}
            style={[styles.tab, selected && styles.tabSelected]}
          >
            <Text style={[styles.text, selected && styles.textSelected]}>
              {option.label}
              {typeof count === 'number' ? ` (${count})` : ''}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    padding: 4,
    gap: 4,
  },
  tab: { flex: 1, paddingVertical: 8, borderRadius: radius.sm, alignItems: 'center' },
  tabSelected: { backgroundColor: colors.surface, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 4, elevation: 1 },
  text: { fontSize: 13, fontWeight: '600', color: colors.muted },
  textSelected: { color: colors.primary },
});
