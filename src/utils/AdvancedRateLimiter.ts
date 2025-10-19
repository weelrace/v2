/**
 * ⚡ ADVANCED RATE LIMITER
 * 
 * Limitador de taxa avançado.
 */

import { injectable } from 'inversify';

@injectable()
export class AdvancedRateLimiter {
  private limits: Map<string, { count: number; resetTime: number }> = new Map();

  constructor() {}

  /**
   * ⚡ Verifica limite de taxa
   */
  isAllowed(key: string, limit: number, windowMs: number): boolean {
    const now = Date.now();
    const limitData = this.limits.get(key);

    if (!limitData || now > limitData.resetTime) {
      this.limits.set(key, { count: 1, resetTime: now + windowMs });
      return true;
    }

    if (limitData.count >= limit) {
      return false;
    }

    limitData.count++;
    return true;
  }

  /**
   * 🧹 Limpa limites expirados
   */
  cleanup(): void {
    const now = Date.now();
    for (const [key, data] of this.limits.entries()) {
      if (now > data.resetTime) {
        this.limits.delete(key);
      }
    }
  }
}