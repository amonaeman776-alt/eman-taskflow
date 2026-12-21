const statusEl = document.getElementById('api-status');
const headerDateEl = document.getElementById('header-date');
const formEl = document.getElementById('task-form');
const titleEl = document.getElementById('task-title');
const categoryEl = document.getElementById('task-category');
const priorityEl = document.getElementById('task-priority');
const dueEl = document.getElementById('task-due');
const todayListEl = document.getElementById('today-list');
const allListEl = document.getElementById('all-list');
const searchEl = document.getElementById('search-input');
const filterStatusEl = document.getElementById('filter-status');
const filterCategoryEl = document.getElementById('filter-category');
const langBtn = document.getElementById('lang-toggle');
const refreshBtn = document.getElementById('refresh-btn');

const LANG_KEY = 'eman_taskflow_lang_v1';
const API_URL = '/api/tasks';

const I18N = {
  en: {
    appName: 'Eman TaskFlow',
    online: 'Online',
    offline: 'Offline',
    todayProgress: "Today's Progress",
    taskPlaceholder: 'What needs to be done?',
    searchPlaceholder: 'Search tasks...',
    addBtn: 'Add Task',
    dueTodayTitle: 'Due Today & Overdue',
    emptyToday: 'Nothing due today! Enjoy your day.',
    emptyAll: 'No tasks match your filter.',
    catPersonal: 'Personal',
    catStudy: 'Study',
    catWork: 'Work',
    catProjects: 'Projects',
    allCategories: 'All Categories',
    priorityLow: 'Low',
    priorityMedium: 'Medium',
    priorityHigh: 'High',
    filterAll: 'All',
    filterActive: 'Active',
    filterCompleted: 'Completed',
    overdue: 'Overdue',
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
    toggleBtn: 'العربية',
    caption: (done, total) => `${done} of ${total} tasks completed`
  },
  ar: {
    appName: 'Eman TaskFlow',
    online: 'متصل',
    offline: 'غير متصل',
    todayProgress: 'إنجاز اليوم',
    taskPlaceholder: 'شو المهمة اللي بدك تعمليها؟',
    searchPlaceholder: 'ابحثي في المهام...',
    addBtn: 'إضافة',
    dueTodayTitle: 'مهام اليوم والمتأخرة',
    emptyToday: 'ما في مهام لليوم، يعطيكِ العافية!',
    emptyAll: 'لا توجد مهام مطابقة للبحث.',
    catPersonal: 'شخصي',
    catStudy: 'دراسة',
    catWork: 'شغل',
    catProjects: 'مشاريع',
    allCategories: 'كل التصنيفات',
    priorityLow: 'منخفضة',
    priorityMedium: 'متوسطة',
    priorityHigh: 'عالية',
    filterAll: 'الكل',
    filterActive: 'النشطة',
    filterCompleted: 'المكتملة',
    overdue: 'متأخرة',
    statTotal: 'الإجمالي',
    statCompleted: 'المكتملة',
    statActive: 'النشطة',
    statOverdue: 'المتأخرة',
    overallRate: 'نسبة الإنجاز',
    byCategoryTitle: 'حسب التصنيف',
    languageLabel: 'اللغة',
    languageDesc: 'التبديل بين العربية (RTL) والإنجليزية (LTR)',
    syncLabel: 'المزامنة السحابية',
    syncDesc: 'متصل بـ MongoDB Atlas',
    refreshBtn: 'تحديث',
    aboutLabel: 'عن التطبيق',
    navToday: 'اليوم',
    navTasks: 'المهام',
    navStats: 'الإحصائيات',
    navSettings: 'الإعدادات',
    toggleBtn: 'English',
    caption: (done, total) => `أنجزتِ ${done} من ${total} مهام`
  }
};

let currentLang = localStorage.getItem(LANG_KEY) === 'ar' ? 'ar' : 'en';
let tasks = [];
let isOnline = false;

const t = () => I18N[currentLang];

function getTodayStr() {
  return new Date().toISOString().split('T')[0];
}

function getDateOnly(dateValue) {
  if (!dateValue) return null;
  return new Date(dateValue).toISOString().split('T')[0];
}

