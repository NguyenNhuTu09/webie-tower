import { describe, expect, it } from 'vitest';
import { isActiveNav } from '@/components/public/public-nav';

describe('isActiveNav', () => {
  it('matches the page and its sub pages', () => {
    expect(isActiveNav('/pricing', '/pricing')).toBe(true);
    expect(isActiveNav('/buildings/2/floors/8', '/buildings')).toBe(true);
    expect(isActiveNav('/rooms/5', '/buildings')).toBe(true);
    expect(isActiveNav('/faq', '/pricing')).toBe(false);
    expect(isActiveNav('/', '/buildings')).toBe(false);
  });
});
