import { describe, it, expect } from 'vitest';
import { tokenize, similarity, normalizeForExactMatch } from '../src/engine/dedup';

describe('dedup', () => {
  describe('tokenize', () => {
    it('splits into lowercase words', () => {
      expect(tokenize('AuthService uses Keychain')).toEqual(['authservice', 'uses', 'keychain']);
    });

    it('handles punctuation', () => {
      expect(tokenize('hello, world! foo-bar')).toEqual(['hello', 'world', 'foo', 'bar']);
    });

    it('returns empty for empty string', () => {
      expect(tokenize('')).toEqual([]);
    });
  });

  describe('similarity', () => {
    it('returns 1.0 for identical content', () => {
      expect(similarity('hello world', 'hello world')).toBe(1.0);
    });

    it('returns 0.0 for completely different content', () => {
      expect(similarity('hello world', 'foo bar baz')).toBe(0.0);
    });

    it('returns ~0.5 for 2/4 overlap', () => {
      // tokens: {hello, world, foo} vs {hello, world, bar} → intersection=2, union=4
      const sim = similarity('hello world foo', 'hello world bar');
      expect(sim).toBeCloseTo(0.5, 1);
    });

    it('handles empty strings', () => {
      expect(similarity('', '')).toBe(1.0);
      expect(similarity('hello', '')).toBe(0.0);
      expect(similarity('', 'hello')).toBe(0.0);
    });

    it('is case insensitive', () => {
      expect(similarity('Hello World', 'hello world')).toBe(1.0);
    });

    it('high similarity for near-duplicates', () => {
      const a = 'AuthService uses Keychain for secure token storage';
      const b = 'AuthService uses Keychain for secure token management';
      expect(similarity(a, b)).toBeGreaterThan(0.7);
    });
  });

  describe('normalizeForExactMatch', () => {
    it('casefolds and collapses whitespace runs', () => {
      expect(normalizeForExactMatch('Auth   Service\n uses')).toBe('auth service uses');
    });

    it('unifies unicode dashes so they compare equal', () => {
      expect(normalizeForExactMatch('auth—service')).toBe(normalizeForExactMatch('auth-service'));
      expect(normalizeForExactMatch('auth–service')).toBe('auth-service');
    });

    it('trims surrounding whitespace', () => {
      expect(normalizeForExactMatch('  hello world  ')).toBe('hello world');
    });

    it('makes trivially different renderings of the same fact equal', () => {
      const a = 'AuthService — uses  Keychain';
      const b = 'authservice - uses keychain';
      expect(normalizeForExactMatch(a)).toBe(normalizeForExactMatch(b));
    });
  });
});