function isOverdue(task) {
  if (task.completed || !task.dueDate) return false;
  return getDateOnly(task.dueDate) < getTodayStr();
}

function applyLanguage(lang) {
  currentLang = lang === 'ar' ? 'ar' : 'en';
  localStorage.setItem(LANG_KEY, currentLang);
  document.documentElement.lang = currentLang;
  document.documentElement.dir = currentLang === 'ar' ? 'rtl' : 'ltr';
  langBtn.textContent = t().toggleBtn;

  headerDateEl.textContent = new Date().toLocaleDateString(
    currentLang === 'ar' ? 'ar-EG' : 'en-US',
    { weekday: 'long', month: 'short', day: 'numeric' }
  );

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (t()[key]) el.textContent = t()[key];
  });

  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (t()[key]) el.placeholder = t()[key];
  });

  statusEl.textContent = isOnline ? t().online : t().offline;
  statusEl.classList.toggle('online', isOnline);
  renderAll();
}

function catLabel(cat) {
  const map = {
    personal: t().catPersonal,
    study: t().catStudy,
    work: t().catWork,
    projects: t().catProjects
  };
  return map[cat] || cat;
}

function prioLabel(prio) {
  const map = {
    low: t().priorityLow,
    medium: t().priorityMedium,
    high: t().priorityHigh
  };
  return map[prio] || prio;
}

function createTaskElement(task) {
  const li = document.createElement('li');
  li.className = `task-item ${task.completed ? 'done' : ''}`;

  const body = document.createElement('div');
  body.className = 'task-body';

  const title = document.createElement('div');
  title.className = 'task-title';
  title.textContent = task.title;

  const meta = document.createElement('div');
  meta.className = 'task-meta';

  const catBadge = document.createElement('span');
  catBadge.className = `badge cat-${task.category || 'personal'}`;
  catBadge.textContent = catLabel(task.category || 'personal');
  meta.appendChild(catBadge);

  const prioBadge = document.createElement('span');
  prioBadge.className = `badge prio-${task.priority || 'medium'}`;
  prioBadge.textContent = prioLabel(task.priority || 'medium');
  meta.appendChild(prioBadge);

  if (task.dueDate) {
    const dateBadge = document.createElement('span');
    dateBadge.className = `badge ${isOverdue(task) ? 'overdue' : ''}`;
    dateBadge.textContent = isOverdue(task)
      ? `${t().overdue}: ${getDateOnly(task.dueDate)}`
      : getDateOnly(task.dueDate);
    meta.appendChild(dateBadge);
  }

  body.append(title, meta);

  const actions = document.createElement('div');
  actions.className = 'task-actions';

  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = 'icon-btn';
  toggleBtn.textContent = task.completed ? '↩' : '✓';
  toggleBtn.addEventListener('click', () => toggleTask(task._id));

  const delBtn = document.createElement('button');
  delBtn.type = 'button';
  delBtn.className = 'icon-btn del';
  delBtn.textContent = '🗑';
  delBtn.addEventListener('click', () => deleteTask(task._id));

  actions.append(toggleBtn, delBtn);
  li.append(body, actions);
  return li;
}

function renderList(el, items, emptyText) {
  el.innerHTML = '';
  if (!items.length) {
    const empty = document.createElement('li');
    empty.className = 'empty-state';
    empty.textContent = emptyText;
    el.appendChild(empty);
    return;
  }
  items.forEach((task) => el.appendChild(createTaskElement(task)));
}

