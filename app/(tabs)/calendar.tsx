import React, { useEffect, useState, useCallback } from 'react';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import { Calendar, DateData } from 'react-native-calendars';
import { useColorScheme } from '@/components/useColorScheme';
import Colors, { busynessColors, busynessLabels } from '@/constants/Colors';
import api from '@/services/api';
import { ScheduledTask, DayAvailability, BusynessLevel } from '@/types';

export default function CalendarScreen() {
    const colorScheme = useColorScheme() ?? 'dark';
    const theme = Colors[colorScheme];

    const [tasks, setTasks] = useState<ScheduledTask[]>([]);
    const [availability, setAvailability] = useState<DayAvailability[]>([]);
    const [selectedDate, setSelectedDate] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    const loadData = useCallback(async () => {
        try {
            const today = new Date();
            const endDate = new Date();
            endDate.setDate(endDate.getDate() + 60);

            const [tasksData, availData] = await Promise.all([
                api.getSchedule(today.toISOString().split('T')[0], endDate.toISOString().split('T')[0]),
                api.getAvailability(today.toISOString().split('T')[0], endDate.toISOString().split('T')[0])
            ]);
            setTasks(tasksData);
            setAvailability(availData);
        } catch (error) {
            console.error('Failed to load calendar data:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadData();
    }, [loadData]);

    // Build marked dates for calendar
    const markedDates: Record<string, any> = {};

    // Add availability colors
    availability.forEach(a => {
        const dateStr = typeof a.date === 'string' ? a.date.split('T')[0] : a.date;
        markedDates[dateStr] = {
            ...markedDates[dateStr],
            customStyles: {
                container: {
                    backgroundColor: busynessColors[a.busyness_level] + '30',
                },
            },
        };
    });

    // Add task dots
    tasks.forEach(task => {
        const dateStr = task.scheduled_date.split('T')[0];
        if (!markedDates[dateStr]) markedDates[dateStr] = {};
        markedDates[dateStr].marked = true;
        markedDates[dateStr].dotColor = task.is_completed ? theme.success : theme.primary;
    });

    // Highlight selected date
    if (selectedDate) {
        markedDates[selectedDate] = {
            ...markedDates[selectedDate],
            selected: true,
            selectedColor: theme.tint,
        };
    }

    const selectedTasks = selectedDate
        ? tasks.filter(t => t.scheduled_date.split('T')[0] === selectedDate)
        : [];

    const selectedAvailability = selectedDate
        ? availability.find(a => {
            const dateStr = typeof a.date === 'string' ? a.date.split('T')[0] : a.date;
            return dateStr === selectedDate;
        })
        : null;

    const handleDayPress = (day: DateData) => {
        setSelectedDate(day.dateString);
    };

    if (loading) {
        return (
            <View style={[styles.container, { backgroundColor: theme.background }]}>
                <Text style={[styles.loadingText, { color: theme.textSecondary }]}>Laster kalender...</Text>
            </View>
        );
    }

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            <Calendar
                theme={{
                    calendarBackground: theme.background,
                    textSectionTitleColor: theme.textSecondary,
                    dayTextColor: theme.text,
                    todayTextColor: theme.tint,
                    monthTextColor: theme.text,
                    arrowColor: theme.tint,
                    textDisabledColor: theme.textSecondary + '50',
                    selectedDayTextColor: '#000',
                }}
                markedDates={markedDates}
                onDayPress={handleDayPress}
                markingType="custom"
            />

            <View style={[styles.detailsContainer, { backgroundColor: theme.card, borderColor: theme.border }]}>
                {selectedDate ? (
                    <>
                        <Text style={[styles.selectedDateText, { color: theme.text }]}>
                            {new Date(selectedDate).toLocaleDateString('nb-NO', {
                                weekday: 'long',
                                day: 'numeric',
                                month: 'long'
                            })}
                        </Text>

                        {selectedAvailability && (
                            <View style={[styles.availabilityBadge, { backgroundColor: busynessColors[selectedAvailability.busyness_level] + '30' }]}>
                                <Text style={[styles.availabilityText, { color: busynessColors[selectedAvailability.busyness_level] }]}>
                                    {busynessLabels[selectedAvailability.busyness_level]}
                                </Text>
                            </View>
                        )}

                        {selectedTasks.length > 0 ? (
                            <View style={styles.tasksList}>
                                {selectedTasks.map(task => (
                                    <View
                                        key={task.id}
                                        style={[styles.taskItem, { borderColor: theme.border }]}
                                    >
                                        <View style={[
                                            styles.taskDot,
                                            { backgroundColor: task.is_completed ? theme.success : theme.primary }
                                        ]} />
                                        <Text style={[
                                            styles.taskText,
                                            {
                                                color: task.is_completed ? theme.textSecondary : theme.text,
                                                textDecorationLine: task.is_completed ? 'line-through' : 'none'
                                            }
                                        ]}>
                                            {task.routine_title}
                                        </Text>
                                    </View>
                                ))}
                            </View>
                        ) : (
                            <Text style={[styles.noTasksText, { color: theme.textSecondary }]}>
                                Ingen oppgaver denne dagen
                            </Text>
                        )}
                    </>
                ) : (
                    <Text style={[styles.noTasksText, { color: theme.textSecondary }]}>
                        Velg en dag for å se detaljer
                    </Text>
                )}
            </View>

            {/* Legend */}
            <View style={styles.legend}>
                {(Object.keys(busynessLabels) as BusynessLevel[]).map(level => (
                    <View key={level} style={styles.legendItem}>
                        <View style={[styles.legendDot, { backgroundColor: busynessColors[level] }]} />
                        <Text style={[styles.legendText, { color: theme.textSecondary }]}>
                            {busynessLabels[level]}
                        </Text>
                    </View>
                ))}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    loadingText: {
        textAlign: 'center',
        marginTop: 50,
        fontSize: 16,
    },
    detailsContainer: {
        flex: 1,
        margin: 16,
        padding: 16,
        borderWidth: 1,
    },
    selectedDateText: {
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 8,
        textTransform: 'capitalize',
    },
    availabilityBadge: {
        alignSelf: 'flex-start',
        paddingHorizontal: 12,
        paddingVertical: 4,
        marginBottom: 12,
    },
    availabilityText: {
        fontSize: 13,
        fontWeight: '600',
    },
    tasksList: {
        gap: 8,
    },
    taskItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderWidth: 1,
    },
    taskDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 10,
    },
    taskText: {
        fontSize: 15,
    },
    noTasksText: {
        fontSize: 14,
        textAlign: 'center',
        marginTop: 20,
    },
    legend: {
        flexDirection: 'row',
        justifyContent: 'center',
        flexWrap: 'wrap',
        padding: 12,
        gap: 16,
    },
    legendItem: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    legendDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        marginRight: 6,
    },
    legendText: {
        fontSize: 12,
    },
});
