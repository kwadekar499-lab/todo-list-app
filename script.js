const STORAGE_KEY = 'todoList.tasks';
const taskForm = document.getElementById('taskForm');
const taskInput = document.getElementById('taskInput');
const taskList = document.getElementById('taskList');
const filterButtons = document.querySelectorAll('.filter-btn');
const clearCompletedBtn = document.getElementById('clearCompletedBtn');
const validationMessage = document.getElementById('validationMessage');
const emptyState = document.getElementById('emptyState');
const totalCount = document.getElementById('totalCount');
const activeCount = document.getElementById('activeCount');
const completedCount = document.getElementById('completedCount');

let tasks = [];
let currentFilter = 'all';

function initApp() {
  loadTasks();
  bindEvents();
  renderTasks();
}

function bindEvents() {
  taskForm.addEventListener('submit', event => {
    event.preventDefault();
    addTask();
  });

  taskInput.addEventListener('input', () => {
    if (validationMessage.textContent) {
      hideValidation();
    }
  });

  taskList.addEventListener('click', handleTaskListClick);
  taskList.addEventListener('keydown', handleTaskListKeydown);

  filterButtons.forEach(button => {
    button.addEventListener('click', () => setFilter(button.dataset.filter));
  });

  clearCompletedBtn.addEventListener('click', clearCompletedTasks);
}

function loadTasks() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    tasks = stored ? JSON.parse(stored) : [];
  } catch (error) {
    tasks = [];
    console.warn('Unable to parse saved tasks:', error);
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function addTask() {
  const text = taskInput.value.trim();

  if (!text) {
    showValidation('Please enter a task before adding.');
    return;
  }

  tasks.push({
    id: Date.now().toString(),
    text,
    completed: false,
    editing: false,
    createdAt: new Date().toISOString(),
  });

  taskInput.value = '';
  saveTasks();
  renderTasks();
}

function renderTasks() {
  const visibleTasks = getFilteredTasks();

  taskList.innerHTML = '';
  emptyState.hidden = visibleTasks.length > 0 || tasks.length > 0;
  clearCompletedBtn.disabled = !tasks.some(task => task.completed);

  visibleTasks.forEach(task => {
    const listItem = document.createElement('li');
    listItem.className = `task-card ${task.completed ? 'completed' : ''}`;
    listItem.dataset.taskId = task.id;

    listItem.innerHTML = `
      <div class="task-main">
        <label class="task-checkbox">
          <input type="checkbox" class="toggle-complete" aria-label="Mark task as completed" ${task.completed ? 'checked' : ''} />
          <span>${task.editing ? 'Editing task' : 'Mark complete'}</span>
        </label>
        ${task.editing ? `
          <div class="task-edit">
            <label class="visually-hidden" for="edit-${task.id}">Edit task</label>
            <input id="edit-${task.id}" class="edit-input" type="text" value="${escapeHtml(task.text)}" aria-label="Edit task text" />
          </div>
        ` : `
          <p class="task-text">${escapeHtml(task.text)}</p>
        `}
      </div>
      <div class="task-actions">
        ${task.editing ? `
          <button class="task-action-btn save-btn" type="button" data-action="save">Save</button>
          <button class="task-action-btn" type="button" data-action="cancel">Cancel</button>
        ` : `
          <button class="task-action-btn" type="button" data-action="edit">Edit</button>
          <button class="task-action-btn delete" type="button" data-action="delete">Delete</button>
        `}
      </div>
    `;

    taskList.appendChild(listItem);
  });

  updateCounters();
  highlightActiveFilter();
}

function getFilteredTasks() {
  if (currentFilter === 'active') {
    return tasks.filter(task => !task.completed);
  }

  if (currentFilter === 'completed') {
    return tasks.filter(task => task.completed);
  }

  return tasks;
}

function toggleComplete(taskId) {
  tasks = tasks.map(task => {
    if (task.id !== taskId) return task;
    return { ...task, completed: !task.completed, editing: false };
  });

  saveTasks();
  renderTasks();
}

function deleteTask(taskId) {
  const task = tasks.find(item => item.id === taskId);
  if (!task) return;

  const confirmed = window.confirm(`Delete task: "${task.text}"?`);
  if (!confirmed) return;

  tasks = tasks.filter(item => item.id !== taskId);
  saveTasks();
  renderTasks();
}

function setTaskEditing(taskId, editing) {
  tasks = tasks.map(task => ({
    ...task,
    editing: task.id === taskId ? editing : false,
  }));

  renderTasks();

  if (editing) {
    const input = document.querySelector(`#edit-${taskId}`);
    input?.focus();
    input?.setSelectionRange(input.value.length, input.value.length);
  }
}

function saveEditedTask(taskId) {
  const listItem = document.querySelector(`li[data-task-id="${taskId}"]`);
  const editInput = listItem?.querySelector('.edit-input');
  if (!editInput) return;

  const updatedText = editInput.value.trim();
  if (!updatedText) {
    showValidation('Task text cannot be empty.');
    editInput.focus();
    return;
  }

  tasks = tasks.map(task => {
    if (task.id !== taskId) return task;
    return { ...task, text: updatedText, editing: false };
  });

  hideValidation();
  saveTasks();
  renderTasks();
}

function clearCompletedTasks() {
  if (!tasks.some(task => task.completed)) return;

  const confirmed = window.confirm('Remove all completed tasks?');
  if (!confirmed) return;

  tasks = tasks.filter(task => !task.completed);
  saveTasks();
  renderTasks();
}

function setFilter(filterName) {
  currentFilter = filterName;
  renderTasks();
}

function highlightActiveFilter() {
  filterButtons.forEach(button => {
    button.classList.toggle('active', button.dataset.filter === currentFilter);
  });
}

function updateCounters() {
  totalCount.textContent = tasks.length.toString();
  activeCount.textContent = tasks.filter(task => !task.completed).length.toString();
  completedCount.textContent = tasks.filter(task => task.completed).length.toString();
}

function showValidation(message) {
  validationMessage.textContent = message;
}

function hideValidation() {
  validationMessage.textContent = '';
}

function handleTaskListClick(event) {
  const taskItem = event.target.closest('li[data-task-id]');
  if (!taskItem) return;

  const taskId = taskItem.dataset.taskId;
  const action = event.target.dataset.action;

  if (event.target.matches('.toggle-complete')) {
    toggleComplete(taskId);
    return;
  }

  if (action === 'edit') {
    setTaskEditing(taskId, true);
    return;
  }

  if (action === 'save') {
    saveEditedTask(taskId);
    return;
  }

  if (action === 'cancel') {
    setTaskEditing(taskId, false);
    hideValidation();
    return;
  }

  if (action === 'delete') {
    deleteTask(taskId);
    return;
  }
}

function handleTaskListKeydown(event) {
  if (!event.target.classList.contains('edit-input')) return;

  const taskItem = event.target.closest('li[data-task-id]');
  if (!taskItem) return;

  const taskId = taskItem.dataset.taskId;

  if (event.key === 'Enter') {
    saveEditedTask(taskId);
  }

  if (event.key === 'Escape') {
    setTaskEditing(taskId, false);
    hideValidation();
  }
}

function escapeHtml(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

initApp();