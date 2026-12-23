const API_URL = '/api/tasks';

const translations = {
  en: {
    appName: 'Eman TaskFlow',
    todayProgress: "Today's Progress",
    taskPlaceholder: 'What needs to be done?',
    catPersonal: 'Personal',
    catStudy: 'Study',
    catWork: 'Work',
    catProjects: 'Projects',
    priorityLow: 'Low',
    priorityMedium: 'Medium',
    priorityHigh: 'High',
    addBtn: 'Add Task',
    dueTodayTitle: 'Due Today & Overdue',
    searchPlaceholder: 'Search tasks...',
    filterAll: 'All',
    filterActive: 'Active',
    filterCompleted: 'Completed',
    allCategories: 'All Categories',
    statTotal: 'Total',
    statCompleted: 'Completed',
    statActive: 'Active',
    statOverdue: 'Overdue',
    overallRate: 'Completion Rate',
    byCategoryTitle: 'By Category',
    languageLabel: 'Language',
    languageDesc: 'Switch between Arabic (RTL) and English (LTR)',
    syncLabel: 'Cloud Sync',
    syncDesc: 'Connected to MongoDB Atlas',
    refreshBtn: 'Refresh',
    aboutLabel: 'About App',
    navToday: 'Today',
    navTasks: 'Tasks',
    navStats: 'Stats',
    navSettings: 'Settings',
    online: 'Online',
    offline: 'Offline',
    overdueTag: 'Overdue',
    emptyToday: 'No tasks due today. Great job!',
    emptyAll: 'No matching tasks found.',
    editTitle: 'Edit task',
    editPrompt: 'Update task title:',
    toggleTitle: 'Toggle complete',
    deleteTitle: 'Delete task',
    todayCaption: (done, total) => `${done} of ${total} tasks completed`,
    langSwitchBtn: 'العربية',
    errorSave: 'Failed to save task.',
    errorUpdate: 'Failed to update task.',
    errorDelete: 'Failed to delete task.'
  },
  ar: {
    appName: 'إيمان تاسك فلو',
    todayProgress: 'تقدم اليوم',
    taskPlaceholder: 'ما الذي يجب فعله؟',
    catPersonal: 'شخصي',
    catStudy: 'دراسة',
    catWork: 'عمل',
    catProjects: 'مشاريع',
    priorityLow: 'منخفض',
    priorityMedium: 'متوسط',
    priorityHigh: 'عالي',
    addBtn: 'إضافة مهمة',
    dueTodayTitle: 'مستحق اليوم ومتأخر',
    searchPlaceholder: 'ابحثي في المهام...',
    filterAll: 'الكل',
    filterActive: 'نشط',
    filterCompleted: 'مكتمل',
    allCategories: 'كل التصنيفات',
    statTotal: 'الإجمالي',
    statCompleted: 'المكتمل',
    statActive: 'النشط',
    statOverdue: 'المتأخر',
    overallRate: 'نسبة الإنجاز',
    byCategoryTitle: 'حسب التصنيف',
    languageLabel: 'اللغة',
    languageDesc: 'التبديل بين العربية (RTL) والإنجليزية (LTR)',
    syncLabel: 'المزامنة السحابية',
    syncDesc: 'متصل بقاعدة بيانات MongoDB Atlas',
    refreshBtn: 'تحديث',
    aboutLabel: 'عن التطبيق',
    navToday: 'اليوم',
    navTasks: 'المهام',
    navStats: 'الإحصائيات',
    navSettings: 'الإعدادات',
    online: 'متصل',
    offline: 'غير متصل',
    overdueTag: 'متأخر',
    emptyToday: 'لا توجد مهام مستحقة اليوم. عمل رائع!',
    emptyAll: 'لا توجد مهام مطابقة.',
    editTitle: 'تعديل المهمة',
    editPrompt: 'أدخلي العنوان الجديد للمهمة:',
    toggleTitle: 'تبديل الحالة',
    deleteTitle: 'حذف المهمة',
    todayCaption: (done, total) => `تم إنجاز ${done} من ${total} مهام`,
    langSwitchBtn: 'English',
    errorSave: 'تعذر حفظ المهمة.',
    errorUpdate: 'تعذر تعديل المهمة.',
    errorDelete: 'تعذر حذف المهمة.'
  }
};

