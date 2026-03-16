import { describe, it, expect } from 'vitest';
import {
  NODE_TYPES, EDGE_TYPES, GLOBAL_NODE_TYPES,
  isNodeType, isEdgeType,
} from '../src/engine/types';

describe('types', () => {
  it('has 11 node types', () => {
    expect(NODE_TYPES.length).toBe(11);
  });

  it('has 11 edge types', () => {
    expect(EDGE_TYPES.length).toBe(11);
  });

  it('validates node types', () => {
    expect(isNodeType('thought')).toBe(true);
    expect(isNodeType('decision')).toBe(true);
    expect(isNodeType('tech_debt')).toBe(true);
    expect(isNodeType('principle')).toBe(true);
    expect(isNodeType('invalid')).toBe(false);
    expect(isNodeType('')).toBe(false);
  });

  it('validates edge types', () => {
    expect(isEdgeType('depends_on')).toBe(true);
    expect(isEdgeType('violates')).toBe(true);
    expect(isEdgeType('addresses')).toBe(true);
    expect(isEdgeType('invalid')).toBe(false);
  });

  it('global node types are a subset of node types', () => {
    for (const t of GLOBAL_NODE_TYPES) {
      expect(isNodeType(t)).toBe(true);
    }
  });

  it('global node types include insight, principle, pattern', () => {
    expect(GLOBAL_NODE_TYPES).toContain('insight');
    expect(GLOBAL_NODE_TYPES).toContain('principle');
    expect(GLOBAL_NODE_TYPES).toContain('pattern');
    expect(GLOBAL_NODE_TYPES).not.toContain('thought');
    expect(GLOBAL_NODE_TYPES).not.toContain('code_fact');
  });
});
