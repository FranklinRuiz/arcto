import { describe, expect, it } from 'vitest';
import { POD_LIFECYCLE_TEMPLATE } from '../constants/podLifecycle.template';
import { isValidDiagramPayload } from '../utils/diagramValidation';

describe('Kubernetes Pod template', () => {
  const ids = POD_LIFECYCLE_TEMPLATE.nodes.map((node) => node.id);

  it('is a valid infographic diagram', () => {
    expect(isValidDiagramPayload(POD_LIFECYCLE_TEMPLATE)).toBe(true);
    expect(POD_LIFECYCLE_TEMPLATE.style).toBe('infographic');
  });

  it('has unique ids and every connection joins existing elements', () => {
    expect(new Set(ids).size).toBe(ids.length);
    expect(POD_LIFECYCLE_TEMPLATE.edges.filter((edge) => !ids.includes(edge.source) || !ids.includes(edge.target))).toEqual([]);
  });
});
