import { describe, expect, it } from 'vitest';
import { loginDestination } from '@/lib/login-destination';
describe('Role-based login destination', () => {
  it('opens the Super Admin panel directly', () => expect(loginDestination(true)).toBe('/admin'));
  it('keeps ordinary users in their cabinet', () => expect(loginDestination(false)).toBe('/dashboard'));
});
