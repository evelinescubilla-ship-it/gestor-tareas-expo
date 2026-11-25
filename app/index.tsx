import { StyleSheet, Text, View } from 'react-native';

// Pantalla inicial provisoria: se reemplaza por el gestor de tareas.
export default function TaskManagerScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Gestor de tareas</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 22, fontWeight: '700' },
});
