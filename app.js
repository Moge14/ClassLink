// ── CLASSLINK APP ──

let currentUser = null;
let currentPage = 'dashboard';
let currentForum = null;
let currentPost = null;
let currentChat = null;

// ─── INIT ───────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  DB.seed();
  const session = DB.getSession();
  if (session) {
    currentUser = session;
    showApp();
  } else {
    showAuth();
  }
});

// ─── AUTH ────────────────────────────────────────────
function showAuth() {
  document.getElementById('auth-screen').classList.remove('hidden');
  document.getElementById('app-screen').classList.add('hidden');
}

function showApp() {
  document.getElementById('auth-screen').classList.add('hidden');
  document.getElementById('app-screen').classList.remove('hidden');
  renderSidebar();
  navigate('dashboard');
}

// Auth tab switching
document.querySelectorAll('.auth-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById('login-form').classList.toggle('hidden', tab.dataset.tab !== 'login');
    document.getElementById('register-form').classList.toggle('hidden', tab.dataset.tab !== 'register');
    document.getElementById('auth-error').classList.add('hidden');
  });
});

// Login
document.getElementById('btn-login').addEventListener('click', () => {
  const username = document.getElementById('login-user').value.trim();
  const password = document.getElementById('login-pass').value;
  if (!username || !password) return showError('Please fill in all fields.');
  const user = DB.findUser(username, password);
  if (!user) return showError('Incorrect username or password.');
  currentUser = user;
  DB.setSession(user);
  showApp();
});

// Register
document.getElementById('btn-register').addEventListener('click', () => {
  const displayName = document.getElementById('reg-name').value.trim();
  const username = document.getElementById('reg-user').value.trim();
  const password = document.getElementById('reg-pass').value;
  const role = document.getElementById('reg-role').value;
  const teacherCode = document.getElementById('teacher-code-wrap').querySelector('input').value;

  if (!displayName || !username || !password) return showError('Please fill in all fields.');
  if (password.length < 6) return showError('Password must be at least 6 characters.');
  if (role === 'teacher' && teacherCode !== 'TEACHER2024') return showError('Invalid teacher access code.');

  const color = colorForString(username);
  const result = DB.addUser({ displayName, username, password, role, color });
  if (!result.ok) return showError(result.error);

  const user = DB.findUser(username, password);
  currentUser = user;
  DB.setSession(user);
  showApp();
});

document.getElementById('reg-role').addEventListener('change', function () {
  document.getElementById('teacher-code-wrap').classList.toggle('hidden', this.value !== 'teacher');
});

document.getElementById('login-pass').addEventListener('keydown', e => { if (e.key === 'Enter') document.getElementById('btn-login').click(); });

function showError(msg) {
  const el = document.getElementById('auth-error');
  el.textContent = msg;
  el.classList.remove('hidden');
}

// Logout
document.getElementById('btn-logout').addEventListener('click', () => {
  DB.clearSession();
  currentUser = null;
  currentForum = null;
  currentPost = null;
  currentChat = null;
  showAuth();
});

// ─── SIDEBAR ─────────────────────────────────────────
function renderSidebar() {
  if (!currentUser) return;

  // User info
  document.getElementById('sidebar-user-name').textContent = currentUser.displayName;
  document.getElementById('sidebar-user-role').textContent = currentUser.role;
  document.getElementById('sidebar-user-avatar').textContent = avatarInitials(currentUser.displayName);
  document.getElementById('sidebar-user-avatar').style.background = currentUser.color || '#2563eb';

  // Teacher-only nav items
  document.querySelectorAll('.teacher-only').forEach(el => {
    el.classList.toggle('hidden', currentUser.role !== 'teacher');
  });
}

