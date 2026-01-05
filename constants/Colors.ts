// Color palette for Rutiner app

const tintColorLight = '#0a7ea4';
const tintColorDark = '#4ade80';

export default {
  light: {
    text: '#11181C',
    textSecondary: '#687076',
    background: '#fff',
    backgroundSecondary: '#f5f5f5',
    tint: tintColorLight,
    icon: '#687076',
    tabIconDefault: '#687076',
    tabIconSelected: tintColorLight,
    border: '#e5e5e5',
    card: '#fff',
    success: '#22c55e',
    warning: '#f59e0b',
    danger: '#ef4444',
    primary: '#3b82f6',
  },
  dark: {
    text: '#ECEDEE',
    textSecondary: '#9BA1A6',
    background: '#151718',
    backgroundSecondary: '#1e2022',
    tint: tintColorDark,
    icon: '#9BA1A6',
    tabIconDefault: '#9BA1A6',
    tabIconSelected: tintColorDark,
    border: '#2e3133',
    card: '#1e2022',
    success: '#22c55e',
    warning: '#f59e0b',
    danger: '#ef4444',
    primary: '#60a5fa',
  },
};

// Busyness level colors
export const busynessColors = {
  off: '#22c55e',     // Green - free day
  light: '#60a5fa',   // Blue - light schedule
  normal: '#f59e0b',  // Orange - normal
  busy: '#ef4444',    // Red - busy
};

// Priority colors
export const priorityColors = {
  1: '#ef4444',  // High - Red
  2: '#f59e0b',  // Medium - Orange
  3: '#22c55e',  // Low - Green
};

// Busyness labels in Norwegian
export const busynessLabels = {
  off: 'Fri',
  light: 'Litt travel',
  normal: 'Normal',
  busy: 'Veldig travel',
};

// Priority labels in Norwegian  
export const priorityLabels = {
  1: 'Høy',
  2: 'Medium',
  3: 'Lav',
};
