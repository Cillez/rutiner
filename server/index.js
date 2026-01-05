const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(express.json());

// MySQL Connection Pool
const pool = mysql.createPool({
  host: '152.53.148.88',
  user: 'cillez',
  password: 'totrol45',
  database: 'rutiner',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Test database connection on startup
pool.getConnection()
  .then(conn => {
    console.log('✅ Connected to MySQL database');
    conn.release();
  })
  .catch(err => {
    console.error('❌ Database connection failed:', err.message);
  });

// ============================================
// CATEGORIES ENDPOINTS
// ============================================

// Get all categories
app.get('/api/categories', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM categories ORDER BY name');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create category
app.post('/api/categories', async (req, res) => {
  try {
    const { name, color, icon } = req.body;
    const id = uuidv4();
    await pool.query(
      'INSERT INTO categories (id, name, color, icon) VALUES (?, ?, ?, ?)',
      [id, name, color || '#6B7280', icon || 'list']
    );
    res.status(201).json({ id, name, color, icon });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete category
app.delete('/api/categories/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM categories WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// ROUTINES ENDPOINTS
// ============================================

// Get all routines with category info
app.get('/api/routines', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT r.*, c.name as category_name, c.color as category_color, c.icon as category_icon
      FROM routines r
      LEFT JOIN categories c ON r.category_id = c.id
      ORDER BY r.created_at DESC
    `);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create routine
app.post('/api/routines', async (req, res) => {
  try {
    const { title, duration_minutes, description, category_id, priority, recurrence_pattern } = req.body;
    const id = uuidv4();
    await pool.query(
      `INSERT INTO routines (id, title, duration_minutes, description, category_id, priority, recurrence_pattern) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, title, duration_minutes, description || null, category_id || 'default', priority || 2, recurrence_pattern || null]
    );
    res.status(201).json({ id, title, duration_minutes, description, category_id, priority, recurrence_pattern });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update routine
app.put('/api/routines/:id', async (req, res) => {
  try {
    const { title, duration_minutes, description, category_id, priority, recurrence_pattern } = req.body;
    await pool.query(
      `UPDATE routines SET title = ?, duration_minutes = ?, description = ?, category_id = ?, priority = ?, recurrence_pattern = ? WHERE id = ?`,
      [title, duration_minutes, description, category_id, priority, recurrence_pattern, req.params.id]
    );
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete routine
app.delete('/api/routines/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM routines WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// SCHEDULE ENDPOINTS
// ============================================

// Get scheduled tasks (optionally filter by date range)
app.get('/api/schedule', async (req, res) => {
  try {
    const { start_date, end_date } = req.query;
    let query = 'SELECT * FROM scheduled_tasks';
    const params = [];
    
    if (start_date && end_date) {
      query += ' WHERE scheduled_date BETWEEN ? AND ?';
      params.push(start_date, end_date);
    }
    query += ' ORDER BY scheduled_date ASC';
    
    const [rows] = await pool.query(query, params);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Generate schedule based on availability and routines
app.post('/api/schedule/generate', async (req, res) => {
  try {
    const { planning_weeks } = req.body;
    const weeks = planning_weeks || 1;
    
    // Clear existing future tasks
    const today = new Date().toISOString().split('T')[0];
    await pool.query('DELETE FROM scheduled_tasks WHERE scheduled_date >= ? AND is_completed = FALSE', [today]);
    
    // Get all routines
    const [routines] = await pool.query('SELECT * FROM routines ORDER BY priority ASC, duration_minutes DESC');
    
    if (routines.length === 0) {
      return res.json({ message: 'No routines to schedule', tasks_created: 0 });
    }
    
    // Get availability for the planning period
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + (weeks * 7));
    const [availabilities] = await pool.query(
      'SELECT * FROM day_availability WHERE date BETWEEN ? AND ?',
      [today, endDate.toISOString().split('T')[0]]
    );
    
    // Create availability map
    const availabilityMap = {};
    availabilities.forEach(a => {
      availabilityMap[a.date.toISOString().split('T')[0]] = a.busyness_level;
    });
    
    // Generate tasks
    const tasksToInsert = [];
    const currentDate = new Date();
    
    for (let i = 0; i < weeks * 7; i++) {
      const date = new Date(currentDate);
      date.setDate(date.getDate() + i);
      const dateStr = date.toISOString().split('T')[0];
      const busyness = availabilityMap[dateStr] || 'normal';
      
      // Skip very busy days
      if (busyness === 'busy') continue;
      
      // Determine how many tasks fit based on busyness
      let maxTasks = 3;
      let maxDuration = 999;
      
      if (busyness === 'off') {
        maxTasks = 5;
        maxDuration = 999;
      } else if (busyness === 'light') {
        maxTasks = 3;
        maxDuration = 60;
      } else if (busyness === 'normal') {
        maxTasks = 2;
        maxDuration = 30;
      }
      
      let tasksAdded = 0;
      for (const routine of routines) {
        if (tasksAdded >= maxTasks) break;
        if (routine.duration_minutes > maxDuration) continue;
        
        tasksToInsert.push([
          uuidv4(),
          routine.id,
          routine.title,
          dateStr,
          false,
          null,
          null
        ]);
        tasksAdded++;
      }
    }
    
    // Batch insert tasks
    if (tasksToInsert.length > 0) {
      await pool.query(
        `INSERT INTO scheduled_tasks (id, routine_id, routine_title, scheduled_date, is_completed, completed_at, notes) VALUES ?`,
        [tasksToInsert]
      );
    }
    
    // Update daily stats
    const statsByDate = {};
    tasksToInsert.forEach(t => {
      const dateStr = t[3];
      statsByDate[dateStr] = (statsByDate[dateStr] || 0) + 1;
    });
    
    for (const [dateStr, count] of Object.entries(statsByDate)) {
      await pool.query(
        `INSERT INTO daily_stats (date, tasks_scheduled, tasks_completed) VALUES (?, ?, 0)
         ON DUPLICATE KEY UPDATE tasks_scheduled = ?`,
        [dateStr, count, count]
      );
    }
    
    res.json({ message: 'Schedule generated', tasks_created: tasksToInsert.length });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Toggle task completion
app.put('/api/schedule/:id/complete', async (req, res) => {
  try {
    const [existing] = await pool.query('SELECT * FROM scheduled_tasks WHERE id = ?', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }
    
    const task = existing[0];
    const newCompleted = !task.is_completed;
    const completedAt = newCompleted ? new Date() : null;
    
    await pool.query(
      'UPDATE scheduled_tasks SET is_completed = ?, completed_at = ? WHERE id = ?',
      [newCompleted, completedAt, req.params.id]
    );
    
    // Update daily stats
    const dateStr = task.scheduled_date.toISOString().split('T')[0];
    const increment = newCompleted ? 1 : -1;
    await pool.query(
      `UPDATE daily_stats SET tasks_completed = tasks_completed + ? WHERE date = ?`,
      [increment, dateStr]
    );
    
    res.json({ success: true, is_completed: newCompleted });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Add notes to task
app.put('/api/schedule/:id/notes', async (req, res) => {
  try {
    const { notes } = req.body;
    await pool.query('UPDATE scheduled_tasks SET notes = ? WHERE id = ?', [notes, req.params.id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Reschedule task to new date
app.put('/api/schedule/:id/reschedule', async (req, res) => {
  try {
    const { new_date } = req.body;
    await pool.query('UPDATE scheduled_tasks SET scheduled_date = ? WHERE id = ?', [new_date, req.params.id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// AVAILABILITY ENDPOINTS
// ============================================

// Get availability for date range
app.get('/api/availability', async (req, res) => {
  try {
    const { start_date, end_date } = req.query;
    let query = 'SELECT * FROM day_availability';
    const params = [];
    
    if (start_date && end_date) {
      query += ' WHERE date BETWEEN ? AND ?';
      params.push(start_date, end_date);
    }
    query += ' ORDER BY date ASC';
    
    const [rows] = await pool.query(query, params);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Set availability for a date
app.put('/api/availability', async (req, res) => {
  try {
    const { date, busyness_level } = req.body;
    const id = uuidv4();
    
    await pool.query(
      `INSERT INTO day_availability (id, date, busyness_level) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE busyness_level = ?`,
      [id, date, busyness_level, busyness_level]
    );
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// SETTINGS ENDPOINTS
// ============================================

// Get all settings
app.get('/api/settings', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM settings');
    const settings = {};
    rows.forEach(row => {
      settings[row.setting_key] = row.setting_value;
    });
    res.json(settings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update a setting
app.put('/api/settings/:key', async (req, res) => {
  try {
    const { value } = req.body;
    await pool.query(
      `INSERT INTO settings (setting_key, setting_value) VALUES (?, ?)
       ON DUPLICATE KEY UPDATE setting_value = ?`,
      [req.params.key, value, value]
    );
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// STATS ENDPOINTS
// ============================================

// Get statistics
app.get('/api/stats', async (req, res) => {
  try {
    // Get completion stats for last 30 days
    const [dailyStats] = await pool.query(`
      SELECT * FROM daily_stats 
      WHERE date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
      ORDER BY date ASC
    `);
    
    // Calculate current streak
    const [completionHistory] = await pool.query(`
      SELECT DATE(scheduled_date) as date, 
             COUNT(*) as total,
             SUM(CASE WHEN is_completed THEN 1 ELSE 0 END) as completed
      FROM scheduled_tasks
      WHERE scheduled_date <= CURDATE()
      GROUP BY DATE(scheduled_date)
      ORDER BY date DESC
      LIMIT 30
    `);
    
    let currentStreak = 0;
    for (const day of completionHistory) {
      if (day.total > 0 && day.completed === day.total) {
        currentStreak++;
      } else if (day.total > 0) {
        break;
      }
    }
    
    // Calculate total stats
    const [totals] = await pool.query(`
      SELECT 
        COUNT(*) as total_tasks,
        SUM(CASE WHEN is_completed THEN 1 ELSE 0 END) as completed_tasks
      FROM scheduled_tasks
    `);
    
    // Calculate weekly completion rate
    const [weeklyStats] = await pool.query(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN is_completed THEN 1 ELSE 0 END) as completed
      FROM scheduled_tasks
      WHERE scheduled_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
    `);
    
    const weeklyRate = weeklyStats[0].total > 0 
      ? Math.round((weeklyStats[0].completed / weeklyStats[0].total) * 100) 
      : 0;
    
    res.json({
      current_streak: currentStreak,
      total_tasks: totals[0].total_tasks || 0,
      completed_tasks: totals[0].completed_tasks || 0,
      weekly_completion_rate: weeklyRate,
      daily_stats: dailyStats
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// EXPORT ENDPOINT
// ============================================

app.get('/api/export', async (req, res) => {
  try {
    const [routines] = await pool.query('SELECT * FROM routines');
    const [tasks] = await pool.query('SELECT * FROM scheduled_tasks');
    const [availability] = await pool.query('SELECT * FROM day_availability');
    const [categories] = await pool.query('SELECT * FROM categories');
    const [settings] = await pool.query('SELECT * FROM settings');
    
    const exportData = {
      exported_at: new Date().toISOString(),
      routines,
      scheduled_tasks: tasks,
      availability,
      categories,
      settings
    };
    
    res.setHeader('Content-Disposition', 'attachment; filename=rutiner-backup.json');
    res.json(exportData);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Rutiner API server running on http://0.0.0.0:${PORT}`);
  console.log(`   Test with: curl http://localhost:${PORT}/api/health`);
});
