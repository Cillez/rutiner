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
import Colors, { priorityColors, priorityLabels } from '@/constants/Colors';
import api from '@/services/api';
import { Routine, Category } from '@/types';
import FontAwesome from '@expo/vector-icons/FontAwesome';

export default function RoutinesScreen() {
    const colorScheme = useColorScheme() ?? 'dark';
    const theme = Colors[colorScheme];

    const [routines, setRoutines] = useState<Routine[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingRoutine, setEditingRoutine] = useState<Routine | null>(null);

    // Form state
    const [title, setTitle] = useState('');
    const [duration, setDuration] = useState('');
    const [description, setDescription] = useState('');
    const [categoryId, setCategoryId] = useState('default');
    const [priority, setPriority] = useState<1 | 2 | 3>(2);

    const loadData = useCallback(async () => {
        try {
            const [routinesData, categoriesData] = await Promise.all([
                api.getRoutines(),
                api.getCategories()
            ]);
            setRoutines(routinesData);
            setCategories(categoriesData);
        } catch (error) {
            console.error('Failed to load routines:', error);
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

    const resetForm = () => {
        setTitle('');
        setDuration('');
        setDescription('');
        setCategoryId('default');
        setPriority(2);
        setEditingRoutine(null);
    };

    const openAddModal = () => {
        resetForm();
        setModalVisible(true);
    };

    const openEditModal = (routine: Routine) => {
        setEditingRoutine(routine);
        setTitle(routine.title);
        setDuration(routine.duration_minutes.toString());
        setDescription(routine.description || '');
        setCategoryId(routine.category_id);
        setPriority(routine.priority);
        setModalVisible(true);
    };

    const handleSave = async () => {
        if (!title.trim() || !duration) {
            Alert.alert('Feil', 'Tittel og varighet er påkrevd');
            return;
        }

        const durationNum = parseInt(duration);
        if (isNaN(durationNum) || durationNum <= 0) {
            Alert.alert('Feil', 'Ugyldig varighet');
            return;
        }

        try {
            if (editingRoutine) {
                await api.updateRoutine(editingRoutine.id, {
                    title,
                    duration_minutes: durationNum,
                    description: description || undefined,
                    category_id: categoryId,
                    priority,
                });
            } else {
                await api.createRoutine({
                    title,
                    duration_minutes: durationNum,
                    description: description || undefined,
                    category_id: categoryId,
                    priority,
                });
            }
            setModalVisible(false);
            loadData();
        } catch (error) {
            Alert.alert('Feil', 'Kunne ikke lagre rutine');
        }
    };

    const handleDelete = (routine: Routine) => {
        Alert.alert(
            'Slett rutine',
            `Er du sikker på at du vil slette "${routine.title}"?`,
            [
                { text: 'Avbryt', style: 'cancel' },
                {
                    text: 'Slett',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await api.deleteRoutine(routine.id);
                            loadData();
                        } catch (error) {
                            Alert.alert('Feil', 'Kunne ikke slette rutine');
                        }
                    }
                }
            ]
        );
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
                style={[styles.addButton, { backgroundColor: theme.tint }]}
                onPress={openAddModal}
            >
                <FontAwesome name="plus" size={16} color="#000" />
                <Text style={styles.addButtonText}>Legg til ny rutine</Text>
            </TouchableOpacity>

            {routines.length === 0 ? (
                <View style={styles.emptyState}>
                    <FontAwesome name="list" size={64} color={theme.textSecondary} />
                    <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                        Ingen rutiner lagt til ennå.{'\n'}Trykk på knappen over for å legge til.
                    </Text>
                </View>
            ) : (
                <ScrollView
                    style={styles.scrollView}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
                >
                    {routines.map(routine => (
                        <TouchableOpacity
                            key={routine.id}
                            style={[styles.routineCard, { backgroundColor: theme.card, borderColor: theme.border }]}
                            onPress={() => openEditModal(routine)}
                        >
                            <View style={styles.routineHeader}>
                                <View style={[styles.priorityBadge, { backgroundColor: priorityColors[routine.priority] + '30' }]}>
                                    <Text style={[styles.priorityText, { color: priorityColors[routine.priority] }]}>
                                        {priorityLabels[routine.priority]}
                                    </Text>
                                </View>
                                <TouchableOpacity onPress={() => handleDelete(routine)}>
                                    <FontAwesome name="trash-o" size={18} color={theme.danger} />
                                </TouchableOpacity>
                            </View>
                            <Text style={[styles.routineTitle, { color: theme.text }]}>{routine.title}</Text>
                            <View style={styles.routineMeta}>
                                <Text style={[styles.routineDuration, { color: theme.textSecondary }]}>
                                    ⏱ {routine.duration_minutes} min
                                </Text>
                                {routine.category_name && (
                                    <View style={[styles.categoryBadge, { backgroundColor: routine.category_color + '30' }]}>
                                        <Text style={[styles.categoryText, { color: routine.category_color }]}>
                                            {routine.category_name}
                                        </Text>
                                    </View>
                                )}
                            </View>
                            {routine.description && (
                                <Text style={[styles.routineDescription, { color: theme.textSecondary }]}>
                                    {routine.description}
                                </Text>
                            )}
                        </TouchableOpacity>
                    ))}
                    <View style={{ height: 40 }} />
                </ScrollView>
            )}

            {/* Add/Edit Modal */}
            <Modal
                visible={modalVisible}
                transparent
                animationType="slide"
                onRequestClose={() => setModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
                        <Text style={[styles.modalTitle, { color: theme.text }]}>
                            {editingRoutine ? 'Rediger rutine' : 'Ny rutine'}
                        </Text>

                        <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Tittel *</Text>
                        <TextInput
                            style={[styles.textInput, { color: theme.text, borderColor: theme.border }]}
                            value={title}
                            onChangeText={setTitle}
                            placeholder="F.eks. Klesvask"
                            placeholderTextColor={theme.textSecondary}
                        />

                        <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Varighet (minutter) *</Text>
                        <TextInput
                            style={[styles.textInput, { color: theme.text, borderColor: theme.border }]}
                            value={duration}
                            onChangeText={setDuration}
                            placeholder="30"
                            placeholderTextColor={theme.textSecondary}
                            keyboardType="number-pad"
                        />

                        <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Beskrivelse</Text>
                        <TextInput
                            style={[styles.textInput, styles.multilineInput, { color: theme.text, borderColor: theme.border }]}
                            value={description}
                            onChangeText={setDescription}
                            placeholder="Valgfri beskrivelse"
                            placeholderTextColor={theme.textSecondary}
                            multiline
                        />

                        <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Prioritet</Text>
                        <View style={styles.prioritySelector}>
                            {([1, 2, 3] as const).map(p => (
                                <TouchableOpacity
                                    key={p}
                                    style={[
                                        styles.priorityOption,
                                        {
                                            backgroundColor: priority === p ? priorityColors[p] + '30' : theme.background,
                                            borderColor: priority === p ? priorityColors[p] : theme.border
                                        }
                                    ]}
                                    onPress={() => setPriority(p)}
                                >
                                    <Text style={{ color: priority === p ? priorityColors[p] : theme.text }}>
                                        {priorityLabels[p]}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Kategori</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categorySelector}>
                            {categories.map(cat => (
                                <TouchableOpacity
                                    key={cat.id}
                                    style={[
                                        styles.categoryOption,
                                        {
                                            backgroundColor: categoryId === cat.id ? cat.color + '30' : theme.background,
                                            borderColor: categoryId === cat.id ? cat.color : theme.border
                                        }
                                    ]}
                                    onPress={() => setCategoryId(cat.id)}
                                >
                                    <Text style={{ color: categoryId === cat.id ? cat.color : theme.text }}>
                                        {cat.name}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>

                        <View style={styles.modalButtons}>
                            <TouchableOpacity
                                style={[styles.modalButton, { backgroundColor: theme.border }]}
                                onPress={() => setModalVisible(false)}
                            >
                                <Text style={{ color: theme.text }}>Avbryt</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.modalButton, { backgroundColor: theme.tint }]}
                                onPress={handleSave}
                            >
                                <Text style={{ color: '#000' }}>Lagre</Text>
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
    addButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 14,
        margin: 16,
        marginBottom: 0,
        gap: 8,
    },
    addButtonText: {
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
    routineCard: {
        padding: 16,
        marginBottom: 10,
        borderWidth: 1,
    },
    routineHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    priorityBadge: {
        paddingHorizontal: 10,
        paddingVertical: 3,
    },
    priorityText: {
        fontSize: 12,
        fontWeight: '600',
    },
    routineTitle: {
        fontSize: 17,
        fontWeight: '600',
        marginBottom: 6,
    },
    routineMeta: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    routineDuration: {
        fontSize: 13,
    },
    categoryBadge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
    },
    categoryText: {
        fontSize: 12,
        fontWeight: '500',
    },
    routineDescription: {
        fontSize: 13,
        marginTop: 8,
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
        maxHeight: '90%',
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '700',
        marginBottom: 20,
    },
    inputLabel: {
        fontSize: 13,
        marginBottom: 6,
        marginTop: 10,
    },
    textInput: {
        borderWidth: 1,
        padding: 12,
        fontSize: 15,
    },
    multilineInput: {
        minHeight: 60,
        textAlignVertical: 'top',
    },
    prioritySelector: {
        flexDirection: 'row',
        gap: 8,
    },
    priorityOption: {
        flex: 1,
        padding: 10,
        alignItems: 'center',
        borderWidth: 1,
    },
    categorySelector: {
        flexGrow: 0,
    },
    categoryOption: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        marginRight: 8,
        borderWidth: 1,
    },
    modalButtons: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        marginTop: 24,
        gap: 10,
    },
    modalButton: {
        paddingHorizontal: 20,
        paddingVertical: 10,
    },
});
