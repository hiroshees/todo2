export const PRIORITIES = ['high', 'medium', 'low'] as const;
export type Priority = (typeof PRIORITIES)[number];

export const STATUS_FILTERS = ['all', 'active', 'completed'] as const;
export type StatusFilter = (typeof STATUS_FILTERS)[number];

export const SORT_KEYS = ['created', 'due', 'priority'] as const;
export type SortKey = (typeof SORT_KEYS)[number];

/** フォームで入力する項目 */
export type TodoDraft = Readonly<{
  title: string;
  /** ローカル日付の YYYY-MM-DD。期限なしは null */
  dueDate: string | null;
  priority: Priority;
  tags: readonly string[];
}>;

export type Todo = TodoDraft &
  Readonly<{
    id: string;
    completed: boolean;
    /** 作成日時（UNIX ミリ秒） */
    createdAt: number;
  }>;
