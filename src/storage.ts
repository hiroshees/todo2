import { isDateString } from './date.ts';
import { PRIORITIES } from './types.ts';
import type { Todo } from './types.ts';

export const STORAGE_KEY = 'todo2.todos.v1';
export const BACKUP_KEY = `${STORAGE_KEY}.backup`;

type LoadResult = Readonly<{
  todos: Todo[];
  /** 読み込みに問題があったときに画面へ出すメッセージ */
  warning: string | null;
}>;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

// Array.isArray をそのまま使うと any[] になるため、unknown[] に絞り込む
const isArray = (value: unknown): value is unknown[] => Array.isArray(value);

const isDueDate = (value: unknown): value is Todo['dueDate'] =>
  value === null || (typeof value === 'string' && isDateString(value));

const isTodo = (value: unknown): value is Todo =>
  isRecord(value) &&
  typeof value.id === 'string' &&
  typeof value.title === 'string' &&
  isDueDate(value.dueDate) &&
  PRIORITIES.some((priority) => priority === value.priority) &&
  isArray(value.tags) &&
  value.tags.every((tag) => typeof tag === 'string') &&
  typeof value.completed === 'boolean' &&
  typeof value.createdAt === 'number';

/** 壊れた項目を除いてタスクを取り出す。除いた項目があれば isValid を false にする */
const parseTodos = (raw: string): { todos: Todo[]; isValid: boolean } => {
  try {
    const data: unknown = JSON.parse(raw);
    if (!isArray(data)) return { todos: [], isValid: false };

    const todos = data.filter(isTodo);
    return { todos, isValid: todos.length === data.length };
  } catch {
    return { todos: [], isValid: false };
  }
};

// localStorage は、容量不足やブラウザの設定によって例外を投げることがある
const writeItem = (key: string, value: string): boolean => {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
};

export const saveTodos = (todos: readonly Todo[]): boolean =>
  writeItem(STORAGE_KEY, JSON.stringify(todos));

export const loadTodos = (): LoadResult => {
  let raw: string | null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    return {
      todos: [],
      warning:
        'ブラウザの保存機能（localStorage）を使えません。追加したタスクは、画面を閉じると消えます。',
    };
  }
  if (raw === null) return { todos: [], warning: null };

  const { todos, isValid } = parseTodos(raw);
  if (isValid) return { todos, warning: null };

  // 次の保存で上書きされて消えないように、元のデータを別のキーへ退避する
  const isBackedUp = writeItem(BACKUP_KEY, raw);
  return {
    todos,
    warning: isBackedUp
      ? `保存データの一部を読み込めませんでした。元のデータは localStorage の「${BACKUP_KEY}」に残しています。`
      : `保存データの一部を読み込めず、退避もできませんでした。タスクを変更すると元のデータが失われるため、先に localStorage の「${STORAGE_KEY}」を控えてください。`,
  };
};
