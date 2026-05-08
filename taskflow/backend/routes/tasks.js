const router = require('express').Router({ mergeParams: true });
const { body, validationResult } = require('express-validator');
const db = require('../db');
const { authenticate, requireProjectAccess } = require('../middleware/auth');

router.use(authenticate);
router.use(requireProjectAccess);

const taskWithDetails = (taskId) => db.prepare(`
  SELECT t.*,
    u_a.name as assignee_name, u_a.email as assignee_email, u_a.avatar_color as assignee_color,
    u_c.name as creator_name
  FROM tasks t
  LEFT JOIN users u_a ON t.assignee_id = u_a.id
  JOIN users u_c ON t.creator_id = u_c.id
  WHERE t.id = ?
`).get(taskId);

// GET /projects/:projectId/tasks
router.get('/', (req, res) => {
  const { status, priority, assignee } = req.query;
  let query = `
    SELECT t.*,
      u_a.name as assignee_name, u_a.email as assignee_email, u_a.avatar_color as assignee_color,
      u_c.name as creator_name
    FROM tasks t
    LEFT JOIN users u_a ON t.assignee_id = u_a.id
    JOIN users u_c ON t.creator_id = u_c.id
    WHERE t.project_id = ?
  `;
  const params = [req.params.projectId];
  if (status) { query += ' AND t.status = ?'; params.push(status); }
  if (priority) { query += ' AND t.priority = ?'; params.push(priority); }
  if (assignee) { query += ' AND t.assignee_id = ?'; params.push(assignee); }
  query += ' ORDER BY CASE t.priority WHEN "urgent" THEN 1 WHEN "high" THEN 2 WHEN "medium" THEN 3 ELSE 4 END, t.due_date ASC NULLS LAST, t.created_at DESC';

  const tasks = db.prepare(query).all(...params);
  res.json({ tasks });
});

// POST /projects/:projectId/tasks
router.post('/', [
  body('title').trim().notEmpty().withMessage('Title required').isLength({ max: 200 }),
  body('description').optional().isLength({ max: 1000 }),
  body('status').optional().isIn(['todo', 'in_progress', 'review', 'done']),
  body('priority').optional().isIn(['low', 'medium', 'high', 'urgent']),
  body('assignee_id').optional().isInt(),
  body('due_date').optional().isISO8601().toDate(),
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { title, description, status, priority, assignee_id, due_date } = req.body;
  
  if (assignee_id) {
    const member = db.prepare('SELECT * FROM project_members WHERE project_id = ? AND user_id = ?').get(req.params.projectId, assignee_id);
    if (!member) return res.status(400).json({ error: 'Assignee must be a project member' });
  }

  const result = db.prepare(`INSERT INTO tasks (title, description, status, priority, project_id, assignee_id, creator_id, due_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(title, description || null, status || 'todo', priority || 'medium', req.params.projectId, assignee_id || null, req.user.id, due_date ? due_date.toISOString().split('T')[0] : null);

  res.status(201).json({ task: taskWithDetails(result.lastInsertRowid) });
});

// PATCH /projects/:projectId/tasks/:taskId
router.patch('/:taskId', [
  body('title').optional().trim().notEmpty().isLength({ max: 200 }),
  body('description').optional().isLength({ max: 1000 }),
  body('status').optional().isIn(['todo', 'in_progress', 'review', 'done']),
  body('priority').optional().isIn(['low', 'medium', 'high', 'urgent']),
  body('assignee_id').optional({ nullable: true }).isInt(),
  body('due_date').optional({ nullable: true }),
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const task = db.prepare('SELECT * FROM tasks WHERE id = ? AND project_id = ?').get(req.params.taskId, req.params.projectId);
  if (!task) return res.status(404).json({ error: 'Task not found' });

  const canEdit = req.user.role === 'admin' || 
    task.creator_id === req.user.id || 
    task.assignee_id === req.user.id ||
    (req.projectMember && req.projectMember.role === 'admin');
  if (!canEdit) return res.status(403).json({ error: 'Cannot edit this task' });

  const { title, description, status, priority, assignee_id, due_date } = req.body;
  db.prepare(`UPDATE tasks SET
    title = COALESCE(?, title),
    description = COALESCE(?, description),
    status = COALESCE(?, status),
    priority = COALESCE(?, priority),
    assignee_id = CASE WHEN ? IS NOT NULL THEN ? ELSE assignee_id END,
    due_date = CASE WHEN ? IS NOT NULL THEN ? ELSE due_date END,
    updated_at = CURRENT_TIMESTAMP
    WHERE id = ?`
  ).run(
    title || null, description !== undefined ? description : null,
    status || null, priority || null,
    assignee_id !== undefined ? 1 : null, assignee_id !== undefined ? assignee_id : null,
    due_date !== undefined ? 1 : null, due_date !== undefined ? due_date : null,
    req.params.taskId
  );

  res.json({ task: taskWithDetails(req.params.taskId) });
});

// DELETE /projects/:projectId/tasks/:taskId
router.delete('/:taskId', (req, res) => {
  const task = db.prepare('SELECT * FROM tasks WHERE id = ? AND project_id = ?').get(req.params.taskId, req.params.projectId);
  if (!task) return res.status(404).json({ error: 'Task not found' });

  const canDelete = req.user.role === 'admin' || 
    task.creator_id === req.user.id ||
    (req.projectMember && req.projectMember.role === 'admin');
  if (!canDelete) return res.status(403).json({ error: 'Cannot delete this task' });

  db.prepare('DELETE FROM tasks WHERE id = ?').run(req.params.taskId);
  res.json({ message: 'Task deleted' });
});

module.exports = router;
