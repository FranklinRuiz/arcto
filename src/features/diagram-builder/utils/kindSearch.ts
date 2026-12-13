import { PALETTE, PALETTE_GROUPS } from '../constants/diagram.constants';
import type { PaletteItem } from '../types/diagram.types';

/** Lower case and without accents. Keeps the length, so positions match the original text. */
export const foldText = (text: string) =>
  Array.from(text.normalize('NFC'), (char) => char.normalize('NFD')[0]).join('').toLowerCase();

const grouped = new Set(PALETTE_GROUPS.flatMap((group) => group.items.map((item) => item.type)));

/** Every kind, in the library's groups. Kinds without a group (the generic one) go first. */
const KIND_GROUPS = [
  { label: 'General', items: PALETTE.filter((item) => !grouped.has(item.type)) },
  ...PALETTE_GROUPS,
].filter((group) => group.items.length > 0);

/** Kinds whose name or group contains the text. */
export function searchKinds(query: string): { label: string; items: PaletteItem[] }[] {
  const q = foldText(query.trim());
  return KIND_GROUPS
    .map((group) => (
      foldText(group.label).includes(q)
        ? group
        : { ...group, items: group.items.filter((item) => foldText(item.label).includes(q)) }
    ))
    .filter((group) => group.items.length > 0);
}
