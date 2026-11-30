import { cloneTemplate, queryElement } from './dom.ts';
import { parseTags } from './todos.ts';
import { PRIORITIES } from './types.ts';
import type { TodoDraft } from './types.ts';

type TodoForm = Readonly<{
  fill: (draft: TodoDraft) => void;
  reset: () => void;
  focus: () => void;
}>;

/** 追加と編集で共通の入力欄をフォームに組み込み、送信時に入力内容を渡す */
export const setupTodoForm = (
  form: HTMLFormElement,
  onSubmit: (draft: TodoDraft) => void,
): TodoForm => {
  queryElement(form, '[data-slot="fields"]', HTMLElement).replaceWith(
    cloneTemplate('todo-fields-template'),
  );

  const title = queryElement(form, '[name="title"]', HTMLInputElement);
  const dueDate = queryElement(form, '[name="dueDate"]', HTMLInputElement);
  const priority = queryElement(form, '[name="priority"]', HTMLSelectElement);
  const tags = queryElement(form, '[name="tags"]', HTMLInputElement);

  // 必須・空白のみ・日付の範囲は、HTML の属性（required / pattern / min / max）でチェックする。
  // 日本語変換を確定する Enter で送信されないように、keydown ではなく submit を使う。
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    onSubmit({
      title: title.value.trim(),
      dueDate: dueDate.value === '' ? null : dueDate.value,
      priority: PRIORITIES.find((value) => value === priority.value) ?? 'medium',
      tags: parseTags(tags.value),
    });
  });

  return {
    fill: (draft) => {
      title.value = draft.title;
      dueDate.value = draft.dueDate ?? '';
      priority.value = draft.priority;
      tags.value = draft.tags.join(' ');
    },
    reset: () => {
      form.reset();
    },
    focus: () => {
      title.focus();
    },
  };
};
