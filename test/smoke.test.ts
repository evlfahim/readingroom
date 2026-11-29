import { describe, it, expect } from 'vitest';
import { READINGROOM_VERSION, greet } from '../src/core/index';

describe('smoke', () => {
  it('exposes version', () => {
    expect(READINGROOM_VERSION).toBe('0.1.0');
  });
  it('greets', () => {
    expect(greet('ReadingRoom')).toBe('Hello, ReadingRoom!');
  });
});
