import { describe, expect, it } from 'vitest';
import { WALLET_PAYMENT_TEMPLATE } from '../constants/walletPayment.template';
import { INFOGRAPHIC_THEMES } from '../constants/infographic.constants';
import { isValidDiagramPayload } from '../utils/diagramValidation';

describe('Wallet payment template', () => {
  const ids = WALLET_PAYMENT_TEMPLATE.nodes.map((node) => node.id);

  it('is a valid infographic diagram', () => {
    expect(isValidDiagramPayload(WALLET_PAYMENT_TEMPLATE)).toBe(true);
    expect(WALLET_PAYMENT_TEMPLATE.style).toBe('infographic');
  });

  it('has unique ids and every connection joins existing elements', () => {
    expect(new Set(ids).size).toBe(ids.length);
    expect(WALLET_PAYMENT_TEMPLATE.edges.filter((edge) => !ids.includes(edge.source) || !ids.includes(edge.target))).toEqual([]);
  });

  it('only uses text and connector colors that the dark theme can lighten', () => {
    const colors = [
      ...WALLET_PAYMENT_TEMPLATE.nodes.filter((node) => node.type === 'textNode').map((node) => (node.data as { color: string }).color),
      ...WALLET_PAYMENT_TEMPLATE.edges.map((edge) => String(edge.style?.stroke)),
    ];
    expect(colors.filter((color) => !INFOGRAPHIC_THEMES.dark.colors[color.toLowerCase()])).toEqual([]);
  });
});
