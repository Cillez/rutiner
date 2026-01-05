import React, { useEffect, useState, useCallback } from 'react';
import {
    StyleSheet,
    ScrollView,
    View,
    Text,
    TouchableOpacity,
    Alert,
    Share
} from 'react-native';
import { useColorScheme } from '@/components/useColorScheme';
import Colors, { busynessColors, busynessLabels } from '@/constants/Colors';
import api from '@/services/api';
import { Settings, DayAvailability, BusynessLevel } from '@/types';
import FontAwesome from '@expo/vector-icons/FontAwesome';

export default function SettingsScreen() {
    const colorScheme = useColorScheme() ?? 'dark';
    const theme = Colors[colorScheme];

    const [settings, setSettings] = useState<Settings | null>(null);
    const [availability, setAvailability] = useState<DayAvailability[]>([]);
    const [loading, setLoading] = useState(true);

    const loadData = useCallback(async () => {
        try {
            const today = new Date();
            const endDate = new Date();
            endDate.setDate(endDate.getDate() + 28);

            const [settingsData, availData] = await Promise.all([
                api.getSettings(),
                api.getAvailability(today.toISOString().split('T')[0], endDate.toISOString().split('T')[0])
            ]);
            setSettings(settingsData);
            setAvailability(availData);
        } catch (error) {
            console.error('Failed to load settings:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const handleUpdateWeeks = async (weeks: number) => {
        try {
            await api.updateSetting('planning_weeks', weeks.toString());
            setSettings(prev => prev ? { ...prev, planning_weeks: weeks.toString() } : null);
        } catch (error) {
            Alert.alert('Feil', 'Kunne ikke oppdatere innstilling');
        }
    };

    const handleUpdateTheme = async (newTheme: 'dark' | 'light') => {
        try {
            await api.updateSetting('theme', newTheme);
            setSettings(prev => prev ? { ...prev, theme: newTheme } : null);
        } catch (error) {
            Alert.alert('Feil', 'Kunne ikke oppdatere tema');
        }
    };

    const handleUpdateAvailability = async (date: string, level: BusynessLevel) => {
        try {
            await api.setAvailability(date, level);
            setAvailability(prev => {
                const existing = prev.find(a => {
                    const d = typeof a.date === 'string' ? a.date.split('T')[0] : a.date;
                    return d === date;
                });
                if (existing) {
                    return prev.map(a => {
                        const d = typeof a.date === 'string' ? a.date.split('T')[0] : a.date;
                        return d === date ? { ...a, busyness_level: level } : a;
                    });
                }
                return [...prev, { id: '', date, busyness_level: level }];
            });
        } catch (error) {
            Alert.alert('Feil', 'Kunne ikke oppdatere tilgjengelighet');
        }
    };

    const handleExport = async () => {
        try {
            const data = await api.exportData();
            const jsonString = JSON.stringify(data, null, 2);
            await Share.share({
                message: jsonString,
                title: 'Rutiner Backup',
            });
        } catch (error) {
            Alert.alert('Feil', 'Kunne ikke eksportere data');
        }
    };

    // Generate dates for the next 4 weeks
    const generateDates = () => {
        const dates: Date[] = [];
        const today = new Date();
        const planningDays = parseInt(settings?.planning_weeks || '1') * 7;

        for (let i = 0; i < planningDays; i++) {
            const date = new Date(today);
            date.setDate(date.getDate() + i);
            dates.push(date);
        }
        return dates;
    };

    const getAvailabilityForDate = (date: Date): BusynessLevel => {
        const dateStr = date.toISOString().split('T')[0];
        const found = availability.find(a => {
            const d = typeof a.date === 'string' ? a.date.split('T')[0] : a.date;
            return d === dateStr;
        });
        return found?.busyness_level || 'normal';
    };

    const formatDate = (date: Date) => {
        const days = ['søn', 'man', 'tir', 'ons', 'tor', 'fre', 'lør'];
        return `${days[date.getDay()]} ${date.getDate()}.${date.getMonth() + 1}`;
    };

    if (loading) {
        return (
            <View style={[styles.container, { backgroundColor: theme.background }]}>
                <Text style={[styles.loadingText, { color: theme.textSecondary }]}>Laster...</Text>
            </View>
        );
    }

    const busynessLevels: BusynessLevel[] = ['off', 'light', 'normal', 'busy'];

    return (
        <ScrollView style={[styles.container, { backgroundColor: theme.background }]}>
            <View style={styles.content}>
                {/* Planning Weeks */}
                <View style={[styles.section, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    <Text style={[styles.sectionTitle, { color: theme.text }]}>
                        Planleggingsperiode
                    </Text>
                    <Text style={[styles.sectionDescription, { color: theme.textSecondary }]}>
                        Hvor mange uker frem i tid vil du planlegge?
                    </Text>
                    <View style={styles.weeksSelector}>
                        {[1, 2, 3, 4].map(weeks => (
                            <TouchableOpacity
                                key={weeks}
                                style={[
                                    styles.weekOption,
                                    {
                                        backgroundColor: parseInt(settings?.planning_weeks || '1') === weeks
                                            ? theme.tint
                                            : theme.background,
                                        borderColor: theme.border
                                    }
                                ]}
                                onPress={() => handleUpdateWeeks(weeks)}
                            >
                                <Text style={{
                                    color: parseInt(settings?.planning_weeks || '1') === weeks
                                        ? '#000'
                                        : theme.text
                                }}>
                                    {weeks} {weeks === 1 ? 'uke' : 'uker'}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>

                {/* Theme */}
                <View style={[styles.section, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    <Text style={[styles.sectionTitle, { color: theme.text }]}>Tema</Text>
                    <View style={styles.themeSelector}>
                        <TouchableOpacity
                            style={[
                                styles.themeOption,
                                {
                                    backgroundColor: settings?.theme === 'dark' ? theme.tint : theme.background,
                                    borderColor: theme.border
                                }
                            ]}
                            onPress={() => handleUpdateTheme('dark')}
                        >
                            <FontAwesome name="moon-o" size={16} color={settings?.theme === 'dark' ? '#000' : theme.text} />
                            <Text style={{ color: settings?.theme === 'dark' ? '#000' : theme.text, marginLeft: 8 }}>
                                Mørk
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[
                                styles.themeOption,
                                {
                                    backgroundColor: settings?.theme === 'light' ? theme.tint : theme.background,
                                    borderColor: theme.border
                                }
                            ]}
                            onPress={() => handleUpdateTheme('light')}
                        >
                            <FontAwesome name="sun-o" size={16} color={settings?.theme === 'light' ? '#000' : theme.text} />
                            <Text style={{ color: settings?.theme === 'light' ? '#000' : theme.text, marginLeft: 8 }}>
                                Lys
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Availability */}
                <View style={[styles.section, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    <Text style={[styles.sectionTitle, { color: theme.text }]}>
                        Din tilgjengelighet
                    </Text>
                    <Text style={[styles.sectionDescription, { color: theme.textSecondary }]}>
                        Sett hvor travel du er for å optimere planen
                    </Text>

                    {/* Legend */}
                    <View style={styles.legend}>
                        {busynessLevels.map(level => (
                            <View key={level} style={styles.legendItem}>
                                <View style={[styles.legendDot, { backgroundColor: busynessColors[level] }]} />
                                <Text style={[styles.legendText, { color: theme.textSecondary }]}>
                                    {busynessLabels[level]}
                                </Text>
                            </View>
                        ))}
                    </View>

                    {/* Availability List */}
                    <View style={styles.availabilityList}>
                        {generateDates().map(date => {
                            const dateStr = date.toISOString().split('T')[0];
                            const currentLevel = getAvailabilityForDate(date);

                            return (
                                <View key={dateStr} style={[styles.availabilityRow, { borderColor: theme.border }]}>
                                    <Text style={[styles.dateText, { color: theme.text }]}>
                                        {formatDate(date)}
                                    </Text>
                                    <View style={styles.levelButtons}>
                                        {busynessLevels.map(level => (
                                            <TouchableOpacity
                                                key={level}
                                                style={[
                                                    styles.levelButton,
                                                    {
                                                        backgroundColor: currentLevel === level
                                                            ? busynessColors[level]
                                                            : 'transparent',
                                                        borderColor: busynessColors[level]
                                                    }
                                                ]}
                                                onPress={() => handleUpdateAvailability(dateStr, level)}
                                            >
                                                <Text style={{
                                                    color: currentLevel === level ? '#000' : busynessColors[level],
                                                    fontSize: 10,
                                                    fontWeight: '600'
                                                }}>
                                                    {busynessLabels[level].slice(0, 3)}
                                                </Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                </View>
                            );
                        })}
                    </View>
                </View>

                {/* Export */}
                <TouchableOpacity
                    style={[styles.exportButton, { backgroundColor: theme.primary }]}
                    onPress={handleExport}
                >
                    <FontAwesome name="download" size={16} color="#fff" />
                    <Text style={styles.exportButtonText}>Eksporter data</Text>
                </TouchableOpacity>

                <View style={{ height: 40 }} />
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    content: {
        padding: 16,
    },
    loadingText: {
        textAlign: 'center',
        marginTop: 50,
        fontSize: 16,
    },
    section: {
        padding: 16,
        borderWidth: 1,
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 17,
        fontWeight: '600',
        marginBottom: 4,
    },
    sectionDescription: {
        fontSize: 13,
        marginBottom: 16,
    },
    weeksSelector: {
        flexDirection: 'row',
        gap: 8,
    },
    weekOption: {
        flex: 1,
        padding: 12,
        alignItems: 'center',
        borderWidth: 1,
    },
    themeSelector: {
        flexDirection: 'row',
        gap: 10,
    },
    themeOption: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 12,
        borderWidth: 1,
    },
    legend: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
        marginBottom: 16,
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
    availabilityList: {
        gap: 8,
    },
    availabilityRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 8,
        borderBottomWidth: 1,
    },
    dateText: {
        fontSize: 14,
        fontWeight: '500',
        width: 80,
    },
    levelButtons: {
        flexDirection: 'row',
        gap: 6,
    },
    levelButton: {
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderWidth: 1,
    },
    exportButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 14,
        gap: 8,
    },
    exportButtonText: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 15,
    },
});
