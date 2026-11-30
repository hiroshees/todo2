import { formatDate, toDateString } from './date.ts';
import { queryElement, replaceListItems } from './dom.ts';
import { createSummary, createTagFilterItem, createTodoItem } from './render.ts';
import { loadTodos, saveTodos, STORAGE_KEY } from './storage.ts';
import { setupTodoForm } from './todo-form.ts';
import {
  collectTags,
  createTodo,
  filterByStatus,
  filterByTagAndQuery,
  removeTodo,
  sortTodos,
  updateTodo,
} from './todos.ts';
import { SORT_KEYS, STATUS_FILTERS } from './types.ts';
import type { Todo } from './types.ts';

const ui = {
  date: queryElement(document, '#current-date', HTMLElement),
  summary: queryElement(document, '#summary', HTMLElement),
  alert: queryElement(document, '#alert', HTMLElement),
  notice: queryElement(document, '#notice', HTMLElement),
  addForm: queryElement(document, '#add-form', HTMLFormElement),
  search: queryElement(document, '#search', HTMLInputElement),
  sort: queryElement(document, '#sort', HTMLSelectElement),
  statusFilter: queryElement(document, '#status-filter', HTMLFieldSetElement),
  tagFilter: queryElement(document, '#tag-filter', HTMLElement),
  tagList: queryElement(document, '#tag-list', HTMLUListElement),
  listHeading: queryElement(document, '#list-heading', HTMLElement),
  todoList: queryElement(document, '#todo-list', HTMLUListElement),
  emptyAll: queryElement(document, '#empty-all', HTMLElement),
  emptyFiltered: queryElement(document, '#empty-filtered', HTMLElement),
  clearFilters: queryElement(document, '#clear-filters', HTMLButtonElement),
  editDialog: queryElement(document, '#edit-dialog', HTMLDialogElement),
  editForm: queryElement(document, '#edit-form', HTMLFormElement),
  cancelEdit: queryElement(document, '#cancel-edit', HTMLButtonElement),
};

let todos: readonly Todo[] = [];
let selectedTag: string | null = null;
let editingId: string | null = null;
let renderedDate = '';
let loadWarning: string | null = null;
let saveError: string | null = null;

// 検索・状態・並び順は入力欄の値をそのまま使い、同じ値を変数で二重に持たない
const readControls = () => {
  const checked = queryElement(ui.statusFilter, 'input:checked', HTMLInputElement);
  return {
    query: ui.search.value,
    status: STATUS_FILTERS.find((value) => value === checked.value) ?? 'all',
    sortKey: SORT_KEYS.find((value) => value === ui.sort.value) ?? 'created',
  };
};

const getVisibleTodos = (): Todo[] => {
  const { query, status, sortKey } = readControls();
  return sortTodos(filterByStatus(filterByTagAndQuery(todos, selectedTag, query), status), sortKey);
};

const renderAlert = (): void => {
  const message = [loadWarning, saveError].filter((text) => text !== null).join('\n');
  ui.alert.textContent = message;
  ui.alert.hidden = message === '';
};

const renderTagFilter = (): void => {
  const tags = collectTags(todos);
  // 選択中のタグがどのタスクからもなくなったら、解除できなくなる前に選択を外す
  if (selectedTag !== null && !tags.includes(selectedTag)) selectedTag = null;

  ui.tagFilter.hidden = tags.length === 0;
  replaceListItems(
    ui.tagList,
    tags.map((tag) => createTagFilterItem(tag, tag === selectedTag)),
    ui.listHeading,
  );
};

const renderStatusCounts = (): void => {
  // 件数には、検索とタグによる絞り込みを反映する
  const candidates = filterByTagAndQuery(todos, selectedTag, ui.search.value);
  for (const status of STATUS_FILTERS) {
    const count = queryElement(ui.statusFilter, `[data-count="${status}"]`, HTMLElement);
    count.textContent = String(filterByStatus(candidates, status).length);
  }
};

const renderTodoList = (today: string): void => {
  const visible = getVisibleTodos();
  // フォーカスの移動先が隠れた要素にならないように、空表示は先に切り替える
  ui.emptyAll.hidden = todos.length > 0;
  ui.emptyFiltered.hidden = todos.length === 0 || visible.length > 0;
  replaceListItems(
    ui.todoList,
    visible.map((todo) => createTodoItem(todo, today)),
    ui.listHeading,
  );
};

const render = (): void => {
  const today = toDateString(new Date());
  renderedDate = today;

  ui.date.textContent = formatDate(today, today);
  ui.summary.textContent = createSummary(todos, today);
  renderAlert();
  // 選択中のタグを見直すため、件数と一覧より先に描画する
  renderTagFilter();
  renderStatusCounts();
  renderTodoList(today);
};

