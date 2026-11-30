import { formatDate, getDueState } from './date.ts';
import type { DueState } from './date.ts';
import { cloneTemplate, queryElement } from './dom.ts';
import type { Priority, Todo } from './types.ts';

const PRIORITY_LABELS: Record<Priority, string> = { high: '高', medium: '中', low: '低' };

const DUE_LABELS: Record<DueState, string> = {
  overdue: '期限切れ',
  today: '今日まで',
  upcoming: '期限',
};

// ユーザーの入力は必ず textContent で表示し、HTML として解釈させない（XSS 対策）

export const createTodoItem = (todo: Todo, today: string): HTMLLIElement => {
  const item = queryElement(cloneTemplate('todo-item-template'), 'li', HTMLLIElement);
  item.dataset.key = todo.id;
  item.toggleAttribute('data-completed', todo.completed);

  const checkbox = queryElement(item, '[data-action="toggle"]', HTMLInputElement);
  checkbox.checked = todo.completed;
  checkbox.setAttribute('aria-label', `「${todo.title}」を完了にする`);

  queryElement(item, '[data-ref="title"]', HTMLElement).textContent = todo.title;

  const priority = queryElement(item, '[data-ref="priority"]', HTMLElement);
  priority.dataset.priority = todo.priority;
  priority.textContent = `優先度 ${PRIORITY_LABELS[todo.priority]}`;

  const due = queryElement(item, '[data-ref="due"]', HTMLElement);
  if (todo.dueDate === null) {
    due.remove();
  } else {
    // 完了したタスクは、期限を過ぎていても強調しない
    const state = todo.completed ? 'upcoming' : getDueState(todo.dueDate, today);
    item.dataset.due = state;
    due.textContent = `${DUE_LABELS[state]} ${formatDate(todo.dueDate, today)}`;
  }

  const meta = queryElement(item, '[data-ref="meta"]', HTMLElement);
  for (const tag of todo.tags) {
    const badge = queryElement(cloneTemplate('tag-badge-template'), 'span', HTMLSpanElement);
    badge.textContent = `#${tag}`;
    meta.append(badge);
  }

  queryElement(item, '[data-action="edit"]', HTMLButtonElement).setAttribute(
    'aria-label',
    `「${todo.title}」を編集`,
  );
  queryElement(item, '[data-action="delete"]', HTMLButtonElement).setAttribute(
    'aria-label',
    `「${todo.title}」を削除`,
  );

  return item;
};

export const createTagFilterItem = (tag: string, isSelected: boolean): HTMLLIElement => {
  const item = queryElement(cloneTemplate('tag-filter-template'), 'li', HTMLLIElement);
  item.dataset.key = tag;

  const button = queryElement(item, 'button', HTMLButtonElement);
  button.textContent = `#${tag}`;
  button.setAttribute('aria-pressed', String(isSelected));

  return item;
};

export const createSummary = (todos: readonly Todo[], today: string): string => {
  const active = todos.filter((todo) => !todo.completed);
  const countByDue = (state: DueState): number =>
    active.filter((todo) => todo.dueDate !== null && getDueState(todo.dueDate, today) === state)
      .length;

  const details = (['overdue', 'today'] as const)
    .map((state) => ({ label: DUE_LABELS[state], count: countByDue(state) }))
    .filter(({ count }) => count > 0)
    .map(({ label, count }) => `${label} ${count}件`);

  const summary = `未完了 ${active.length}件`;
  return details.length === 0 ? summary : `${summary}（${details.join('・')}）`;
};
