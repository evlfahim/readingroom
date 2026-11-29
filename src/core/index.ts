export const READINGROOM_VERSION = '0.1.0';

export function greet(name: string): string {
  return `Hello, ${name}!`;
}

export * from './model';
export * from './storage';
export * from './search';
export * from './highlights';
export * from './notes';
export * from './export';
export * from './obsidian';