const commit = (nextTodos: readonly Todo[]): void => {
  todos = nextTodos;
  saveError = saveTodos(todos)
    ? null
    : '変更を保存できませんでした。このまま画面を閉じると、保存できていない変更は失われます。';
  render();
};

const reload = (): void => {
  const result = loadTodos();
  todos = result.todos;
  loadWarning = result.warning;
  render();
};

/** 操作の結果を知らせる。絞り込みで見えなくなった場合は、そのことも伝える */
const notifySaved = (id: string, message: string): void => {
  const isVisible = getVisibleTodos().some((todo) => todo.id === id);
  ui.notice.textContent = isVisible ? message : `${message}（今の絞り込み条件では表示されません）`;
};

const addForm = setupTodoForm(ui.addForm, (draft) => {
  const todo = createTodo(draft, Date.now());
  // 同じ時刻に作成したタスクも新しい順に並ぶように、先頭へ追加する
  commit([todo, ...todos]);
  notifySaved(todo.id, `「${todo.title}」を追加しました`);
  addForm.reset();
  addForm.focus();
});

const editForm = setupTodoForm(ui.editForm, (draft) => {
  const id = editingId;
  // 先に閉じて編集ボタンにフォーカスを戻し、再描画後のボタンへ引き継ぐ
  ui.editDialog.close();
  if (id === null) return;

  if (!todos.some((todo) => todo.id === id)) {
    ui.notice.textContent =
      '編集中のタスクは別のタブで削除されていたため、変更を保存できませんでした';
    return;
  }
  commit(updateTodo(todos, id, draft));
  notifySaved(id, `「${draft.title}」を更新しました`);
});

const openEditDialog = (todo: Todo): void => {
  editingId = todo.id;
  editForm.fill(todo);
  ui.editDialog.showModal();
  editForm.focus();
};

const deleteTodo = (todo: Todo): void => {
  if (!window.confirm(`「${todo.title}」を削除しますか？\nこの操作は取り消せません。`)) return;
  commit(removeTodo(todos, todo.id));
  ui.notice.textContent = `「${todo.title}」を削除しました`;
};

const toggleTodo = (todo: Todo): void => {
  const completed = !todo.completed;
  commit(updateTodo(todos, todo.id, { completed }));
  ui.notice.textContent = `「${todo.title}」を${completed ? '完了' : '未完了'}にしました`;
};

const TODO_ACTIONS = new Map([
  ['toggle', toggleTodo],
  ['edit', openEditDialog],
  ['delete', deleteTodo],
]);

// 一覧は描画のたびに作り直すので、イベントは親要素でまとめて受け取る
ui.todoList.addEventListener('click', (event) => {
  if (!(event.target instanceof Element)) return;

  const control = event.target.closest<HTMLElement>('[data-action]');
  const key = control?.closest<HTMLElement>('[data-key]')?.dataset.key;
  const todo = todos.find(({ id }) => id === key);
  if (!control || !todo) return;

  TODO_ACTIONS.get(control.dataset.action ?? '')?.(todo);
});

ui.tagList.addEventListener('click', (event) => {
  if (!(event.target instanceof Element)) return;

  const tag = event.target.closest('button')?.closest<HTMLElement>('[data-key]')?.dataset.key;
  if (tag === undefined) return;

  selectedTag = tag === selectedTag ? null : tag;
  render();
});

ui.search.addEventListener('input', (event) => {
  // 日本語の変換中は未確定の読みで絞り込まず、確定（compositionend）を待つ
  if (event instanceof InputEvent && event.isComposing) return;
  render();
});
ui.search.addEventListener('compositionend', render);
ui.sort.addEventListener('change', render);
ui.statusFilter.addEventListener('change', render);

ui.clearFilters.addEventListener('click', () => {
  ui.search.value = '';
  selectedTag = null;
  queryElement(ui.statusFilter, 'input[value="all"]', HTMLInputElement).checked = true;
  render();
  // 押したボタン自体が消えるので、フォーカスを一覧の見出しへ移す
  ui.listHeading.focus({ preventScroll: true });
});

ui.cancelEdit.addEventListener('click', () => {
  ui.editDialog.close();
});

// 別のタブでの変更を取り込み、古い内容で上書きするのを防ぐ（key が null なら全消去）
window.addEventListener('storage', (event) => {
  if (event.key === STORAGE_KEY || event.key === null) reload();
});

// 「戻る」などで復元されたページは storage イベントを受け取れていないので、読み直す
window.addEventListener('pageshow', (event) => {
  if (event.persisted) reload();
});

// 開いたまま日付が変わったら、期限の表示を更新する
setInterval(() => {
  if (toDateString(new Date()) !== renderedDate) render();
}, 60_000);

reload();
