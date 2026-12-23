const API_URL = '/api/tasks';

let tasks = [];
let currentFilter = 'all';
let currentLang = localStorage.getItem('taskflow_lang') || 'ar';

const translations = {
  ar: {
    appTitle: 'Eman TaskFlow',
    appSubtitle: 'تطبيق إدارة المهام — واجهة PWA سريعة ومتصلة بقاعدة البيانات',
    installBtn: 'تثبيت التطبيق',
    online: 'متصل',
    offline: 'غير متصل',
    addTitle: 'إضافة مهمة جديدة',
    titlePlaceholder: 'اكتبي عنوان المهمة...',
    catWork: 'عمل',
    catStudy: 'دراسة',
    catPersonal: 'شخصي',
    prioLow: 'منخفضة',
    prioMedium: 'متوسطة',
    prioHigh: 'عالية',
    addBtn: 'إضافة',
    filterAll: 'الكل',
    filterActive: 'قيد التنفيذ',
    filterCompleted: 'مكتملة',
    statTotal: 'الإجمالي',
    statActive: 'المتبقية',
    statCompleted: 'المكتملة',
    statOverdue: 'متأخرة',
    emptyTasks: 'لا توجد مهام مطابقة للفلتر الحالي.',
    editPrompt: 'عدّلي عنوان المهمة:',
    editTitle: 'تعديل المهمة',
    toggleTitle: 'تغيير حالة الإنجاز',
    deleteTitle: 'حذف المهمة',
    duePrefix: 'الموعد:',
    overdueTag: 'متأخرة',
    errorLoad: 'تعذر تحميل المهام من الخادم.',
    errorSave: 'تعذر حفظ المهمة.',
    errorUpdate: 'تعذر تحديث المهمة.',
    errorDelete: 'تعذر حذف المهمة.'
  },
  en: {
    appTitle: 'Eman TaskFlow',
    appSubtitle: 'Task Manager — Mobile-first PWA connected to MongoDB Atlas',
    installBtn: 'Install App',
    online: 'Online',
    offline: 'Offline',
    addTitle: 'Add New Task',
    titlePlaceholder: 'Enter task title...',
    catWork: 'Work',
    catStudy: 'Study',
    catPersonal: 'Personal',
    prioLow: 'Low',
    prioMedium: 'Medium',
    prioHigh: 'High',
    addBtn: 'Add',
    filterAll: 'All',
    filterActive: 'Active',
    filterCompleted: 'Completed',
    statTotal: 'Total',
    statActive: 'Active',
    statCompleted: 'Completed',
    statOverdue: 'Overdue',
    emptyTasks: 'No tasks match the current filter.',
    editPrompt: 'Edit task title:',
    editTitle: 'Edit task',
    toggleTitle: 'Toggle completion',
    deleteTitle: 'Delete task',
    duePrefix: 'Due:',
    overdueTag: 'Overdue',
    errorLoad: 'Failed to load tasks from the server.',
    errorSave: 'Failed to save task.',
    errorUpdate: 'Failed to update task.',
    errorDelete: 'Failed to delete task.'
  }
};

// DOM Elements
const taskForm = document.getElementById('taskForm');
const taskTitleInput = document.getElementById('taskTitle');
const taskCategorySelect = document.getElementById('taskCategory');
const taskPrioritySelect = document.getElementById('taskPriority');
const taskDueDateInput = document.getElementById('taskDueDate');
const taskListEl = document.getElementById('taskList');
const emptyStateEl = document.getElementById('emptyState');
const filterBtns = document.querySelectorAll('.filter-btn');
const langToggleBtn = document.getElementById('langToggle');
const statusBadgeEl = document.getElementById('statusBadge');
const installBtn = document.getElementById('installBtn');

let deferredPrompt = null;

function t(key) {
  return translations[currentLang]?.[key] || translations.en[key] || key;
}

