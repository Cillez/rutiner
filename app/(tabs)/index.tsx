import React, { useEffect, useState, useCallback } from 'react';
import {
  StyleSheet,
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  RefreshControl,
  Alert,
  TextInput,
  Modal
} from 'react-native';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import api from '@/services/api';
import { ScheduledTask, Settings } from '@/types';
import FontAwesome from '@expo/vector-icons/FontAwesome';

export default function ScheduleScreen() {
  const colorScheme = useColorScheme() ?? 'dark';
  const theme = Colors[colorScheme];

  const [tasks, setTasks] = useState<ScheduledTask[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTask, setSelectedTask] = useState<ScheduledTask | null>(null);
  const [notesModalVisible, setNotesModalVisible] = useState(false);
  const [rescheduleModalVisible, setRescheduleModalVisible] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [newDate, setNewDate] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [tasksData, settingsData] = await Promise.all([
        api.getSchedule(),
        api.getSettings()
      ]);
      setTasks(tasksData);
      setSettings(settingsData);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  const handleGenerateSchedule = async () => {
    try {
      const weeks = parseInt(settings?.planning_weeks || '1');
      await api.generateSchedule(weeks);
      loadData();
      Alert.alert('Suksess', 'Ny plan generert!');
    } catch (error) {
      Alert.alert('Feil', 'Kunne ikke generere plan');
    }
  };

  const handleToggleComplete = async (task: ScheduledTask) => {
    try {
      await api.toggleTaskComplete(task.id);
      setTasks(prev => prev.map(t =>
        t.id === task.id ? { ...t, is_completed: !t.is_completed } : t
      ));
    } catch (error) {
      Alert.alert('Feil', 'Kunne ikke oppdatere oppgave');
    }
  };

  const handleTaskLongPress = (task: ScheduledTask) => {
    Alert.alert(
      task.routine_title,
      'Hva vil du gjøre?',
      [
        { text: 'Legg til notat', onPress: () => openNotesModal(task) },
        { text: 'Flytt til annen dag', onPress: () => openRescheduleModal(task) },
        { text: 'Avbryt', style: 'cancel' }
      ]
    );
  };

  const openNotesModal = (task: ScheduledTask) => {
    setSelectedTask(task);
    setNoteText(task.notes || '');
    setNotesModalVisible(true);
  };

  const openRescheduleModal = (task: ScheduledTask) => {
    setSelectedTask(task);
    setNewDate(task.scheduled_date.split('T')[0]);
    setRescheduleModalVisible(true);
  };

  const saveNotes = async () => {
    if (!selectedTask) return;
    try {
      await api.updateTaskNotes(selectedTask.id, noteText);
      setTasks(prev => prev.map(t =>
        t.id === selectedTask.id ? { ...t, notes: noteText } : t
      ));
      setNotesModalVisible(false);
    } catch (error) {
      Alert.alert('Feil', 'Kunne ikke lagre notat');
    }
  };

  const rescheduleTask = async () => {
    if (!selectedTask || !newDate) return;
    try {
      await api.rescheduleTask(selectedTask.id, newDate);
      setTasks(prev => prev.map(t =>
        t.id === selectedTask.id ? { ...t, scheduled_date: newDate } : t
      ));
      setRescheduleModalVisible(false);
      loadData();
    } catch (error) {
      Alert.alert('Feil', 'Kunne ikke flytte oppgave');
    }
  };

  // Group tasks by date
  const groupedTasks = tasks.reduce((acc, task) => {
    const date = task.scheduled_date.split('T')[0];
    if (!acc[date]) acc[date] = [];
    acc[date].push(task);
    return acc;
  }, {} as Record<string, ScheduledTask[]>);

  const sortedDates = Object.keys(groupedTasks).sort();

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const days = ['Søndag', 'Mandag', 'Tirsdag', 'Onsdag', 'Torsdag', 'Fredag', 'Lørdag'];
    const months = ['jan', 'feb', 'mar', 'apr', 'mai', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'des'];
    return `${days[date.getDay()]} ${date.getDate()}. ${months[date.getMonth()]}`;
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <Text style={[styles.loadingText, { color: theme.textSecondary }]}>Laster...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <TouchableOpacity
        style={[styles.generateButton, { backgroundColor: theme.tint }]}
        onPress={handleGenerateSchedule}
      >
        <FontAwesome name="refresh" size={16} color="#000" />
        <Text style={styles.generateButtonText}>Generer ny plan</Text>
      </TouchableOpacity>

      {tasks.length === 0 ? (
        <View style={styles.emptyState}>
          <FontAwesome name="calendar-o" size={64} color={theme.textSecondary} />
          <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
            Ingen oppgaver planlagt ennå.{'\n'}Trykk "Generer ny plan" for å starte.
          </Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scrollView}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {sortedDates.map(date => (
            <View key={date} style={styles.daySection}>
              <Text style={[styles.dayHeader, { color: theme.tint }]}>
                {formatDate(date).toUpperCase()}
              </Text>
              {groupedTasks[date].map(task => (
                <TouchableOpacity
                  key={task.id}
                  style={[
                    styles.taskCard,
                    {
                      backgroundColor: task.is_completed
                        ? theme.success + '15'
                        : theme.card,
                      borderColor: theme.border
                    }
                  ]}
                  onPress={() => handleToggleComplete(task)}
                  onLongPress={() => handleTaskLongPress(task)}
                >
                  <View style={[
                    styles.checkbox,
                    { borderColor: task.is_completed ? theme.success : theme.textSecondary }
                  ]}>
                    {task.is_completed && (
                      <FontAwesome name="check" size={14} color={theme.success} />
                    )}
                  </View>
                  <View style={styles.taskContent}>
                    <Text style={[
                      styles.taskTitle,
                      {
                        color: task.is_completed ? theme.textSecondary : theme.text,
                        textDecorationLine: task.is_completed ? 'line-through' : 'none'
                      }
                    ]}>
                      {task.routine_title}
                    </Text>
                    {task.notes && (
                      <Text style={[styles.taskNotes, { color: theme.textSecondary }]}>
                        📝 {task.notes}
                      </Text>
                    )}
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          ))}
          <View style={{ height: 40 }} />
        </ScrollView>
      )}

      {/* Notes Modal */}
      <Modal
        visible={notesModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setNotesModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Legg til notat</Text>
            <TextInput
              style={[styles.textInput, { color: theme.text, borderColor: theme.border }]}
              value={noteText}
              onChangeText={setNoteText}
              placeholder="Skriv notat her..."
              placeholderTextColor={theme.textSecondary}
              multiline
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: theme.border }]}
                onPress={() => setNotesModalVisible(false)}
              >
                <Text style={{ color: theme.text }}>Avbryt</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: theme.tint }]}
                onPress={saveNotes}
              >
                <Text style={{ color: '#000' }}>Lagre</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Reschedule Modal */}
      <Modal
        visible={rescheduleModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setRescheduleModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Flytt oppgave</Text>
            <TextInput
              style={[styles.textInput, { color: theme.text, borderColor: theme.border }]}
              value={newDate}
              onChangeText={setNewDate}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={theme.textSecondary}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: theme.border }]}
                onPress={() => setRescheduleModalVisible(false)}
              >
                <Text style={{ color: theme.text }}>Avbryt</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: theme.tint }]}
                onPress={rescheduleTask}
              >
                <Text style={{ color: '#000' }}>Flytt</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
    padding: 16,
  },
  loadingText: {
    textAlign: 'center',
    marginTop: 50,
    fontSize: 16,
  },
  generateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
    margin: 16,
    marginBottom: 0,
    gap: 8,
  },
  generateButtonText: {
    color: '#000',
    fontWeight: '600',
    fontSize: 15,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 16,
    fontSize: 15,
    lineHeight: 22,
  },
  daySection: {
    marginBottom: 20,
  },
  dayHeader: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 10,
  },
  taskCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    marginBottom: 6,
    borderWidth: 1,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  taskContent: {
    flex: 1,
  },
  taskTitle: {
    fontSize: 15,
    fontWeight: '500',
  },
  taskNotes: {
    fontSize: 13,
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    padding: 20,
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
  },
  textInput: {
    borderWidth: 1,
    padding: 12,
    fontSize: 15,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 16,
    gap: 10,
  },
  modalButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
});