function navigate(page, ...args) {
  currentPage = page;
  document.querySelectorAll('.nav-item').forEach(el => {
    el.classList.toggle('active', el.dataset.page === page);
  });
  document.querySelectorAll('.page').forEach(el => el.classList.remove('active'));

  const pages = {
    dashboard: renderDashboard,
    forums: renderForums,
    chat: renderChat,
    files: renderFiles,
    assignments: renderAssignments,
    members: renderMembers
  };

  const fn = pages[page];
  if (fn) fn(...args);
  else document.getElementById('page-' + page)?.classList.add('active');
}

document.querySelectorAll('.nav-item').forEach(el => {
  el.addEventListener('click', () => navigate(el.dataset.page));
});

// ─── DASHBOARD ────────────────────────────────────────
function renderDashboard() {
  document.getElementById('page-dashboard').classList.add('active');
  const forums = DB.getForums();
  const files = DB.getFiles();
  const assignments = DB.getAssignments();
  const users = DB.getAllUsers();

  document.getElementById('stat-forums').textContent = forums.length;
  document.getElementById('stat-files').textContent = files.length;
  document.getElementById('stat-assignments').textContent = assignments.length;
  document.getElementById('stat-members').textContent = users.length;

  // Recent activity
  const feed = document.getElementById('activity-feed');
  const items = [];

  forums.forEach(f => f.posts.forEach(p => {
    items.push({ type: 'post', icon: '💬', text: `<b>${p.authorName}</b> posted in <b>${f.name}</b>: "${p.title}"`, time: p.createdAt });
  }));
  files.forEach(f => {
    items.push({ type: 'file', icon: fileIcon(f.name), text: `<b>${f.uploaderName}</b> uploaded <b>${f.name}</b>`, time: f.uploadedAt });
  });
  assignments.forEach(a => {
    items.push({ type: 'assign', icon: '📋', text: `Assignment posted: <b>${a.title}</b> — due ${formatDate(a.dueDate)}`, time: a.createdAt });
  });

  items.sort((a, b) => new Date(b.time) - new Date(a.time));

  if (items.length === 0) {
    feed.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📭</div><h3>No activity yet</h3><p>Start by creating a forum or uploading a file.</p></div>';
    return;
  }

  feed.innerHTML = items.slice(0, 15).map(i => `
    <div style="display:flex;align-items:flex-start;gap:12px;padding:12px 0;border-bottom:1px solid var(--border)">
      <span style="font-size:20px;flex-shrink:0">${i.icon}</span>
      <div style="flex:1">
        <div style="font-size:13px;color:var(--text)">${i.text}</div>
        <div style="font-size:11px;color:var(--text3);margin-top:3px">${timeAgo(i.time)}</div>
      </div>
    </div>`).join('');

  // Upcoming assignments widget
  const upcomingEl = document.getElementById('upcoming-assignments');
  const upcoming = assignments.filter(a => a.dueDate).sort((a, b) => a.dueDate > b.dueDate ? 1 : -1).slice(0, 4);

  if (upcoming.length === 0) {
    upcomingEl.innerHTML = '<p style="font-size:13px;color:var(--text3)">No upcoming assignments.</p>';
  } else {
    upcomingEl.innerHTML = upcoming.map(a => {
      const daysLeft = Math.ceil((new Date(a.dueDate + 'T23:59:59') - new Date()) / 86400000);
      const color = daysLeft <= 1 ? 'var(--danger)' : daysLeft <= 3 ? 'var(--warning)' : 'var(--success)';
      return `<div style="display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--border)">
        <span style="font-size:18px">📋</span>
        <div style="flex:1">
          <div style="font-size:14px;font-weight:600">${a.title}</div>
          <div style="font-size:12px;color:var(--text3)">Due ${formatDate(a.dueDate)}</div>
        </div>
        <span style="font-size:12px;font-weight:700;color:${color}">${daysLeft <= 0 ? 'Past due' : daysLeft + 'd left'}</span>
      </div>`;
    }).join('');
  }
}

// ─── FORUMS ──────────────────────────────────────────
function renderForums() {
  document.getElementById('page-forums').classList.add('active');
  showForumList();
}

