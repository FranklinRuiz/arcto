import { describe, expect, it } from 'vitest';
import { PALETTE } from '../constants/diagram.constants';
import { searchKinds } from '../utils/kindSearch';

const kindsFor = (query: string) => searchKinds(query).flatMap((group) => group.items.map((item) => item.type));

describe('searchKinds', () => {
  it('lists every kind exactly once when there is no text', () => {
    expect(kindsFor('').sort()).toEqual(PALETTE.map((item) => item.type).sort());
  });

  it('ignores accents and case', () => {
    expect(kindsFor('METRI')).toEqual(kindsFor('métri'));
    expect(kindsFor('metri')).toContain('metrics');
  });

  it('finds a whole group by its name', () => {
    const groups = searchKinds('seguridad');
    expect(groups.map((group) => group.label)).toContain('Seguridad');
    expect(kindsFor('seguridad')).toContain('iam');
  });

  it('returns nothing when no kind matches', () => {
    expect(searchKinds('zzz')).toEqual([]);
  });
});
