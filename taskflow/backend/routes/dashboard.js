const router = require('express').Router();
const db = require('../db');
const { authenticate, requireAdmin } = require('../middleware/auth');

router.use(authenticate);

// GET /dashboard - personal dashboard stats
router.get('/dashboard', (req, res) => {
  const userId = req.user.id;
  const isAdmin = req.user.role === 'admin';

  const baseFilter = isAdmin ? '' : `AND (pm.user_id = ${userId})`;
  const taskFilter = isAdmin ? '' : `AND (t.assignee_id = ${userId} OR t.creator_id = ${userId})`;

  const stats = db.prepare(`
    SELECT
      (SELECT COUNT(DISTINCT p.id) FROM projects p
        LEFT JOIN project_members pm ON pm.project_id = p.id
        WHERE 1=1 ${baseFilter}) as total_projects,
      (SELECT COUNT(DISTINCT p.id) FROM projects p
        LEFT JOIN project_members pm ON pm.project_id = p.id
        WHERE p.status = 'active' ${baseFilter}) as active_projects,
      (SELECT COUNT(*) FROM tasks t
        LEFT JOIN project_members pm ON pm.project_id = t.project_id
        WHERE 1=1 ${taskFilter}) as total_tasks,
      (SELECT COUNT(*) FROM tasks t
        LEFT JOIN project_members pm ON pm.project_id = t.project_id
        WHERE t.status != 'done' AND t.due_date < date('now') ${taskFilter}) as overdue_tasks,
      (SELECT COUNT(*) FROM tasks t
        LEFT JOIN project_members pm ON pm.project_id = t.project_id
        WHERE t.status = 'done' ${taskFilter}) as completed_tasks,
      (SELECT COUNT(*) FROM tasks t
        LEFT JOIN project_members pm ON pm.project_id = t.project_id
        WHERE t.status = 'in_progress' ${taskFilter}) as in_progress_tasks
  `).get();

  // My assigned tasks
  const myTasks = db.prepare(`
    SELECT t.*, p.name as project_name,
      u_c.name as creator_name
    FROM tasks t
    JOIN projects p ON t.project_id = p.id
    JOIN users u_c ON t.creator_id = u_c.id
    WHERE t.assignee_id = ? AND t.status != 'done'
    ORDER BY CASE t.priority WHEN 'urgent' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END,
      t.due_date ASC NULLS LAST
    LIMIT 10
  `).all(userId);

  // Recent activity (latest updated tasks)
  const recentTasks = db.prepare(`
    SELECT t.*, p.name as project_name,
      u_a.name as assignee_name, u_a.avatar_color as assignee_color
    FROM tasks t
    JOIN projects p ON t.project_id = p.id
    LEFT JOIN users u_a ON t.assignee_id = u_a.id
    ${isAdmin ? '' : 'JOIN project_members pm ON pm.project_id = t.project_id AND pm.user_id = ?'}
    ORDER BY t.updated_at DESC
    LIMIT 5
  `).all(...(isAdmin ? [] : [userId]));

  res.json({ stats, myTasks, recentTasks });
});

// GET /users - list all users (admin only)
router.get('/users', requireAdmin, (req, res) => {
  const users = db.prepare('SELECT id, name, email, role, avatar_color, created_at FROM users ORDER BY name').all();
  res.json({ users });
});

// GET /users/search?q= - search users for adding to projects
router.get('/users/search', (req, res) => {
  const q = `%${req.query.q || ''}%`;
  const users = db.prepare('SELECT id, name, email, avatar_color FROM users WHERE name LIKE ? OR email LIKE ? LIMIT 10').all(q, q);
  res.json({ users });
});

// PATCH /users/:id/role - admin can change roles
router.patch('/users/:id/role', requireAdmin, (req, res) => {
  const { role } = req.body;
  if (!['admin', 'member'].includes(role)) return res.status(400).json({ error: 'Invalid role' });
  if (parseInt(req.params.id) === req.user.id) return res.status(400).json({ error: 'Cannot change your own role' });
  db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, req.params.id);
  res.json({ message: 'Role updated' });
});

module.exports = router;
