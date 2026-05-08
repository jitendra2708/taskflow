// Run: node seed.js
require('dotenv').config();
const db = require('./db');
const bcrypt = require('bcryptjs');

console.log('Seeding database...');

// Demo users
const users = [
  { name: 'Alex Admin', email: 'admin@demo.com', password: 'demo123', role: 'admin', avatar_color: '#6366f1' },
  { name: 'Mary Member', email: 'member@demo.com', password: 'demo123', role: 'member', avatar_color: '#ec4899' },
  { name: 'Bob Builder', email: 'bob@demo.com', password: 'demo123', role: 'member', avatar_color: '#f59e0b' },
];

const insertedUsers = [];
for (const u of users) {
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(u.email);
  if (existing) { insertedUsers.push(existing); continue; }
  const hash = bcrypt.hashSync(u.password, 10);
  const r = db.prepare('INSERT INTO users (name, email, password, role, avatar_color) VALUES (?, ?, ?, ?, ?)').run(u.name, u.email, hash, u.role, u.avatar_color);
  insertedUsers.push({ id: r.lastInsertRowid });
}

const [admin, member1, member2] = insertedUsers;

// Demo project
let projectId;
const existing = db.prepare('SELECT id FROM projects WHERE name = ?').get('Website Redesign');
if (!existing) {
  const p = db.prepare('INSERT INTO projects (name, description, owner_id, status) VALUES (?, ?, ?, ?)').run(
    'Website Redesign', 'Complete overhaul of the company website with new branding', admin.id, 'active'
  );
  projectId = p.lastInsertRowid;

  db.prepare('INSERT OR IGNORE INTO project_members (project_id, user_id, role) VALUES (?, ?, ?)').run(projectId, admin.id, 'admin');
  db.prepare('INSERT OR IGNORE INTO project_members (project_id, user_id, role) VALUES (?, ?, ?)').run(projectId, member1.id, 'member');
  db.prepare('INSERT OR IGNORE INTO project_members (project_id, user_id, role) VALUES (?, ?, ?)').run(projectId, member2.id, 'member');

  const tasks = [
    { title: 'Design new homepage mockup', status: 'done', priority: 'high', assignee_id: member1.id },
    { title: 'Write API documentation', status: 'in_progress', priority: 'medium', assignee_id: member2.id },
    { title: 'Set up CI/CD pipeline', status: 'review', priority: 'urgent', assignee_id: admin.id },
    { title: 'Mobile responsiveness testing', status: 'todo', priority: 'high', assignee_id: member1.id },
    { title: 'SEO optimization', status: 'todo', priority: 'low', assignee_id: null },
    { title: 'User feedback integration', status: 'in_progress', priority: 'medium', assignee_id: member2.id },
  ];

  for (const t of tasks) {
    db.prepare('INSERT INTO tasks (title, status, priority, project_id, assignee_id, creator_id) VALUES (?, ?, ?, ?, ?, ?)').run(t.title, t.status, t.priority, projectId, t.assignee_id, admin.id);
  }
}

console.log('✅ Seed complete!');
console.log('Demo accounts: admin@demo.com / member@demo.com (password: demo123)');
