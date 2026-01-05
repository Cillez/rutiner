import React, { useEffect, useState, useCallback } from 'react';
import { StyleSheet, ScrollView, View, Text, RefreshControl, Dimensions } from 'react-native';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import api from '@/services/api';
import { Stats } from '@/types';
import FontAwesome from '@expo/vector-icons/FontAwesome';

export default function StatsScreen() {
    const colorScheme = useColorScheme() ?? 'dark';
    const theme = Colors[colorScheme];

    const [stats, setStats] = useState<Stats | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const loadData = useCallback(async () => {
        try {
            const data = await api.getStats();
            setStats(data);
        } catch (error) {
            console.error('Failed to load stats:', error);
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

    if (loading) {
        return (
            <View style={[styles.container, { backgroundColor: theme.background }]}>
                <Text style={[styles.loadingText, { color: theme.textSecondary }]}>Laster statistikk...</Text>
            </View>
        );
    }

    if (!stats) {
        return (
            <View style={[styles.container, { backgroundColor: theme.background }]}>
                <Text style={[styles.loadingText, { color: theme.textSecondary }]}>Kunne ikke laste statistikk</Text>
            </View>
        );
    }

    const completionRate = stats.total_tasks > 0
        ? Math.round((stats.completed_tasks / stats.total_tasks) * 100)
        : 0;

    return (
        <ScrollView
            style={[styles.container, { backgroundColor: theme.background }]}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
            <View style={styles.content}>
                {/* Streak Card */}
                <View style={[styles.streakCard, { backgroundColor: theme.tint + '20' }]}>
                    <FontAwesome name="fire" size={48} color={theme.tint} />
                    <Text style={[styles.streakNumber, { color: theme.tint }]}>{stats.current_streak}</Text>
                    <Text style={[styles.streakLabel, { color: theme.text }]}>
                        {stats.current_streak === 1 ? 'dag på rad' : 'dager på rad'}
                    </Text>
                </View>

                {/* Stats Grid */}
                <View style={styles.statsGrid}>
                    <View style={[styles.statCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                        <Text style={[styles.statNumber, { color: theme.primary }]}>{stats.total_tasks}</Text>
                        <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Totalt oppgaver</Text>
                    </View>

                    <View style={[styles.statCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                        <Text style={[styles.statNumber, { color: theme.success }]}>{stats.completed_tasks}</Text>
                        <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Fullført</Text>
                    </View>

                    <View style={[styles.statCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                        <Text style={[styles.statNumber, { color: theme.warning }]}>{completionRate}%</Text>
                        <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Fullføringsrate</Text>
                    </View>

                    <View style={[styles.statCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                        <Text style={[styles.statNumber, { color: theme.primary }]}>{stats.weekly_completion_rate}%</Text>
                        <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Denne uken</Text>
                    </View>
                </View>

                {/* Weekly Progress */}
                <View style={[styles.progressSection, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    <Text style={[styles.sectionTitle, { color: theme.text }]}>Siste 7 dager</Text>

                    <View style={styles.progressBar}>
                        <View
                            style={[
                                styles.progressFill,
                                {
                                    width: `${stats.weekly_completion_rate}%`,
                                    backgroundColor: theme.tint
                                }
                            ]}
                        />
                    </View>
                    <Text style={[styles.progressText, { color: theme.textSecondary }]}>
                        {stats.weekly_completion_rate}% fullført
                    </Text>
                </View>

                {/* Daily Stats Chart (simple bars) */}
                {stats.daily_stats.length > 0 && (
                    <View style={[styles.chartSection, { backgroundColor: theme.card, borderColor: theme.border }]}>
                        <Text style={[styles.sectionTitle, { color: theme.text }]}>Daglig aktivitet</Text>
                        <View style={styles.chartContainer}>
                            {stats.daily_stats.slice(-7).map((day, index) => {
                                const rate = day.tasks_scheduled > 0
                                    ? (day.tasks_completed / day.tasks_scheduled) * 100
                                    : 0;
                                const dateStr = new Date(day.date).toLocaleDateString('nb-NO', { weekday: 'short' });

                                return (
                                    <View key={index} style={styles.chartBar}>
                                        <View style={styles.barContainer}>
                                            <View
                                                style={[
                                                    styles.bar,
                                                    {
                                                        height: `${Math.max(rate, 5)}%`,
                                                        backgroundColor: rate === 100 ? theme.success : theme.primary
                                                    }
                                                ]}
                                            />
                                        </View>
                                        <Text style={[styles.barLabel, { color: theme.textSecondary }]}>
                                            {dateStr}
                                        </Text>
                                    </View>
                                );
                            })}
                        </View>
                    </View>
                )}

                {/* Motivational Message */}
                <View style={styles.motivationSection}>
                    {stats.current_streak >= 7 ? (
                        <Text style={[styles.motivationText, { color: theme.success }]}>
                            🌟 Fantastisk! Du har holdt det gående i {stats.current_streak} dager!
                        </Text>
                    ) : stats.current_streak >= 3 ? (
                        <Text style={[styles.motivationText, { color: theme.tint }]}>
                            💪 Bra jobbet! Fortsett sånn!
                        </Text>
                    ) : (
                        <Text style={[styles.motivationText, { color: theme.textSecondary }]}>
                            🎯 Fullfør alle oppgaver i dag for å bygge din streak!
                        </Text>
                    )}
                </View>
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
    streakCard: {
        alignItems: 'center',
        padding: 30,
        marginBottom: 20,
    },
    streakNumber: {
        fontSize: 56,
        fontWeight: '800',
        marginTop: 10,
    },
    streakLabel: {
        fontSize: 16,
        fontWeight: '500',
    },
    statsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
        marginBottom: 20,
    },
    statCard: {
        width: (Dimensions.get('window').width - 48) / 2 - 5,
        padding: 20,
        alignItems: 'center',
        borderWidth: 1,
    },
    statNumber: {
        fontSize: 32,
        fontWeight: '700',
    },
    statLabel: {
        fontSize: 13,
        marginTop: 4,
    },
    progressSection: {
        padding: 20,
        borderWidth: 1,
        marginBottom: 20,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 12,
    },
    progressBar: {
        height: 12,
        backgroundColor: '#333',
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
    },
    progressText: {
        fontSize: 13,
        marginTop: 8,
    },
    chartSection: {
        padding: 20,
        borderWidth: 1,
        marginBottom: 20,
    },
    chartContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        height: 120,
        alignItems: 'flex-end',
    },
    chartBar: {
        flex: 1,
        alignItems: 'center',
    },
    barContainer: {
        height: 80,
        width: '70%',
        justifyContent: 'flex-end',
        backgroundColor: '#222',
    },
    bar: {
        width: '100%',
    },
    barLabel: {
        fontSize: 10,
        marginTop: 6,
        textTransform: 'capitalize',
    },
    motivationSection: {
        padding: 20,
        alignItems: 'center',
    },
    motivationText: {
        fontSize: 15,
        textAlign: 'center',
        fontWeight: '500',
    },
});
