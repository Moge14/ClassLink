// ── CLASSLINK DATA LAYER ──
// All data stored in localStorage so it persists on GitHub Pages

const DB = {
  // ── Users ──
  getUsers() { return JSON.parse(localStorage.getItem('cl_users') || '[]'); },
  saveUsers(u) { localStorage.setItem('cl_users', JSON.stringify(u)); },

  addUser(user) {
    const users = this.getUsers();
    if (users.find(u => u.username.toLowerCase() === user.username.toLowerCase()))
      return { ok: false, error: 'Username already taken.' };
    users.push({ ...user, id: Date.now() + Math.random(), createdAt: new Date().toISOString() });
    this.saveUsers(users);
    return { ok: true };
  },

  findUser(username, password) {
    return this.getUsers().find(u =>
      u.username.toLowerCase() === username.toLowerCase() && u.password === password
    ) || null;
  },

  getAllUsers() { return this.getUsers(); },

  // ── Session ──
  getSession() { return JSON.parse(sessionStorage.getItem('cl_session') || 'null'); },
  setSession(user) { sessionStorage.setItem('cl_session', JSON.stringify(user)); },
  clearSession() { sessionStorage.removeItem('cl_session'); },

  // ── Forums ──
  getForums() { return JSON.parse(localStorage.getItem('cl_forums') || '[]'); },
  saveForums(f) { localStorage.setItem('cl_forums', JSON.stringify(f)); },

  addForum(forum) {
    const forums = this.getForums();
    const f = { ...forum, id: 'f_' + Date.now(), posts: [], createdAt: new Date().toISOString() };
    forums.push(f);
    this.saveForums(forums);
    return f;
  },

  getForum(id) { return this.getForums().find(f => f.id === id) || null; },

  addPost(forumId, post) {
    const forums = this.getForums();
    const f = forums.find(f => f.id === forumId);
    if (!f) return null;
    const p = {
      ...post,
      id: 'p_' + Date.now(),
      replies: [],
      createdAt: new Date().toISOString()
    };
    f.posts.push(p);
    this.saveForums(forums);
    return p;
  },

  addReply(forumId, postId, reply) {
    const forums = this.getForums();
    const f = forums.find(f => f.id === forumId);
    if (!f) return null;
    const p = f.posts.find(p => p.id === postId);
    if (!p) return null;
    const r = { ...reply, id: 'r_' + Date.now(), createdAt: new Date().toISOString() };
    p.replies.push(r);
    this.saveForums(forums);
    return r;
  },

  // ── Messages (DMs) ──
  getMessages() { return JSON.parse(localStorage.getItem('cl_messages') || '{}'); },
  saveMessages(m) { localStorage.setItem('cl_messages', JSON.stringify(m)); },

  getChatKey(a, b) { return [a, b].sort().join('::'); },

  getChat(userA, userB) {
    const msgs = this.getMessages();
    return msgs[this.getChatKey(userA, userB)] || [];
  },

  sendMessage(fromId, toId, msg) {
    const msgs = this.getMessages();
    const key = this.getChatKey(fromId, toId);
    if (!msgs[key]) msgs[key] = [];
    const m = { ...msg, id: 'm_' + Date.now(), fromId, toId, createdAt: new Date().toISOString() };
    msgs[key].push(m);
    this.saveMessages(msgs);
    return m;
  },

  // ── Files ──
  getFiles() { return JSON.parse(localStorage.getItem('cl_files') || '[]'); },
  saveFiles(f) { localStorage.setItem('cl_files', JSON.stringify(f)); },

  addFile(file) {
    const files = this.getFiles();
    const f = { ...file, id: 'fi_' + Date.now(), uploadedAt: new Date().toISOString() };
    files.push(f);
    this.saveFiles(files);
    return f;
  },

  deleteFile(id) {
    const files = this.getFiles().filter(f => f.id !== id);
    this.saveFiles(files);
  },

  // ── Assignments ──
  getAssignments() { return JSON.parse(localStorage.getItem('cl_assignments') || '[]'); },
  saveAssignments(a) { localStorage.setItem('cl_assignments', JSON.stringify(a)); },

  addAssignment(a) {
    const assigns = this.getAssignments();
    const obj = { ...a, id: 'a_' + Date.now(), submissions: {}, createdAt: new Date().toISOString() };
    assigns.push(obj);
    this.saveAssignments(assigns);
    return obj;
  },

  submitAssignment(assignId, userId, submission) {
    const assigns = this.getAssignments();
    const a = assigns.find(a => a.id === assignId);
    if (!a) return false;
    a.submissions[userId] = { ...submission, submittedAt: new Date().toISOString() };
    this.saveAssignments(assigns);
    return true;
  },

  deleteAssignment(id) {
    this.saveAssignments(this.getAssignments().filter(a => a.id !== id));
  },

  // ── Seed demo data ──
  seed() {
    if (this.getUsers().length > 0) return; // already seeded
    this.addUser({ username: 'teacher', password: 'teacher123', role: 'teacher', displayName: 'Ms. Johnson', color: '#7c3aed' });
    this.addUser({ username: 'student1', password: 'pass123', role: 'student', displayName: 'Alex Smith', color: '#2563eb' });
    this.addUser({ username: 'student2', password: 'pass123', role: 'student', displayName: 'Jamie Lee', color: '#059669' });
    this.addUser({ username: 'student3', password: 'pass123', role: 'student', displayName: 'Sam Rivera', color: '#d97706' });

    const f1 = this.addForum({ name: 'General Discussion', description: 'Talk about anything class-related', icon: '💬', color: '#2563eb', createdBy: 'teacher', createdByName: 'Ms. Johnson' });
    const f2 = this.addForum({ name: 'Homework Help', description: 'Ask questions and help each other', icon: '📚', color: '#7c3aed', createdBy: 'teacher', createdByName: 'Ms. Johnson' });

    this.addPost(f1.id, { title: 'Welcome to ClassLink!', body: 'Hello everyone! This is our new class hub. Use the sections above to navigate. Feel free to post here with any questions.', authorId: 'teacher', authorName: 'Ms. Johnson', authorColor: '#7c3aed' });
    this.addPost(f2.id, { title: 'Chapter 4 question', body: 'Can someone help me understand the reading from chapter 4? I\'m confused about the third section.', authorId: 'student1', authorName: 'Alex Smith', authorColor: '#2563eb' });

    this.addAssignment({ title: 'Essay: Climate Change', description: 'Write a 500-word essay on the causes and effects of climate change. Use at least 3 sources.', dueDate: this._futureDate(7), points: 100, createdBy: 'teacher', createdByName: 'Ms. Johnson' });
    this.addAssignment({ title: 'Math Problem Set 3', description: 'Complete problems 1-20 from Chapter 5. Show all work.', dueDate: this._futureDate(3), points: 50, createdBy: 'teacher', createdByName: 'Ms. Johnson' });
  },

  _futureDate(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  }
};

// Helpers
function timeAgo(iso) {
  const diff = (Date.now() - new Date(iso)) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
  if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
  return Math.floor(diff / 86400) + 'd ago';
}

function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso + (iso.includes('T') ? '' : 'T00:00:00'));
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1048576).toFixed(1) + ' MB';
}

function fileIcon(name) {
  const ext = (name || '').split('.').pop().toLowerCase();
  const icons = { pdf: '📄', doc: '📝', docx: '📝', xls: '📊', xlsx: '📊', ppt: '📑', pptx: '📑', jpg: '🖼️', jpeg: '🖼️', png: '🖼️', gif: '🖼️', mp4: '🎬', mp3: '🎵', zip: '🗜️', txt: '📃', csv: '📊' };
  return icons[ext] || '📁';
}

function avatarInitials(name) {
  return (name || '?').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

function notify(msg, duration = 3000) {
  const el = document.createElement('div');
  el.className = 'notify';
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), duration);
}

function colorForString(str) {
  const colors = ['#2563eb','#7c3aed','#059669','#d97706','#dc2626','#0891b2','#7c3aed'];
  let h = 0;
  for (const c of str) h = (h * 31 + c.charCodeAt(0)) % colors.length;
  return colors[h];
}
