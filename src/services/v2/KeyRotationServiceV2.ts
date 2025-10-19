/**
 * 🔑 KEY ROTATION SERVICE V2 - SERVIÇO DE ROTAÇÃO DE CHAVES
 * 
 * Serviço inteligente para rotação de chaves de API com base em performance.
 * Versão V2 com melhor estratégia de seleção e fallback automático.
 * 
 * @author Wellington
 * @version 2.0.0
 */

import { injectable } from 'inversify';
import { TYPES } from '@/config/container-v2';

/**
 * 🔑 CONFIGURAÇÃO DE CHAVE
 */
interface KeyConfig {
  key: string;
  name: string;
  latency: number;
  priority: number;
  isActive: boolean;
  lastUsed?: Date;
  successCount: number;
  errorCount: number;
  successRate: number;
}

/**
 * 📊 ESTATÍSTICAS DE CHAVE
 */
interface KeyStats {
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  averageLatency: number;
  lastError?: Date;
  consecutiveErrors: number;
}

/**
 * 🎯 RESULTADO DE SELEÇÃO DE CHAVE
 */
interface KeySelectionResult {
  key: string;
  name: string;
  latency: number;
  priority: number;
  reason: 'performance' | 'round_robin' | 'random' | 'fallback';
  isFallback: boolean;
}

/**
 * 🔄 ESTRATÉGIA DE ROTAÇÃO
 */
type RotationStrategy = 'performance' | 'round_robin' | 'random';

@injectable()
export class KeyRotationServiceV2 {
  private keys: KeyConfig[] = [];
  private stats: Map<string, KeyStats> = new Map();
  private currentIndex: number = 0;
  private strategy: RotationStrategy = 'performance';
  private fallbackEnabled: boolean = true;
  private timeoutMs: number = 5000;
  private retryAttempts: number = 3;

  constructor() {
    this.loadKeysFromConfig();
  }

  /**
   * 🔧 Carrega chaves da configuração
   */
  private loadKeysFromConfig(): void {
    try {
      const config = require('@/config/api-keys-optimized.json');
      
      // Carregar chaves rápidas
      config.gemini.keys.fast.forEach((keyConfig: any) => {
        this.keys.push({
          key: keyConfig.key,
          name: keyConfig.name,
          latency: keyConfig.latency,
          priority: keyConfig.priority,
          isActive: true,
          successCount: 0,
          errorCount: 0,
          successRate: 100
        });
      });

      // Carregar chaves médias
      config.gemini.keys.medium.forEach((keyConfig: any) => {
        this.keys.push({
          key: keyConfig.key,
          name: keyConfig.name,
          latency: keyConfig.latency,
          priority: keyConfig.priority,
          isActive: true,
          successCount: 0,
          errorCount: 0,
          successRate: 100
        });
      });

      // Configurar estratégia
      this.strategy = config.gemini.rotation.strategy;
      this.fallbackEnabled = config.gemini.rotation.fallback_enabled;
      this.timeoutMs = config.gemini.rotation.timeout_ms;
      this.retryAttempts = config.gemini.rotation.retry_attempts;

      console.log(`🔑 [KeyRotationServiceV2] ${this.keys.length} chaves carregadas`);
    } catch (error) {
      console.error('❌ [KeyRotationServiceV2] Erro ao carregar configuração:', error);
    }
  }

  /**
   * 🎯 Seleciona a melhor chave baseada na estratégia
   */
  public selectKey(): KeySelectionResult {
    const activeKeys = this.keys.filter(key => key.isActive);
    
    if (activeKeys.length === 0) {
      throw new Error('Nenhuma chave ativa disponível');
    }

    let selectedKey: KeyConfig;
    let reason: string;

    switch (this.strategy) {
      case 'performance':
        selectedKey = this.selectByPerformance(activeKeys);
        reason = 'performance';
        break;
      case 'round_robin':
        selectedKey = this.selectByRoundRobin(activeKeys);
        reason = 'round_robin';
        break;
      case 'random':
        selectedKey = this.selectByRandom(activeKeys);
        reason = 'random';
        break;
      default:
        selectedKey = this.selectByPerformance(activeKeys);
        reason = 'performance';
    }

    return {
      key: selectedKey.key,
      name: selectedKey.name,
      latency: selectedKey.latency,
      priority: selectedKey.priority,
      reason: reason as any,
      isFallback: false
    };
  }

  /**
   * 🏆 Seleciona por performance (menor latência)
   */
  private selectByPerformance(keys: KeyConfig[]): KeyConfig {
    return keys.reduce((best, current) => {
      const bestStats = this.stats.get(best.key) || { averageLatency: best.latency };
      const currentStats = this.stats.get(current.key) || { averageLatency: current.latency };
      
      const bestLatency = bestStats.averageLatency || best.latency;
      const currentLatency = currentStats.averageLatency || current.latency;
      
      return currentLatency < bestLatency ? current : best;
    });
  }

  /**
   * 🔄 Seleciona por round robin
   */
  private selectByRoundRobin(keys: KeyConfig[]): KeyConfig {
    const key = keys[this.currentIndex % keys.length];
    this.currentIndex = (this.currentIndex + 1) % keys.length;
    return key;
  }