function applyLanguage() {
  const isAr = currentLang === 'ar';
  document.documentElement.lang = isAr ? 'ar' : 'en';
  document.documentElement.dir = isAr ? 'rtl' : 'ltr';
  localStorage.setItem('taskflow_lang', currentLang);

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    el.textContent = t(key);
  });

  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.getAttribute('data-i18n-placeholder');
    el.placeholder = t(key);
  });

  langToggleBtn.textContent = isAr ? 'EN' : 'AR';
  updateOnlineStatus();
  renderAll();
}

function updateOnlineStatus() {
  const online = navigator.onLine;
  statusBadgeEl.textContent = online ? t('online') : t('offline');
  statusBadgeEl.classList.toggle('online', online);
  statusBadgeEl.classList.toggle('offline', !online);
}

function isOverdue(task) {
  if (task.completed || !task.dueDate) return false;
  const due = new Date(task.dueDate);
  if (Number.isNaN(due.getTime())) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  due.setHours(0, 0, 0, 0);
  return due < today;
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(currentLang === 'ar' ? 'ar-EG' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

function categoryLabel(category) {
  const map = {
    work: t('catWork'),
    study: t('catStudy'),
    personal: t('catPersonal')
  };
  return map[category] || category || t('catPersonal');
}

function priorityLabel(priority) {
  const map = {
    low: t('prioLow'),
    medium: t('prioMedium'),
    high: t('prioHigh')
  };
  return map[priority] || priority || t('prioMedium');
}

function updateStats() {
  const total = tasks.length;
  const completed = tasks.filter((item) => item.completed).length;
  const overdue = tasks.filter((item) => isOverdue(item)).length;
  const active = total - completed;

  document.getElementById('statTotal').textContent = total;
  document.getElementById('statActive').textContent = active;
  document.getElementById('statCompleted').textContent = completed;
  document.getElementById('statOverdue').textContent = overdue;
}

function createTaskElement(task) {
  const li = document.createElement('li');
  li.className = `task-item${task.completed ? ' completed' : ''}${isOverdue(task) ? ' overdue' : ''}`;

  const content = document.createElement('div');
  content.className = 'task-content';

  const title = document.createElement('div');
  title.className = 'task-title';
  title.textContent = task.title;

  const meta = document.createElement('div');
  meta.className = 'task-meta';

  const catBadge = document.createElement('span');
  catBadge.className = 'badge category';
  catBadge.textContent = categoryLabel(task.category);

  const prioBadge = document.createElement('span');
  prioBadge.className = `badge priority-${task.priority || 'medium'}`;
  prioBadge.textContent = priorityLabel(task.priority);

  meta.append(catBadge, prioBadge);

  if (task.dueDate) {
    const dueBadge = document.createElement('span');
    dueBadge.className = 'badge due';
    dueBadge.textContent = `${t('duePrefix')} ${formatDate(task.dueDate)}`;
    meta.appendChild(dueBadge);
  }

  if (isOverdue(task)) {
    const overdueBadge = document.createElement('span');
    overdueBadge.className = 'badge overdue-tag';
    overdueBadge.textContent = t('overdueTag');
    meta.appendChild(overdueBadge);
  }

  content.append(title, meta);

  const actions = document.createElement('div');
  actions.className = 'task-actions';

  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'icon-btn';
  editBtn.textContent = '✎';
  editBtn.title = t('editTitle');
  editBtn.setAttribute('aria-label', t('editTitle'));
  editBtn.addEventListener('click', () => editTask(task));

  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = 'icon-btn';
  toggleBtn.textContent = task.completed ? '↺' : '✓';
  toggleBtn.title = t('toggleTitle');
  toggleBtn.setAttribute('aria-label', t('toggleTitle'));
  toggleBtn.addEventListener('click', () => toggleTask(task));

  const delBtn = document.createElement('button');
  delBtn.type = 'button';
  delBtn.className = 'icon-btn danger';
  delBtn.textContent = '🗑';
  delBtn.title = t('deleteTitle');
  delBtn.setAttribute('aria-label', t('deleteTitle'));
  delBtn.addEventListener('click', () => deleteTask(task._id));

  actions.append(editBtn, toggleBtn, delBtn);
  li.append(content, actions);
  return li;
}

function renderTasks() {
  const filtered = tasks.filter((task) => {
    if (currentFilter === 'active') return !task.completed;
    if (currentFilter === 'completed') return task.completed;
    return true;
  });

  taskListEl.innerHTML = '';

  if (filtered.length === 0) {
    emptyStateEl.hidden = false;
    return;
  }

  emptyStateEl.hidden = true;
  filtered.forEach((task) => {
    taskListEl.appendChild(createTaskElement(task));
  });
}

function renderAll() {
  updateStats();
  renderTasks();
}

async function fetchTasks() {
  try {
    const res = await fetch(API_URL, { cache: 'no-store' });
    if (!res.ok) throw new Error('Failed to fetch');
    tasks = await res.json();
    renderAll();
  } catch (err) {
    console.error(err);
    alert(t('errorLoad'));
  }
}

async function addTask(e) {
  e.preventDefault();
  const title = taskTitleInput.value.trim();
  if (!title) return;

  const payload = {
    title,
    category: taskCategorySelect.value,
    priority: taskPrioritySelect.value,
    dueDate: taskDueDateInput.value || null
  };

  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Failed to add');
    const created = await res.json();
    tasks.unshift(created);
    taskForm.reset();
    renderAll();
  } catch (err) {
    console.error(err);
    alert(t('errorSave'));
  }
}

async function editTask(task) {
  const newTitle = prompt(t('editPrompt'), task.title);
  if (newTitle === null) return;
  const trimmed = newTitle.trim();
  if (!trimmed || trimmed === task.title) return;

  try {
    const res = await fetch(`${API_URL}/${task._id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: trimmed,
        category: task.category,
        priority: task.priority,
        dueDate: task.dueDate || null
      })
    });
    if (!res.ok) throw new Error('Failed to update');
    const updated = await res.json();
    tasks = tasks.map((item) => (item._id === task._id ? updated : item));
    renderAll();
  } catch (err) {
    console.error(err);
    alert(t('errorUpdate'));
  }
}

async function toggleTask(task) {
  try {
    const res = await fetch(`${API_URL}/${task._id}/toggle`, {
      method: 'PATCH'
    });
    if (!res.ok) throw new Error('Failed to toggle');
    const updated = await res.json();
    tasks = tasks.map((item) => (item._id === task._id ? updated : item));
    renderAll();
  } catch (err) {
    console.error(err);
    alert(t('errorUpdate'));
  }
}

async function deleteTask(id) {
  try {
    const res = await fetch(`${API_URL}/${id}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('Failed to delete');
    tasks = tasks.filter((item) => item._id !== id);
    renderAll();
  } catch (err) {
    console.error(err);
    alert(t('errorDelete'));
  }
}

// Events
taskForm.addEventListener('submit', addTask);

filterBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    currentFilter = btn.dataset.filter;
    filterBtns.forEach((b) => b.classList.toggle('active', b === btn));
    renderTasks();
  });
});

langToggleBtn.addEventListener('click', () => {
  currentLang = currentLang === 'ar' ? 'en' : 'ar';
  applyLanguage();
});

window.addEventListener('online', updateOnlineStatus);
window.addEventListener('offline', updateOnlineStatus);

// PWA Install Prompt (Chrome / Edge / Android)
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  if (installBtn) installBtn.hidden = false;
});

if (installBtn) {
  installBtn.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    installBtn.hidden = true;
  });
}

// Service Worker registration
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const isLocalhost =
      location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (location.protocol === 'https:' || isLocalhost) {
      navigator.serviceWorker
        .register('/sw.js', { updateViaCache: 'none' })
        .catch((err) => console.error('SW registration failed:', err));
    }
  });
}

// Init
applyLanguage();
fetchTasks();
