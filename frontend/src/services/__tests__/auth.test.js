import { describe, test, expect, beforeEach } from 'vitest';
import { getToken, setToken, removeToken, isAuthenticated } from '../auth';

describe('Auth Service', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test('setToken should save token to localStorage', () => {
    const token = 'test-token-123';
    setToken(token);

    expect(localStorage.getItem('token')).toBe(token);
  });

  test('getToken should get token from localStorage', () => {
    const token = 'test-token-123';
    localStorage.setItem('token', token);

    expect(getToken()).toBe(token);
  });

  test('removeToken should remove token from localStorage', () => {
    localStorage.setItem('token', 'test-token-123');
    removeToken();

    expect(localStorage.getItem('token')).toBeNull();
  });

  test('isAuthenticated should return true when token exists', () => {
    localStorage.setItem('token', 'test-token-123');

    expect(isAuthenticated()).toBe(true);
  });

  test('isAuthenticated should return false when token does not exist', () => {
    expect(isAuthenticated()).toBe(false);
  });
});
