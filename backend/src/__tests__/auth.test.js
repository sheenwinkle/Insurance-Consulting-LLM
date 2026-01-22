import { describe, test, expect } from '@jest/globals';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

describe('认证功能测试', () => {
  test('bcrypt 应该正确加密密码', async () => {
    const password = 'test123';
    const hashedPassword = await bcrypt.hash(password, 10);

    expect(hashedPassword).toBeDefined();
    expect(hashedPassword).not.toBe(password);
    expect(await bcrypt.compare(password, hashedPassword)).toBe(true);
    expect(await bcrypt.compare('wrongpassword', hashedPassword)).toBe(false);
  });

  test('JWT 应该正确生成和验证', () => {
    const payload = { userId: 1, username: 'testuser' };
    const secret = 'test-secret';

    const token = jwt.sign(payload, secret, { expiresIn: '1h' });

    expect(token).toBeDefined();

    const decoded = jwt.verify(token, secret);
    expect(decoded.userId).toBe(payload.userId);
    expect(decoded.username).toBe(payload.username);
  });

  test('JWT 验证失败应该抛出错误', () => {
    const token = 'invalid.token.here';

    expect(() => {
      jwt.verify(token, 'test-secret');
    }).toThrow();
  });
});