  /**
   * 🎲 Seleciona aleatoriamente
   */
  private selectByRandom(keys: KeyConfig[]): KeyConfig {
    const randomIndex = Math.floor(Math.random() * keys.length);
    return keys[randomIndex];
  }

  /**
   * 📊 Registra sucesso de uma chave
   */
  public recordSuccess(key: string, latency: number): void {
    const keyConfig = this.keys.find(k => k.key === key);
    if (keyConfig) {
      keyConfig.successCount++;
      keyConfig.lastUsed = new Date();
      keyConfig.successRate = (keyConfig.successCount / (keyConfig.successCount + keyConfig.errorCount)) * 100;
    }

    const stats = this.stats.get(key) || {
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      averageLatency: 0,
      consecutiveErrors: 0
    };

    stats.totalRequests++;
    stats.successfulRequests++;
    stats.consecutiveErrors = 0;
    stats.averageLatency = (stats.averageLatency * (stats.successfulRequests - 1) + latency) / stats.successfulRequests;

    this.stats.set(key, stats);
  }

  /**
   * ❌ Registra erro de uma chave
   */
  public recordError(key: string, error: string): void {
    const keyConfig = this.keys.find(k => k.key === key);
    if (keyConfig) {
      keyConfig.errorCount++;
      keyConfig.successRate = (keyConfig.successCount / (keyConfig.successCount + keyConfig.errorCount)) * 100;
    }

    const stats = this.stats.get(key) || {
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      averageLatency: 0,
      consecutiveErrors: 0
    };

    stats.totalRequests++;
    stats.failedRequests++;
    stats.consecutiveErrors++;
    stats.lastError = new Date();

    this.stats.set(key, stats);

    // Desativar chave se muitos erros consecutivos
    if (stats.consecutiveErrors >= 5) {
      this.deactivateKey(key);
    }
  }

  /**
   * 🚫 Desativa uma chave
   */
  private deactivateKey(key: string): void {
    const keyConfig = this.keys.find(k => k.key === key);
    if (keyConfig) {
      keyConfig.isActive = false;
      console.log(`🚫 [KeyRotationServiceV2] Chave ${keyConfig.name} desativada por muitos erros`);
    }
  }

  /**
   * ✅ Reativa uma chave
   */
  public reactivateKey(key: string): void {
    const keyConfig = this.keys.find(k => k.key === key);
    if (keyConfig) {
      keyConfig.isActive = true;
      keyConfig.errorCount = 0;
      console.log(`✅ [KeyRotationServiceV2] Chave ${keyConfig.name} reativada`);
    }
  }

  /**
   * 📈 Obtém estatísticas de uma chave
   */
  public getKeyStats(key: string): KeyStats | null {
    return this.stats.get(key) || null;
  }

  /**
   * 📊 Obtém estatísticas gerais
   */
  public getGeneralStats(): {
    totalKeys: number;
    activeKeys: number;
    inactiveKeys: number;
    averageLatency: number;
    totalRequests: number;
    successRate: number;
  } {
    const activeKeys = this.keys.filter(k => k.isActive);
    const totalRequests = Array.from(this.stats.values()).reduce((sum, stats) => sum + stats.totalRequests, 0);
    const successfulRequests = Array.from(this.stats.values()).reduce((sum, stats) => sum + stats.successfulRequests, 0);
    const averageLatency = activeKeys.reduce((sum, key) => sum + key.latency, 0) / activeKeys.length;

    return {
      totalKeys: this.keys.length,
      activeKeys: activeKeys.length,
      inactiveKeys: this.keys.length - activeKeys.length,
      averageLatency: averageLatency || 0,
      totalRequests,
      successRate: totalRequests > 0 ? (successfulRequests / totalRequests) * 100 : 100
    };
  }

  /**
   * 🔄 Obtém próxima chave com fallback
   */
  public async getNextKeyWithFallback(): Promise<KeySelectionResult> {
    try {
      return this.selectKey();
    } catch (error) {
      if (this.fallbackEnabled) {
        // Tentar reativar chaves inativas
        this.keys.forEach(key => {
          if (!key.isActive && key.errorCount < 3) {
            this.reactivateKey(key.key);
          }
        });

        // Tentar novamente
        try {
          return this.selectKey();
        } catch (fallbackError) {
          throw new Error('Todas as chaves estão indisponíveis');
        }
      } else {
        throw error;
      }
    }
  }

  /**
   * 🔧 Atualiza configuração
   */
  public updateConfig(config: {
    strategy?: RotationStrategy;
    fallbackEnabled?: boolean;
    timeoutMs?: number;
    retryAttempts?: number;
  }): void {
    if (config.strategy) this.strategy = config.strategy;
    if (config.fallbackEnabled !== undefined) this.fallbackEnabled = config.fallbackEnabled;
    if (config.timeoutMs) this.timeoutMs = config.timeoutMs;
    if (config.retryAttempts) this.retryAttempts = config.retryAttempts;
  }

  /**
   * 🧹 Limpa estatísticas antigas
   */
  public cleanupOldStats(): void {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    
    this.stats.forEach((stats, key) => {
      if (stats.lastError && stats.lastError < oneHourAgo) {
        stats.consecutiveErrors = 0;
        this.stats.set(key, stats);
      }
    });
  }
}