function showForumList() {
  currentForum = null; currentPost = null;
  document.getElementById('forum-list-view').classList.remove('hidden');
  document.getElementById('forum-detail-view').classList.add('hidden');
  document.getElementById('post-detail-view').classList.add('hidden');
  document.getElementById('topbar-title').textContent = 'Forums';
  document.getElementById('btn-new-forum').classList.toggle('hidden', currentUser.role !== 'teacher');

  const forums = DB.getForums();
  const list = document.getElementById('forums-list');

  if (forums.length === 0) {
    list.innerHTML = `<div class="empty-state"><div class="empty-state-icon">📋</div><h3>No forums yet</h3><p>${currentUser.role === 'teacher' ? 'Create a forum to get started.' : 'Ask your teacher to create a forum.'}</p></div>`;
    return;
  }

  list.innerHTML = forums.map(f => `
    <div class="forum-card" onclick="openForum('${f.id}')">
      <div class="forum-icon" style="background:${f.color}22">${f.icon}</div>
      <div class="forum-info">
        <div class="forum-name">${f.name}</div>
        <div class="forum-meta">${f.description}</div>
        <div class="forum-stats">
          <span class="forum-stat">💬 ${f.posts.length} post${f.posts.length !== 1 ? 's' : ''}</span>
          <span class="forum-stat">👤 Created by ${f.createdByName}</span>
        </div>
      </div>
      <span style="color:var(--text3);font-size:20px">›</span>
    </div>`).join('');
}

function openForum(id) {
  currentForum = DB.getForum(id);
  if (!currentForum) return;
  document.getElementById('forum-list-view').classList.add('hidden');
  document.getElementById('forum-detail-view').classList.remove('hidden');
  document.getElementById('post-detail-view').classList.add('hidden');
  document.getElementById('topbar-title').textContent = currentForum.icon + ' ' + currentForum.name;
  document.getElementById('forum-title').textContent = currentForum.name;
  document.getElementById('forum-desc').textContent = currentForum.description;

  renderPosts();
}

function renderPosts() {
  if (!currentForum) return;
  const postList = document.getElementById('post-list');
  const posts = [...currentForum.posts].reverse();

  if (posts.length === 0) {
    postList.innerHTML = `<div class="empty-state"><div class="empty-state-icon">✏️</div><h3>No posts yet</h3><p>Be the first to post something!</p></div>`;
    return;
  }

  postList.innerHTML = posts.map(p => `
    <div class="post-card" onclick="openPost('${p.id}')">
      <div class="post-header">
        <div class="post-avatar" style="background:${p.authorColor || colorForString(p.authorName)}">${avatarInitials(p.authorName)}</div>
        <span class="post-author">${p.authorName}</span>
        <span class="post-time">${timeAgo(p.createdAt)}</span>
      </div>
      <div class="post-title">${p.title}</div>
      <div class="post-preview">${p.body}</div>
      <div class="post-footer">
        <span class="post-tag">💬 ${p.replies.length} repl${p.replies.length !== 1 ? 'ies' : 'y'}</span>
      </div>
    </div>`).join('');
}

function openPost(id) {
  if (!currentForum) return;
  currentPost = currentForum.posts.find(p => p.id === id);
  if (!currentPost) return;

  document.getElementById('forum-detail-view').classList.add('hidden');
  document.getElementById('post-detail-view').classList.remove('hidden');
  document.getElementById('topbar-title').textContent = currentPost.title;

  renderPostDetail();
}

