/**
 * 推荐缓存服务
 * 提供推荐结果的缓存和智能刷新机制
 */

class RecommendationCache {
  constructor() {
    this.cache = new Map();
    this.cacheTimeout = 30 * 60 * 1000; // 30分钟缓存过期
  }

  /**
   * 生成缓存键
   */
  generateCacheKey(userId, userProfile) {
    const profileHash = this.hashUserProfile(userProfile);
    return `rec_${userId}_${profileHash}`;
  }

  /**
   * 用户画像哈希
   */
  hashUserProfile(profile) {
    const keyFields = [
      'user_type',
      'age',
      'monthly_budget',
      'is_student',
      'is_family',
      'need_hospital',
      'need_dental',
      'need_optical',
      'need_physio',
      'need_extras'
    ];
    
    const hashString = keyFields
      .map(field => `${field}:${profile[field] || ''}`)
      .join('|');
    
    return this.simpleHash(hashString);
  }

  /**
   * 简单哈希函数
   */
  simpleHash(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // 转换为32位整数
    }
    return Math.abs(hash).toString(36);
  }

  /**
   * 获取缓存
   */
  get(userId, userProfile) {
    const key = this.generateCacheKey(userId, userProfile);
    const cached = this.cache.get(key);
    
    if (!cached) return null;
    
    // 检查是否过期
    if (Date.now() - cached.timestamp > this.cacheTimeout) {
      this.cache.delete(key);
      return null;
    }
    
    return cached.data;
  }

  /**
   * 设置缓存
   */
  set(userId, userProfile, data) {
    const key = this.generateCacheKey(userId, userProfile);
    this.cache.set(key, {
      data,
      timestamp: Date.now()
    });
    
    // 清理过期缓存
    this.cleanup();
  }

  /**
   * 清理过期缓存
   */
  cleanup() {
    const now = Date.now();
    for (const [key, value] of this.cache.entries()) {
      if (now - value.timestamp > this.cacheTimeout) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * 清除用户缓存
   */
  clearUserCache(userId) {
    for (const [key] of this.cache.entries()) {
      if (key.startsWith(`rec_${userId}_`)) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * 清除所有缓存
   */
  clearAll() {
    this.cache.clear();
  }

  /**
   * 获取缓存统计
   */
  getStats() {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys()),
      memoryUsage: process.memoryUsage()
    };
  }
}

// 创建全局缓存实例
const recommendationCache = new RecommendationCache();

export { recommendationCache, RecommendationCache };
