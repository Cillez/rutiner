-- Rutiner Database Schema
-- MySQL database for the Rutiner React Native app

-- Categories table (for organizing routines)
CREATE TABLE IF NOT EXISTS categories (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    color VARCHAR(7) DEFAULT '#6B7280',
    icon VARCHAR(50) DEFAULT 'list',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert default categories
INSERT INTO categories (id, name, color, icon) VALUES
('default', 'Generelt', '#6B7280', 'list'),
('cleaning', 'Rengjøring', '#10B981', 'sparkles'),
('fitness', 'Trening', '#F59E0B', 'fitness'),
('cooking', 'Matlaging', '#EF4444', 'restaurant'),
('work', 'Jobb', '#3B82F6', 'briefcase');

-- Routines table
CREATE TABLE IF NOT EXISTS routines (
    id VARCHAR(36) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    duration_minutes INT NOT NULL,
    description TEXT,
    category_id VARCHAR(36) DEFAULT 'default',
    priority INT DEFAULT 2 CHECK (priority BETWEEN 1 AND 3),
    recurrence_pattern VARCHAR(50) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
);

-- Scheduled tasks table
CREATE TABLE IF NOT EXISTS scheduled_tasks (
    id VARCHAR(36) PRIMARY KEY,
    routine_id VARCHAR(36) NOT NULL,
    routine_title VARCHAR(255) NOT NULL,
    scheduled_date DATE NOT NULL,
    is_completed BOOLEAN DEFAULT FALSE,
    completed_at TIMESTAMP NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (routine_id) REFERENCES routines(id) ON DELETE CASCADE,
    INDEX idx_date (scheduled_date),
    INDEX idx_routine (routine_id)
);

-- Day availability table
CREATE TABLE IF NOT EXISTS day_availability (
    id VARCHAR(36) PRIMARY KEY,
    date DATE NOT NULL UNIQUE,
    busyness_level ENUM('off', 'light', 'normal', 'busy') DEFAULT 'normal',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_date (date)
);

-- Settings table (key-value store)
CREATE TABLE IF NOT EXISTS settings (
    setting_key VARCHAR(100) PRIMARY KEY,
    setting_value TEXT NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Insert default settings
INSERT INTO settings (setting_key, setting_value) VALUES
('planning_weeks', '1'),
('theme', 'dark'),
('notifications_enabled', 'true'),
('notification_time', '08:00');

-- Streaks/stats tracking table
CREATE TABLE IF NOT EXISTS daily_stats (
    date DATE PRIMARY KEY,
    tasks_scheduled INT DEFAULT 0,
    tasks_completed INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