function renderPostDetail() {
  const p = currentPost;
  const el = document.getElementById('post-content');
  el.innerHTML = `
    <div class="card" style="margin-bottom:20px">
      <div class="post-header" style="margin-bottom:12px">
        <div class="post-avatar" style="background:${p.authorColor || colorForString(p.authorName)}">${avatarInitials(p.authorName)}</div>
        <div><div class="post-author">${p.authorName}</div><div style="font-size:12px;color:var(--text3)">${formatDate(p.createdAt)}</div></div>
      </div>
      <h2 style="font-size:20px;font-weight:700;margin-bottom:10px">${p.title}</h2>
      <p style="font-size:15px;color:var(--text2);line-height:1.7">${p.body}</p>
    </div>
    <div class="section-header"><h3 class="section-title">Replies (${p.replies.length})</h3></div>
    <div id="replies-list">
      ${p.replies.length === 0
        ? '<p style="color:var(--text3);font-size:13px;margin-bottom:20px">No replies yet. Be the first!</p>'
        : p.replies.map(r => `
          <div style="display:flex;gap:10px;margin-bottom:16px">
            <div class="post-avatar" style="background:${r.authorColor || colorForString(r.authorName)};width:34px;height:34px;font-size:12px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;flex-shrink:0">${avatarInitials(r.authorName)}</div>
            <div style="flex:1">
              <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
                <span style="font-size:13px;font-weight:600">${r.authorName}</span>
                <span style="font-size:12px;color:var(--text3)">${timeAgo(r.createdAt)}</span>
              </div>
              <div style="background:var(--surface2);border-radius:10px;padding:12px 14px;font-size:14px;line-height:1.6">${r.body}</div>
            </div>
          </div>`).join('')
      }
    </div>
    <div class="card" style="margin-top:8px">
      <div class="form-group" style="margin-bottom:12px">
        <textarea id="reply-input" class="chat-input" placeholder="Write a reply…" rows="3" style="width:100%"></textarea>
      </div>
      <button class="btn btn-primary btn-sm" onclick="submitReply()">Post Reply</button>
    </div>`;
}

function submitReply() {
  const input = document.getElementById('reply-input');
  const body = input.value.trim();
  if (!body) return;

  DB.addReply(currentForum.id, currentPost.id, {
    body, authorId: currentUser.id, authorName: currentUser.displayName, authorColor: currentUser.color
  });

  // Refresh
  currentForum = DB.getForum(currentForum.id);
  currentPost = currentForum.posts.find(p => p.id === currentPost.id);
  renderPostDetail();
  notify('Reply posted!');
}

// New Forum Modal
document.getElementById('btn-new-forum').addEventListener('click', () => {
  document.getElementById('modal-new-forum').classList.remove('hidden');
});
document.getElementById('btn-close-forum-modal').addEventListener('click', () => {
  document.getElementById('modal-new-forum').classList.add('hidden');
});
document.getElementById('btn-create-forum').addEventListener('click', () => {
  const name = document.getElementById('forum-name-input').value.trim();
  const desc = document.getElementById('forum-desc-input').value.trim();
  const icon = document.getElementById('forum-icon-input').value || '💬';
  const color = document.getElementById('forum-color-input').value;

  if (!name) return notify('Please enter a forum name.');
  DB.addForum({ name, description: desc, icon, color, createdBy: currentUser.id, createdByName: currentUser.displayName });
  document.getElementById('modal-new-forum').classList.add('hidden');
  document.getElementById('forum-name-input').value = '';
  document.getElementById('forum-desc-input').value = '';
  showForumList();
  notify('Forum created!');
});

// New Post
document.getElementById('btn-new-post').addEventListener('click', () => {
  document.getElementById('modal-new-post').classList.remove('hidden');
});
document.getElementById('btn-close-post-modal').addEventListener('click', () => {
  document.getElementById('modal-new-post').classList.add('hidden');
});
document.getElementById('btn-create-post').addEventListener('click', () => {
  const title = document.getElementById('post-title-input').value.trim();
  const body = document.getElementById('post-body-input').value.trim();
  if (!title || !body) return notify('Please fill in title and body.');

  DB.addPost(currentForum.id, { title, body, authorId: currentUser.id, authorName: currentUser.displayName, authorColor: currentUser.color });
  document.getElementById('modal-new-post').classList.add('hidden');
  document.getElementById('post-title-input').value = '';
  document.getElementById('post-body-input').value = '';
  currentForum = DB.getForum(currentForum.id);
  renderPosts();
  notify('Post created!');
});

