export type DueState = 'overdue' | 'today' | 'upcoming';

const shortFormat = new Intl.DateTimeFormat('ja-JP', {
  month: 'numeric',
  day: 'numeric',
  weekday: 'short',
});

const longFormat = new Intl.DateTimeFormat('ja-JP', {
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  weekday: 'short',
});

/**
 * Date をローカル日付の YYYY-MM-DD にする。
 * toISOString は UTC 基準で、日本では午前9時まで前日の日付になるため使わない。
 */
export const toDateString = (date: Date): string => {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const parseDateString = (value: string): Date | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;

  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  // 2026-02-31 のような存在しない日付は別の日に繰り上がるため、元の値と比べて弾く
  return toDateString(date) === value ? date : null;
};

export const isDateString = (value: string): boolean => parseDateString(value) !== null;

export const getDueState = (dueDate: string, today: string): DueState => {
  // YYYY-MM-DD 形式なら、文字列の大小がそのまま日付の前後になる
  if (dueDate < today) return 'overdue';
  return dueDate === today ? 'today' : 'upcoming';
};

/** 「11/30(月)」の形式にする。今年以外の日付には年も付ける */
export const formatDate = (value: string, today: string): string => {
  const date = parseDateString(value);
  if (!date) return value;

  const isSameYear = value.slice(0, 4) === today.slice(0, 4);
  return (isSameYear ? shortFormat : longFormat).format(date);
};
