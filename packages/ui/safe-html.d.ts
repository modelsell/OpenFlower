export function sanitizeHtml(value: unknown): string;
export const safeHtmlDirective: {
  beforeMount(element: HTMLElement, binding: { value: unknown }): void;
  updated(element: HTMLElement, binding: { value: unknown; oldValue: unknown }): void;
};