// Back buttons
document.getElementById('btn-back-to-forums').addEventListener('click', showForumList);
document.getElementById('btn-back-to-forum').addEventListener('click', () => openForum(currentForum.id));

// ─── CHAT ────────────────────────────────────────────
function renderChat() {
  document.getElementById('page-chat').classList.add('active');
  document.getElementById('topbar-title').textContent = 'Messages';

  const users = DB.getAllUsers().filter(u => u.id !== currentUser.id);
  const chatList = document.getElementById('chat-user-list');

  chatList.innerHTML = users.map(u => {
    const msgs = DB.getChat(currentUser.id, u.id);
    const last = msgs[msgs.length - 1];
    return `<div class="chat-item ${currentChat?.id === u.id ? 'active' : ''}" onclick="openChat('${u.id}')">
      <div class="chat-item-avatar" style="background:${u.color || colorForString(u.username)}">${avatarInitials(u.displayName)}</div>
      <div style="flex:1;min-width:0">
        <div class="chat-item-name">${u.displayName} <span class="tag" style="font-size:10px">${u.role}</span></div>
        <div class="chat-item-preview">${last ? (last.text || '📎 File') : 'No messages yet'}</div>
      </div>
    </div>`;
  }).join('');

  if (!currentChat) {
    document.getElementById('chat-empty').classList.remove('hidden');
    document.getElementById('chat-conversation').classList.add('hidden');
  }
}

function openChat(userId) {
  const users = DB.getAllUsers();
  currentChat = users.find(u => u.id === userId);
  if (!currentChat) return;

  document.getElementById('chat-empty').classList.add('hidden');
  document.getElementById('chat-conversation').classList.remove('hidden');
  document.getElementById('chat-with-name').textContent = currentChat.displayName;
  document.getElementById('chat-with-avatar').textContent = avatarInitials(currentChat.displayName);
  document.getElementById('chat-with-avatar').style.background = currentChat.color || colorForString(currentChat.username);

  // Re-render user list to show active
  renderChat();

  renderMessages();
}

function renderMessages() {
  if (!currentChat) return;
  const msgs = DB.getChat(currentUser.id, currentChat.id);
  const container = document.getElementById('messages-container');

  if (msgs.length === 0) {
    container.innerHTML = `<div class="empty-state"><div class="empty-state-icon">✉️</div><h3>No messages yet</h3><p>Send a message to start the conversation!</p></div>`;
    return;
  }

  container.innerHTML = msgs.map(m => {
    const isMine = m.fromId === currentUser.id;
    const sender = isMine ? currentUser : currentChat;
    return `<div class="msg ${isMine ? 'mine' : ''}">
      <div class="msg-avatar" style="background:${sender.color || colorForString(sender.username)}">${avatarInitials(sender.displayName)}</div>
      <div class="msg-bubble">
        ${!isMine ? `<div class="msg-name">${sender.displayName}</div>` : ''}
        ${m.text ? `<div class="msg-text">${m.text}</div>` : ''}
        ${m.file ? `<a class="msg-file" href="${m.file.data}" download="${m.file.name}">
          <span class="msg-file-icon">${fileIcon(m.file.name)}</span>
          <div><div class="msg-file-name">${m.file.name}</div><div class="msg-file-size">${formatSize(m.file.size)}</div></div>
          <span style="margin-left:auto">⬇️</span>
        </a>` : ''}
        <div class="msg-time">${timeAgo(m.createdAt)}</div>
      </div>
    </div>`;
  }).join('');

  container.scrollTop = container.scrollHeight;
}

document.getElementById('btn-send-msg').addEventListener('click', sendMessage);
document.getElementById('chat-input-box').addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
});

function sendMessage() {
  if (!currentChat) return;
  const input = document.getElementById('chat-input-box');
  const text = input.value.trim();
  if (!text) return;
  DB.sendMessage(currentUser.id, currentChat.id, { text });
  input.value = '';
  renderMessages();
}

