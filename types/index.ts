// Type definitions for Rutiner app

export interface Category {
    id: string;
    name: string;
    color: string;
    icon: string;
    created_at?: string;
}

export interface Routine {
    id: string;
    title: string;
    duration_minutes: number;
    description?: string | null;
    category_id: string;
    priority: 1 | 2 | 3;
    recurrence_pattern?: string | null;
    created_at?: string;
    updated_at?: string;
    // Joined fields
    category_name?: string;
    category_color?: string;
    category_icon?: string;
}

export interface ScheduledTask {
    id: string;
    routine_id: string;
    routine_title: string;
    scheduled_date: string;
    is_completed: boolean;
    completed_at?: string | null;
    notes?: string | null;
    created_at?: string;
}

export type BusynessLevel = 'off' | 'light' | 'normal' | 'busy';

export interface DayAvailability {
    id: string;
    date: string;
    busyness_level: BusynessLevel;
    created_at?: string;
    updated_at?: string;
}

export interface Settings {
    planning_weeks: string;
    theme: 'dark' | 'light';
    notifications_enabled: string;
    notification_time: string;
}

export interface DailyStats {
    date: string;
    tasks_scheduled: number;
    tasks_completed: number;
}

export interface Stats {
    current_streak: number;
    total_tasks: number;
    completed_tasks: number;
    weekly_completion_rate: number;
    daily_stats: DailyStats[];
}
