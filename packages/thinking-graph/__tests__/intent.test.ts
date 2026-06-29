import { describe, it, expect } from 'vitest';
import { classifyIntent } from '../src/engine/intent';

describe('classifyIntent', () => {
  it('flags relationship / causation / traversal queries as multiHop', () => {
    expect(classifyIntent('how does auth relate to storage').multiHop).toBe(true);
    expect(classifyIntent('what depends on the payment service').multiHop).toBe(true);
    expect(classifyIntent('why did the migration cause data loss').multiHop).toBe(true);
    expect(classifyIntent('trace the impact of this change').multiHop).toBe(true);
  });

  it('does not flag plain single-entity lookups as multiHop', () => {
    expect(classifyIntent('keychain token storage').multiHop).toBe(false);
    expect(classifyIntent('GRDB migration plan').multiHop).toBe(false);
    expect(classifyIntent('').multiHop).toBe(false);
  });

  it('flags history / sequence queries as narrative', () => {
    expect(classifyIntent('the history of this decision').narrative).toBe(true);
    expect(classifyIntent('how did the architecture evolve over time').narrative).toBe(true);
    expect(classifyIntent('current auth setup').narrative).toBe(false);
  });

  it('flags first-person framing as personal', () => {
    expect(classifyIntent('what did we decide about pricing').personal).toBe(true);
    expect(classifyIntent('my notes on the launch').personal).toBe(true);
    expect(classifyIntent('the pricing decision').personal).toBe(false);
  });

  it('does not match personal cues inside other words', () => {
    // "ipad" / "item" contain "i"/"me" substrings but not as whole tokens
    expect(classifyIntent('ipad item list').personal).toBe(false);
  });
});