document.getElementById('btn-attach-file').addEventListener('click', () => {
  document.getElementById('chat-file-input').click();
});

document.getElementById('chat-file-input').addEventListener('change', function () {
  const file = this.files[0];
  if (!file || !currentChat) return;
  if (file.size > 5 * 1024 * 1024) return notify('File too large. Max 5MB in chat.');

  const reader = new FileReader();
  reader.onload = e => {
    DB.sendMessage(currentUser.id, currentChat.id, {
      file: { name: file.name, size: file.size, data: e.target.result }
    });
    renderMessages();
    notify('File sent!');
  };
  reader.readAsDataURL(file);
  this.value = '';
});

// ─── FILES ───────────────────────────────────────────
function renderFiles() {
  document.getElementById('page-files').classList.add('active');
  document.getElementById('topbar-title').textContent = 'Files';

  const files = DB.getFiles();
  const grid = document.getElementById('files-grid');

  if (files.length === 0) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><div class="empty-state-icon">📁</div><h3>No files yet</h3><p>Upload files to share with the class.</p></div>`;
    return;
  }

  grid.innerHTML = files.map(f => `
    <div class="file-card">
      <div class="file-card-icon">${fileIcon(f.name)}</div>
      <div class="file-card-name" title="${f.name}">${f.name}</div>
      <div class="file-card-meta">${formatSize(f.size)} • ${f.uploaderName}</div>
      <div class="file-card-meta">${timeAgo(f.uploadedAt)}</div>
      <div style="display:flex;gap:6px;margin-top:6px">
        <a href="${f.data}" download="${f.name}" class="btn btn-primary btn-sm" style="text-decoration:none">⬇️ Download</a>
        ${(currentUser.role === 'teacher' || f.uploaderId === currentUser.id) ? `<button class="btn btn-secondary btn-sm" onclick="deleteFile('${f.id}',event)">🗑️</button>` : ''}
      </div>
    </div>`).join('');
}

function deleteFile(id, e) {
  e.stopPropagation();
  if (!confirm('Delete this file?')) return;
  DB.deleteFile(id);
  renderFiles();
  notify('File deleted.');
}

document.getElementById('upload-zone').addEventListener('click', () => document.getElementById('file-input').click());
document.getElementById('upload-zone').addEventListener('dragover', e => { e.preventDefault(); e.currentTarget.classList.add('drag'); });
document.getElementById('upload-zone').addEventListener('dragleave', e => e.currentTarget.classList.remove('drag'));
document.getElementById('upload-zone').addEventListener('drop', e => {
  e.preventDefault(); e.currentTarget.classList.remove('drag');
  handleFiles(e.dataTransfer.files);
});
document.getElementById('file-input').addEventListener('change', function () { handleFiles(this.files); this.value = ''; });

function handleFiles(fileList) {
  let count = 0;
  Array.from(fileList).forEach(file => {
    if (file.size > 10 * 1024 * 1024) { notify(`${file.name} is too large (max 10MB).`); return; }
    const reader = new FileReader();
    reader.onload = e => {
      DB.addFile({ name: file.name, size: file.size, type: file.type, data: e.target.result, uploaderId: currentUser.id, uploaderName: currentUser.displayName });
      count++;
      renderFiles();
    };
    reader.readAsDataURL(file);
  });
  setTimeout(() => { if (count > 0) notify(`${count} file${count > 1 ? 's' : ''} uploaded!`); }, 500);
}

// ─── ASSIGNMENTS ──────────────────────────────────────
function renderAssignments() {
  document.getElementById('page-assignments').classList.add('active');
  document.getElementById('topbar-title').textContent = 'Assignments';
  document.getElementById('btn-new-assignment').classList.toggle('hidden', currentUser.role !== 'teacher');

  const assigns = DB.getAssignments();
  const list = document.getElementById('assignments-list');

  if (assigns.length === 0) {
    list.innerHTML = `<div class="empty-state"><div class="empty-state-icon">📋</div><h3>No assignments</h3><p>${currentUser.role === 'teacher' ? 'Create an assignment.' : 'No assignments yet.'}</p></div>`;
    return;
  }

  const sorted = [...assigns].sort((a, b) => a.dueDate > b.dueDate ? 1 : -1);

  list.innerHTML = sorted.map(a => {
    const daysLeft = Math.ceil((new Date(a.dueDate + 'T23:59:59') - new Date()) / 86400000);
    const overdue = daysLeft < 0;
    const submitted = a.submissions && a.submissions[currentUser.id];
    const submissionCount = Object.keys(a.submissions || {}).length;

    const statusColor = overdue ? 'var(--danger)' : daysLeft <= 2 ? '#d97706' : 'var(--success)';

    return `<div class="assign-card">
      <div class="assign-status" style="background:${statusColor}"></div>
      <div class="assign-info">
        <div class="assign-title">${a.title}</div>
        <div class="assign-desc">${a.description}</div>
        <div class="assign-meta">
          <span class="assign-meta-item">📅 Due ${formatDate(a.dueDate)}</span>
          <span class="assign-meta-item">⭐ ${a.points} pts</span>
          <span class="assign-meta-item">👤 ${a.createdByName}</span>
          ${currentUser.role === 'teacher' ? `<span class="assign-meta-item">📥 ${submissionCount} submission${submissionCount !== 1 ? 's' : ''}</span>` : ''}
        </div>
      </div>
      <div class="assign-actions">
        ${overdue ? '<span class="badge badge-red">Past Due</span>' : daysLeft === 0 ? '<span class="badge badge-yellow">Due Today</span>' : `<span class="badge badge-blue">${daysLeft}d left</span>`}
        ${currentUser.role === 'student'
          ? (submitted
            ? '<span class="badge badge-green">✓ Submitted</span>'
            : `<button class="btn btn-primary btn-sm" onclick="openSubmitModal('${a.id}')">Submit</button>`)
          : `<button class="btn btn-secondary btn-sm" onclick="viewSubmissions('${a.id}')">View Submissions</button>
             <button class="btn btn-danger btn-sm" onclick="deleteAssignment('${a.id}')">Delete</button>`}
      </div>
    </div>`;
  }).join('');
}

// Submit assignment
function openSubmitModal(id) {
  document.getElementById('submit-assign-id').value = id;
  const assign = DB.getAssignments().find(a => a.id === id);
  document.getElementById('submit-assign-title').textContent = assign?.title || 'Assignment';
  document.getElementById('modal-submit').classList.remove('hidden');
}

document.getElementById('btn-close-submit-modal').addEventListener('click', () => {
  document.getElementById('modal-submit').classList.add('hidden');
});

document.getElementById('btn-submit-assignment').addEventListener('click', () => {
  const id = document.getElementById('submit-assign-id').value;
  const notes = document.getElementById('submit-notes').value.trim();
  const file = document.getElementById('submit-file').files[0];

  const doSubmit = (fileData) => {
    DB.submitAssignment(id, currentUser.id, {
      notes,
      file: fileData,
      studentName: currentUser.displayName
    });
    document.getElementById('modal-submit').classList.add('hidden');
    document.getElementById('submit-notes').value = '';
    document.getElementById('submit-file').value = '';
    renderAssignments();
    notify('Assignment submitted!');
  };

  if (file) {
    const reader = new FileReader();
    reader.onload = e => doSubmit({ name: file.name, size: file.size, data: e.target.result });
    reader.readAsDataURL(file);
  } else {
    doSubmit(null);
  }
});

function viewSubmissions(id) {
  const assign = DB.getAssignments().find(a => a.id === id);
  if (!assign) return;

  const subs = Object.entries(assign.submissions || {});
  document.getElementById('submissions-title').textContent = assign.title;
  const list = document.getElementById('submissions-list');

  if (subs.length === 0) {
    list.innerHTML = '<p style="color:var(--text3);font-size:14px">No submissions yet.</p>';
  } else {
    list.innerHTML = subs.map(([uid, sub]) => `
      <div style="border:1px solid var(--border);border-radius:10px;padding:14px;margin-bottom:10px">
        <div style="font-size:14px;font-weight:700;margin-bottom:6px">${sub.studentName}</div>
        ${sub.notes ? `<p style="font-size:13px;color:var(--text2);margin-bottom:8px">${sub.notes}</p>` : ''}
        ${sub.file ? `<a href="${sub.file.data}" download="${sub.file.name}" class="btn btn-secondary btn-sm">${fileIcon(sub.file.name)} ${sub.file.name}</a>` : ''}
        <div style="font-size:12px;color:var(--text3);margin-top:8px">Submitted ${timeAgo(sub.submittedAt)}</div>
      </div>`).join('');
  }

  document.getElementById('modal-submissions').classList.remove('hidden');
}

document.getElementById('btn-close-submissions').addEventListener('click', () => {
  document.getElementById('modal-submissions').classList.add('hidden');
});

function deleteAssignment(id) {
  if (!confirm('Delete this assignment?')) return;
  DB.deleteAssignment(id);
  renderAssignments();
  notify('Assignment deleted.');
}

// New assignment modal
document.getElementById('btn-new-assignment').addEventListener('click', () => {
  document.getElementById('modal-new-assignment').classList.remove('hidden');
});
document.getElementById('btn-close-assign-modal').addEventListener('click', () => {
  document.getElementById('modal-new-assignment').classList.add('hidden');
});
document.getElementById('btn-create-assignment').addEventListener('click', () => {
  const title = document.getElementById('assign-title-input').value.trim();
  const desc = document.getElementById('assign-desc-input').value.trim();
  const dueDate = document.getElementById('assign-due-input').value;
  const points = parseInt(document.getElementById('assign-points-input').value) || 100;

  if (!title || !dueDate) return notify('Please fill in title and due date.');
  DB.addAssignment({ title, description: desc, dueDate, points, createdBy: currentUser.id, createdByName: currentUser.displayName });
  document.getElementById('modal-new-assignment').classList.add('hidden');
  document.getElementById('assign-title-input').value = '';
  document.getElementById('assign-desc-input').value = '';
  document.getElementById('assign-due-input').value = '';
  renderAssignments();
  notify('Assignment created!');
});

// ─── MEMBERS ────────────────────────────────────────
function renderMembers() {
  document.getElementById('page-members').classList.add('active');
  document.getElementById('topbar-title').textContent = 'Members';

  const users = DB.getAllUsers();
  const list = document.getElementById('members-list');

  const teachers = users.filter(u => u.role === 'teacher');
  const students = users.filter(u => u.role === 'student');

  const renderGroup = (arr, label) => arr.length === 0 ? '' : `
    <h3 style="font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--text3);margin-bottom:12px">${label} (${arr.length})</h3>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px;margin-bottom:28px">
      ${arr.map(u => `
        <div style="background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:16px;display:flex;align-items:center;gap:12px">
          <div style="width:44px;height:44px;border-radius:50%;background:${u.color || colorForString(u.username)};display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:16px;flex-shrink:0">${avatarInitials(u.displayName)}</div>
          <div style="flex:1;min-width:0">
            <div style="font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${u.displayName}</div>
            <div style="font-size:12px;color:var(--text3)">@${u.username}</div>
          </div>
          ${u.id !== currentUser.id ? `<button class="btn-icon" title="Message" onclick="startChat('${u.id}')">💬</button>` : '<span class="badge badge-blue" style="font-size:11px">You</span>'}
        </div>`).join('')}
    </div>`;

  list.innerHTML = renderGroup(teachers, 'Teachers') + renderGroup(students, 'Students');
}

function startChat(userId) {
  navigate('chat');
  setTimeout(() => openChat(userId), 50);
}

// ─── CLOSE MODALS ON OVERLAY CLICK ──────────────────
document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', e => {
    if (e.target === overlay) overlay.classList.add('hidden');
  });
});
