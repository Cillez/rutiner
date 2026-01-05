import axios, { AxiosInstance } from 'axios';
import {
    Category,
    Routine,
    ScheduledTask,
    DayAvailability,
    Settings,
    Stats,
    BusynessLevel
} from '../types';

// IMPORTANT: Change this to your computer's local IP when testing on phone
// Find your IP with: ipconfig (Windows) or ifconfig (Mac/Linux)
const API_BASE_URL = 'http://192.168.1.100:3001';

class ApiService {
    private client: AxiosInstance;

    constructor() {
        this.client = axios.create({
            baseURL: API_BASE_URL,
            timeout: 10000,
            headers: {
                'Content-Type': 'application/json',
            },
        });
    }

    // Health check
    async healthCheck(): Promise<boolean> {
        try {
            const response = await this.client.get('/api/health');
            return response.data.status === 'ok';
        } catch {
            return false;
        }
    }

    // ============================================
    // CATEGORIES
    // ============================================

    async getCategories(): Promise<Category[]> {
        const response = await this.client.get('/api/categories');
        return response.data;
    }

    async createCategory(data: { name: string; color?: string; icon?: string }): Promise<Category> {
        const response = await this.client.post('/api/categories', data);
        return response.data;
    }

    async deleteCategory(id: string): Promise<void> {
        await this.client.delete(`/api/categories/${id}`);
    }

    // ============================================
    // ROUTINES
    // ============================================

    async getRoutines(): Promise<Routine[]> {
        const response = await this.client.get('/api/routines');
        return response.data;
    }

    async createRoutine(data: {
        title: string;
        duration_minutes: number;
        description?: string;
        category_id?: string;
        priority?: 1 | 2 | 3;
        recurrence_pattern?: string;
    }): Promise<Routine> {
        const response = await this.client.post('/api/routines', data);
        return response.data;
    }

    async updateRoutine(id: string, data: Partial<Routine>): Promise<void> {
        await this.client.put(`/api/routines/${id}`, data);
    }

    async deleteRoutine(id: string): Promise<void> {
        await this.client.delete(`/api/routines/${id}`);
    }

    // ============================================
    // SCHEDULE
    // ============================================

    async getSchedule(startDate?: string, endDate?: string): Promise<ScheduledTask[]> {
        const params: Record<string, string> = {};
        if (startDate) params.start_date = startDate;
        if (endDate) params.end_date = endDate;
        const response = await this.client.get('/api/schedule', { params });
        return response.data;
    }

    async generateSchedule(planningWeeks: number): Promise<{ message: string; tasks_created: number }> {
        const response = await this.client.post('/api/schedule/generate', { planning_weeks: planningWeeks });
        return response.data;
    }

    async toggleTaskComplete(id: string): Promise<{ is_completed: boolean }> {
        const response = await this.client.put(`/api/schedule/${id}/complete`);
        return response.data;
    }

    async updateTaskNotes(id: string, notes: string): Promise<void> {
        await this.client.put(`/api/schedule/${id}/notes`, { notes });
    }

    async rescheduleTask(id: string, newDate: string): Promise<void> {
        await this.client.put(`/api/schedule/${id}/reschedule`, { new_date: newDate });
    }

    // ============================================
    // AVAILABILITY
    // ============================================

    async getAvailability(startDate?: string, endDate?: string): Promise<DayAvailability[]> {
        const params: Record<string, string> = {};
        if (startDate) params.start_date = startDate;
        if (endDate) params.end_date = endDate;
        const response = await this.client.get('/api/availability', { params });
        return response.data;
    }

    async setAvailability(date: string, busynessLevel: BusynessLevel): Promise<void> {
        await this.client.put('/api/availability', { date, busyness_level: busynessLevel });
    }

    // ============================================
    // SETTINGS
    // ============================================

    async getSettings(): Promise<Settings> {
        const response = await this.client.get('/api/settings');
        return response.data;
    }

    async updateSetting(key: keyof Settings, value: string): Promise<void> {
        await this.client.put(`/api/settings/${key}`, { value });
    }

    // ============================================
    // STATS
    // ============================================

    async getStats(): Promise<Stats> {
        const response = await this.client.get('/api/stats');
        return response.data;
    }

    // ============================================
    // EXPORT
    // ============================================

    async exportData(): Promise<object> {
        const response = await this.client.get('/api/export');
        return response.data;
    }
}

export const api = new ApiService();
export default api;