function renderAll() {
  const today = getTodayStr();
  const todayItems = tasks.filter((item) => {
    const d = getDateOnly(item.dueDate);
    return !d || d <= today;
  });

  const doneToday = todayItems.filter((item) => item.completed).length;
  const pctToday = todayItems.length ? Math.round((doneToday / todayItems.length) * 100) : 0;
  document.getElementById('today-percent').textContent = `${pctToday}%`;
  document.getElementById('today-progress-bar').style.width = `${pctToday}%`;
  document.getElementById('today-caption').textContent = t().caption(doneToday, todayItems.length);
  renderList(todayListEl, todayItems, t().emptyToday);

  const q = searchEl.value.trim().toLowerCase();
  const statusF = filterStatusEl.value;
  const catF = filterCategoryEl.value;
  const filtered = tasks.filter((item) => {
    if (statusF === 'active' && item.completed) return false;
    if (statusF === 'completed' && !item.completed) return false;
    if (catF !== 'all' && (item.category || 'personal') !== catF) return false;
    if (q && !item.title.toLowerCase().includes(q)) return false;
    return true;
  });
  renderList(allListEl, filtered, t().emptyAll);

  const total = tasks.length;
  const completed = tasks.filter((item) => item.completed).length;
  const active = total - completed;
  const overdue = tasks.filter(isOverdue).length;
  const overallPct = total ? Math.round((completed / total) * 100) : 0;

  document.getElementById('stat-total').textContent = total;
  document.getElementById('stat-completed').textContent = completed;
  document.getElementById('stat-active').textContent = active;
  document.getElementById('stat-overdue').textContent = overdue;
  document.getElementById('overall-percent').textContent = `${overallPct}%`;
  document.getElementById('overall-progress-bar').style.width = `${overallPct}%`;

  const catBars = document.getElementById('category-bars');
  catBars.innerHTML = '';
  ['personal', 'study', 'work', 'projects'].forEach((cat) => {
    const catItems = tasks.filter((item) => (item.category || 'personal') === cat);
    const catDone = catItems.filter((item) => item.completed).length;
    const catPct = catItems.length ? Math.round((catDone / catItems.length) * 100) : 0;

    const wrap = document.createElement('div');
    wrap.className = 'cat-bar-item';
    wrap.innerHTML = `
      <div class="cat-bar-head">
        <span>${catLabel(cat)}</span>
        <strong>${catDone}/${catItems.length} (${catPct}%)</strong>
      </div>
      <div class="progress-track">
        <div class="progress-fill" style="width:${catPct}%"></div>
      </div>
    `;
    catBars.appendChild(wrap);
  });
}

async function checkHealth() {
  try {
    const res = await fetch('/api/health');
    isOnline = res.ok;
  } catch {
    isOnline = false;
  }
  statusEl.textContent = isOnline ? t().online : t().offline;
  statusEl.classList.toggle('online', isOnline);
}

async function fetchTasks() {
  try {
    const res = await fetch(API_URL);
    if (!res.ok) throw new Error('Load failed');
    tasks = await res.json();
    renderAll();
  } catch (err) {
    console.error(err);
  }
}

formEl.addEventListener('submit', async (e) => {
  e.preventDefault();
  const title = titleEl.value.trim();
  if (!title) return;

  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title,
      category: categoryEl.value,
      priority: priorityEl.value,
      dueDate: dueEl.value || null
    })
  });

  if (res.ok) {
    const created = await res.json();
    tasks.unshift(created);
    titleEl.value = '';
    dueEl.value = getTodayStr();
    renderAll();
  }
});

async function toggleTask(id) {
  const res = await fetch(`${API_URL}/${id}/toggle`, { method: 'PATCH' });
  if (res.ok) {
    const updated = await res.json();
    tasks = tasks.map((item) => (item._id === id ? updated : item));
    renderAll();
  }
}

async function deleteTask(id) {
  const res = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
  if (res.ok) {
    tasks = tasks.filter((item) => item._id !== id);
    renderAll();
  }
}

document.querySelectorAll('.nav-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const tab = btn.getAttribute('data-tab');
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.tab-view').forEach((v) => v.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`view-${tab}`).classList.add('active');
  });
});

searchEl.addEventListener('input', renderAll);
filterStatusEl.addEventListener('change', renderAll);
filterCategoryEl.addEventListener('change', renderAll);
langBtn.addEventListener('click', () => applyLanguage(currentLang === 'en' ? 'ar' : 'en'));
refreshBtn.addEventListener('click', () => {
  checkHealth();
  fetchTasks();
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const isLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname);
    if (isLocal) {
      navigator.serviceWorker.getRegistrations().then((regs) => {
        regs.forEach((r) => r.unregister());
      });
      return;
    }
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(() => {});
  });
}

dueEl.value = getTodayStr();
applyLanguage(currentLang);
checkHealth();
fetchTasks();
