import { describe, expect, it, vi } from 'vitest';
import { NODE_KINDS } from '../types/diagram.types';
import { buildEdgeFormFromEdge, buildNodeFormFromNode, createAnimatedEdge, createNode, normalizeNodeData, uid } from '../utils/diagramFactory';
import { INITIAL_EDGES, INITIAL_NODES } from '../constants/diagram.constants';

describe('diagramFactory', () => {
  it('creates a software node from a palette item', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1000);
    vi.spyOn(Math, 'random').mockReturnValue(0.123);

    const node = createNode({
      item: { type: NODE_KINDS.SECURITY, label: 'Firewall', subtitle: 'FortiGate', description: '' },
      position: { x: 10, y: 20 },
    });

    expect(node.type).toBe('softwareNode');
    expect(node.data.kind).toBe(NODE_KINDS.SECURITY);
    expect(node.data.label).toBe('Firewall');
    expect(node.position).toEqual({ x: 10, y: 20 });

    vi.restoreAllMocks();
  });

  it('creates an animated edge with default label', () => {
    const edge = createAnimatedEdge({ source: 'a', target: 'b' });

    expect(edge.source).toBe('a');
    expect(edge.target).toBe('b');
    // Edges start static; motion comes from presentation mode / scenes.
    expect(edge.animated).toBe(false);
    expect(edge.label).toBe('');
  });

  it('normalizes invalid node data', () => {
    const normalized = normalizeNodeData({ label: '', kind: 'unknown' as never });

    expect(normalized.kind).toBe(NODE_KINDS.BACKEND);
    expect(normalized.label).toBe('Componente sin nombre');
    expect(normalized.subtitle).toBe('Sin tecnología definida');
  });

  it('keeps an empty subtitle and the infographic card options', () => {
    const normalized = normalizeNodeData({ label: 'User', subtitle: '', kind: NODE_KINDS.USER, tint: 'pink', layout: 'stack' });

    expect(normalized.subtitle).toBe('');
    expect(normalized).toMatchObject({ tint: 'pink', layout: 'stack' });
    expect(normalized).not.toHaveProperty('textSize');
  });

  it('builds forms from node and edge', () => {
    expect(buildNodeFormFromNode(INITIAL_NODES[0]).label).toBe(INITIAL_NODES[0].data.label);
    expect(buildEdgeFormFromEdge(INITIAL_EDGES[0]).label).toBe(INITIAL_EDGES[0].label);
  });

  it('generates unique ids even when created in the same millisecond', () => {
    const ids = new Set(Array.from({ length: 500 }, () => uid()));
    expect(ids.size).toBe(500);
  });
});
