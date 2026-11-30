import type { Priority, SortKey, StatusFilter, Todo, TodoDraft } from './types.ts';

type Comparator = (a: Todo, b: Todo) => number;

// crypto.randomUUID は http の LAN アドレスで開くと使えないため、getRandomValues で作る
const createId = (): string =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');

/** 全角・半角と大文字・小文字を区別せずに検索するための変換 */
const normalizeText = (text: string): string => text.normalize('NFKC').toLowerCase();

export const createTodo = (draft: TodoDraft, now: number): Todo => ({
  ...draft,
  id: createId(),
  completed: false,
  createdAt: now,
});

export const updateTodo = (
  todos: readonly Todo[],
  id: string,
  changes: Partial<Omit<Todo, 'id' | 'createdAt'>>,
): Todo[] => todos.map((todo) => (todo.id === id ? { ...todo, ...changes } : todo));

export const removeTodo = (todos: readonly Todo[], id: string): Todo[] =>
  todos.filter((todo) => todo.id !== id);

/** 入力欄の文字列をタグに分ける。空白・カンマ・読点で区切り、先頭の # と重複は取り除く */
export const parseTags = (input: string): string[] => {
  const tags = input
    .normalize('NFKC')
    .split(/[\s,、]+/)
    .map((tag) => tag.replace(/^#+/, ''))
    .filter((tag) => tag !== '');
  return [...new Set(tags)];
};

export const collectTags = (todos: readonly Todo[]): string[] =>
  [...new Set(todos.flatMap((todo) => todo.tags))].sort((a, b) => a.localeCompare(b, 'ja'));

export const filterByTagAndQuery = (
  todos: readonly Todo[],
  tag: string | null,
  query: string,
): Todo[] => {
  const keyword = normalizeText(query).trim();
  return todos.filter(
    (todo) =>
      (tag === null || todo.tags.includes(tag)) && normalizeText(todo.title).includes(keyword),
  );
};

export const filterByStatus = (todos: readonly Todo[], status: StatusFilter): Todo[] =>
  todos.filter((todo) => status === 'all' || todo.completed === (status === 'completed'));

const PRIORITY_ORDER: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

const compareCompleted: Comparator = (a, b) => Number(a.completed) - Number(b.completed);

const compareCreated: Comparator = (a, b) => b.createdAt - a.createdAt;

const comparePriority: Comparator = (a, b) =>
  PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];

const compareDue: Comparator = (a, b) => {
  if (a.dueDate === b.dueDate) return 0;
  // 期限なしは、期限のあるタスクの後ろに置く
  if (a.dueDate === null) return 1;
  if (b.dueDate === null) return -1;
  return a.dueDate < b.dueDate ? -1 : 1;
};

// 先頭から順に比べ、差がついた時点で並びを決める
const COMPARATORS: Record<SortKey, readonly Comparator[]> = {
  created: [compareCreated],
  due: [compareDue, comparePriority, compareCreated],
  priority: [comparePriority, compareDue, compareCreated],
};

export const sortTodos = (todos: readonly Todo[], sortKey: SortKey): Todo[] => {
  // どの並び順でも、完了したタスクは未完了のタスクの後ろに置く
  const comparators = [compareCompleted, ...COMPARATORS[sortKey]];

  return todos.toSorted((a, b) => {
    for (const compare of comparators) {
      const result = compare(a, b);
      if (result !== 0) return result;
    }
    return 0;
  });
};