let currentLang = localStorage.getItem('taskflow_lang') || 'en';
let tasks = [];

function t(key, ...args) {
  const dict = translations[currentLang] || translations.en;
  const val = dict[key];
  return typeof val === 'function' ? val(...args) : (val ?? key);
}

function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatHeaderDate() {
  const el = document.getElementById('header-date');
  if (!el) return;
  const locale = currentLang === 'ar' ? 'ar-EG' : 'en-US';
  el.textContent = new Date().toLocaleDateString(locale, {
    weekday: 'long',
    month: 'short',
    day: 'numeric'
  });
}

function setStatus(isOnline) {
  const pill = document.getElementById('api-status');
  if (!pill) return;
  pill.textContent = isOnline ? t('online') : t('offline');
  pill.classList.toggle('online', isOnline);
  pill.classList.toggle('offline', !isOnline);
}

function applyLanguage() {
  const isAr = currentLang === 'ar';
  document.documentElement.lang = isAr ? 'ar' : 'en';
  document.documentElement.dir = isAr ? 'rtl' : 'ltr';
  localStorage.setItem('taskflow_lang', currentLang);

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key) el.textContent = t(key);
  });

  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (key) el.placeholder = t(key);
  });

  const langBtn = document.getElementById('lang-toggle');
  if (langBtn) langBtn.textContent = t('langSwitchBtn');

  formatHeaderDate();
  setStatus(navigator.onLine);
  renderAll();
}

async function fetchTasks() {
  try {
    const res = await fetch(API_URL, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    tasks = Array.isArray(data) ? data : (data.tasks || []);
    setStatus(true);
  } catch (err) {
    console.error('fetchTasks error:', err);
    setStatus(false);
  }
  renderAll();
}

async function addTask(e) {
  e?.preventDefault();
  const titleEl = document.getElementById('task-title');
  const catEl = document.getElementById('task-category');
  const prioEl = document.getElementById('task-priority');
  const dueEl = document.getElementById('task-due');

  const title = titleEl?.value.trim();
  if (!title) return;

  const payload = {
    title,
    category: catEl?.value || 'personal',
    priority: prioEl?.value || 'medium',
    dueDate: dueEl?.value || getTodayISO()
  };

  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    if (titleEl) titleEl.value = '';
    await fetchTasks();
  } catch (err) {
    console.error('addTask error:', err);
    alert(t('errorSave'));
  }
}

async function editTask(task) {
  const id = task._id || task.id;
  if (!id) return;

  const nextTitle = prompt(t('editPrompt'), task.title);
  if (nextTitle === null) return;

  const trimmed = nextTitle.trim();
  if (!trimmed || trimmed === task.title) return;

  try {
    const res = await fetch(`${API_URL}/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: trimmed })
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    await fetchTasks();
  } catch (err) {
    console.error('editTask error:', err);
    alert(t('errorUpdate'));
  }
}

async function toggleTask(task) {
  const id = task._id || task.id;
  if (!id) return;

  try {
    const res = await fetch(`${API_URL}/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed: !task.completed })
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    await fetchTasks();
  } catch (err) {
    console.error('toggleTask error:', err);
    alert(t('errorUpdate'));
  }
}

