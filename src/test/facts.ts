import { screen } from '@testing-library/dom';

/**
 * The value shown for one labelled fact, read as a label/value pair so a value
 * under the wrong label cannot pass. Null when the fact is not rendered at all;
 * a label with no value beside it is a broken layout, so that throws.
 */
export function fact(label: string): HTMLElement | null {
  const term = screen.queryByText(label, { selector: 'dt' });
  if (term === null) return null;

  const value = term.nextElementSibling;
  if (!(value instanceof HTMLElement)) {
    throw new Error(`The fact "${label}" has no value beside it`);
  }
  return value;
}
