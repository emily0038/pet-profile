// Section ordering shared by the editor and the public templates, so both
// always agree on what order sections appear in.
//
// A profile's order is a list of keys: built-in sections use their id
// ('about', 'services', ...) and custom sections use 'custom:<id>'.

export const CUSTOM_PREFIX = 'custom:';

// Built-in sections that can be reordered, in their default order.
export const DEFAULT_SECTION_KEYS = ['about', 'services', 'reviews', 'contact', 'faqs', 'policies'];

// Custom sections sit right after this section until the user reorders.
const DEFAULT_CUSTOM_AFTER = 'services';

export function customKey(id: string): string {
  return `${CUSTOM_PREFIX}${id}`;
}

export function isCustomKey(key: string): boolean {
  return key.startsWith(CUSTOM_PREFIX);
}

export function customIdFromKey(key: string): string {
  return key.slice(CUSTOM_PREFIX.length);
}

/**
 * Resolve the order to render sections in.
 * - saved: the profile's stored order (null = never reordered)
 * - defaultKeys: the template's built-in section keys in default order
 * - customIds: ids of the custom sections that should be shown
 *
 * Stale keys (deleted/disabled sections) are dropped, and sections missing
 * from the saved order (e.g. just added) are appended at the end.
 */
export function resolveSectionOrder(
  saved: string[] | null | undefined,
  defaultKeys: string[],
  customIds: string[],
): string[] {
  const customKeys = customIds.map(customKey);

  if (!saved || saved.length === 0) {
    const order: string[] = [];
    for (const key of defaultKeys) {
      order.push(key);
      if (key === DEFAULT_CUSTOM_AFTER) order.push(...customKeys);
    }
    if (!defaultKeys.includes(DEFAULT_CUSTOM_AFTER)) order.push(...customKeys);
    return order;
  }

  const valid = new Set([...defaultKeys, ...customKeys]);
  const seen = new Set<string>();
  const order: string[] = [];
  for (const key of saved) {
    if (valid.has(key) && !seen.has(key)) {
      seen.add(key);
      order.push(key);
    }
  }
  for (const key of [...defaultKeys, ...customKeys]) {
    if (!seen.has(key)) order.push(key);
  }
  return order;
}
