import { describe, test, expect, beforeAll, afterAll } from '@jest/globals';
import { initDatabase } from '../db/database.js';

describe('数据库功能测试', () => {
  let db;

  beforeAll(async () => {
    db = await initDatabase();
  });

  afterAll(async () => {
    if (db) {
      db.close();
    }
  });

  test('数据库应该成功初始化', () => {
    expect(db).toBeDefined();
  });

  test('应该能够查询保险产品', async () => {
    const products = await db.exec('SELECT * FROM insurance_products LIMIT 1');
    expect(products).toBeDefined();
  });

  test('应该能够查询用户表结构', async () => {
    const result = await db.exec('SELECT name FROM sqlite_master WHERE type=\'table\' AND name=\'users\'');
    expect(result.length).toBeGreaterThan(0);
  });
});
