/** 要素を取得する。HTML の変更で見つからなくなったらすぐ気づけるように、例外を投げる */
export const queryElement = <T extends Element>(
  root: ParentNode,
  selector: string,
  type: new () => T,
): T => {
  const element = root.querySelector(selector);
  if (!(element instanceof type)) {
    throw new Error(`要素が見つかりません: ${selector}`);
  }
  return element;
};

export const cloneTemplate = (id: string): DocumentFragment =>
  document.importNode(queryElement(document, `#${id}`, HTMLTemplateElement).content, true);

/** リスト内でフォーカス中の操作要素（data-action）と、それを含む項目（data-key）を調べる */
const findFocusedControl = (list: HTMLElement) => {
  const control = document.activeElement;
  if (!(control instanceof HTMLElement) || !list.contains(control)) return null;

  const item = control.closest<HTMLElement>('[data-key]');
  if (!item) return null;

  return {
    key: item.dataset.key,
    action: control.dataset.action,
    index: [...list.children].indexOf(item),
  };
};

/**
 * リストの項目を差し替える。
 * 差し替えるとフォーカスが外れるので、操作していた項目の同じボタンへ戻す。
 * その項目がなくなった場合は同じ位置の項目へ、リストが空になった場合は fallback へ移す。
 */
export const replaceListItems = (
  list: HTMLElement,
  items: readonly HTMLElement[],
  fallback: HTMLElement,
): void => {
  const focused = findFocusedControl(list);
  list.replaceChildren(...items);
  if (!focused) return;

  const item =
    items.find((candidate) => candidate.dataset.key === focused.key) ??
    items[Math.min(focused.index, items.length - 1)];
  const control = item?.querySelector<HTMLElement>(`[data-action="${focused.action}"]`);

  // 並び順が変わって離れた位置へ移った項目まで、画面がスクロールするのを防ぐ
  (control ?? fallback).focus({ preventScroll: true });
};