async function deleteTask(task) {
  const id = task._id || task.id;
  if (!id) return;

  try {
    const res = await fetch(`${API_URL}/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    await fetchTasks();
  } catch (err) {
    console.error('deleteTask error:', err);
    alert(t('errorDelete'));
  }
}

function getCategoryLabel(cat) {
  const map = {
    personal: t('catPersonal'),
    study: t('catStudy'),
    work: t('catWork'),
    projects: t('catProjects')
  };
  return map[cat?.toLowerCase()] || cat || '';
}

function getPriorityLabel(prio) {
  const map = {
    low: t('priorityLow'),
    medium: t('priorityMedium'),
    high: t('priorityHigh')
  };
  return map[prio?.toLowerCase()] || prio || '';
}

function createTaskElement(task) {
  const today = getTodayISO();
  const dueShort = task.dueDate ? String(task.dueDate).slice(0, 10) : '';
  const isOverdue = !task.completed && dueShort && dueShort < today;

  const li = document.createElement('li');
  li.className = `task-item${task.completed ? ' completed' : ''}`;

  const content = document.createElement('div');
  content.className = 'task-content';

  const title = document.createElement('div');
  title.className = 'task-title';
  title.textContent = task.title;

  const meta = document.createElement('div');
  meta.className = 'task-meta';

  if (task.category) {
    const catBadge = document.createElement('span');
    catBadge.className = `badge cat-${task.category.toLowerCase()}`;
    catBadge.textContent = getCategoryLabel(task.category);
    meta.appendChild(catBadge);
  }

  if (task.priority) {
    const prioBadge = document.createElement('span');
    prioBadge.className = `badge prio-${task.priority.toLowerCase()}`;
    prioBadge.textContent = getPriorityLabel(task.priority);
    meta.appendChild(prioBadge);
  }

  if (dueShort) {
    const dateBadge = document.createElement('span');
    dateBadge.className = `badge ${isOverdue ? 'overdue-tag' : 'date-tag'}`;
    dateBadge.textContent = isOverdue ? `${t('overdueTag')}: ${dueShort}` : dueShort;
    meta.appendChild(dateBadge);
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

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'icon-btn';
  deleteBtn.textContent = '🗑';
  deleteBtn.title = t('deleteTitle');
  deleteBtn.setAttribute('aria-label', t('deleteTitle'));
  deleteBtn.addEventListener('click', () => deleteTask(task));

  actions.append(editBtn, toggleBtn, deleteBtn);
  li.append(content, actions);
  return li;
}

function renderToday() {
  const list = document.getElementById('today-list');
  const today = getTodayISO();

  const normalizeDue = (val) => (val ? String(val).slice(0, 10) : '');

  const todayTasks = tasks.filter((tk) => {
    const due = normalizeDue(tk.dueDate);
    return !due || due <= today;
  });

  const doneCount = todayTasks.filter((tk) => tk.completed).length;
  const pct = todayTasks.length === 0 ? 0 : Math.round((doneCount / todayTasks.length) * 100);

  const percentEl = document.getElementById('today-percent');
  const barEl = document.getElementById('today-progress-bar');
  const captionEl = document.getElementById('today-caption');

  if (percentEl) percentEl.textContent = `${pct}%`;
  if (barEl) barEl.style.width = `${pct}%`;
  if (captionEl) captionEl.textContent = t('todayCaption', doneCount, todayTasks.length);

  if (!list) return;
  list.innerHTML = '';

  const visibleToday = [...todayTasks].sort(
    (a, b) => Number(Boolean(a.completed)) - Number(Boolean(b.completed))
  );

  if (visibleToday.length === 0) {
    list.innerHTML = `<li class="empty-state">${t('emptyToday')}</li>`;
    return;
  }

  visibleToday.forEach((tk) => list.appendChild(createTaskElement(tk)));
}

function renderAllTasks() {
  const list = document.getElementById('all-list');
  if (!list) return;

  const query = (document.getElementById('search-input')?.value || '').trim().toLowerCase();
  const statusFilter = document.getElementById('filter-status')?.value || 'all';
  const catFilter = document.getElementById('filter-category')?.value || 'all';

  const filtered = tasks.filter((tk) => {
    const matchesSearch = !query || (tk.title || '').toLowerCase().includes(query);
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'completed' && tk.completed) ||
      (statusFilter === 'active' && !tk.completed);
    const matchesCat = catFilter === 'all' || (tk.category || '').toLowerCase() === catFilter;
    return matchesSearch && matchesStatus && matchesCat;
  });

  list.innerHTML = '';
  if (filtered.length === 0) {
    list.innerHTML = `<li class="empty-state">${t('emptyAll')}</li>`;
    return;
  }

  filtered.forEach((tk) => list.appendChild(createTaskElement(tk)));
}

function renderStats() {
  const today = getTodayISO();
  const total = tasks.length;
  const completed = tasks.filter((tk) => tk.completed).length;
  const active = total - completed;
  const overdue = tasks.filter((tk) => {
    const due = tk.dueDate ? String(tk.dueDate).slice(0, 10) : '';
    return !tk.completed && due && due < today;
  }).length;
  const pct = total === 0 ? 0 : Math.round((completed / total) * 100);

  const elTotal = document.getElementById('stat-total');
  const elCompleted = document.getElementById('stat-completed');
  const elActive = document.getElementById('stat-active');
  const elOverdue = document.getElementById('stat-overdue');
  const elOverallPct = document.getElementById('overall-percent');
  const elOverallBar = document.getElementById('overall-progress-bar');
  const elCatBars = document.getElementById('category-bars');

  if (elTotal) elTotal.textContent = String(total);
  if (elCompleted) elCompleted.textContent = String(completed);
  if (elActive) elActive.textContent = String(active);
  if (elOverdue) elOverdue.textContent = String(overdue);
  if (elOverallPct) elOverallPct.textContent = `${pct}%`;
  if (elOverallBar) elOverallBar.style.width = `${pct}%`;

  if (elCatBars) {
    elCatBars.innerHTML = '';
    const categories = ['personal', 'study', 'work', 'projects'];
    categories.forEach((cat) => {
      const catTasks = tasks.filter((tk) => (tk.category || '').toLowerCase() === cat);
      const catDone = catTasks.filter((tk) => tk.completed).length;
      const catPct = catTasks.length === 0 ? 0 : Math.round((catDone / catTasks.length) * 100);

      const row = document.createElement('div');
      row.className = 'category-bar-item';
      row.innerHTML = `
        <div class="progress-info">
          <span>${getCategoryLabel(cat)}</span>
          <strong>${catDone}/${catTasks.length} (${catPct}%)</strong>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width: ${catPct}%"></div>
        </div>
      `;
      elCatBars.appendChild(row);
    });
  }
}

function renderAll() {
  renderToday();
  renderAllTasks();
  renderStats();
}

function setupTabs() {
  const navButtons = document.querySelectorAll('.nav-btn');
  const tabViews = document.querySelectorAll('.tab-view');

  navButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const tabName = btn.getAttribute('data-tab');
      if (!tabName) return;

      navButtons.forEach((b) => b.classList.toggle('active', b === btn));
      tabViews.forEach((v) => v.classList.toggle('active', v.id === `view-${tabName}`));
      renderAll();
    });
  });
}

function bindEvents() {
  const taskForm = document.getElementById('task-form');
  if (taskForm) taskForm.addEventListener('submit', addTask);

  const searchInput = document.getElementById('search-input');
  if (searchInput) searchInput.addEventListener('input', renderAllTasks);

  const filterStatus = document.getElementById('filter-status');
  if (filterStatus) filterStatus.addEventListener('change', renderAllTasks);

  const filterCategory = document.getElementById('filter-category');
  if (filterCategory) filterCategory.addEventListener('change', renderAllTasks);

  const langToggle = document.getElementById('lang-toggle');
  if (langToggle) {
    langToggle.addEventListener('click', () => {
      currentLang = currentLang === 'en' ? 'ar' : 'en';
      applyLanguage();
    });
  }

  const refreshBtn = document.getElementById('refresh-btn');
  if (refreshBtn) refreshBtn.addEventListener('click', fetchTasks);

  window.addEventListener('online', () => {
    setStatus(true);
    fetchTasks();
  });

  window.addEventListener('offline', () => {
    setStatus(false);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const dueEl = document.getElementById('task-due');
  if (dueEl && !dueEl.value) dueEl.value = getTodayISO();

  setupTabs();
  bindEvents();
  applyLanguage();
  fetchTasks();
});
