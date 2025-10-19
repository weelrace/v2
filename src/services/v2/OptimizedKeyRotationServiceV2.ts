import { injectable } from 'inversify';

/**
 * 🔑 Configuração de uma chave API
 */
export interface KeyConfig {
  key: string;
  name: string;
  latency: number;
  priority: number;
  isActive: boolean;
  successCount: number;
  errorCount: number;
  successRate: number;
  lastUsed?: Date;
  cooldownUntil?: Date;
}

/**
 * 📊 Estatísticas de uma chave
 */
export interface KeyStats {
  averageLatency: number;
  successRate: number;
  totalRequests: number;
  errorRate: number;
  lastError?: Date;
}

/**
 * 🎯 Resultado da seleção de chave
 */
export interface KeySelectionResult {
  key: string;
  name: string;
  latency: number;
  priority: number;
  reason: 'performance' | 'round_robin' | 'random' | 'fallback';
  isFallback: boolean;
}

/**
 * 🚀 Serviço de Rotação de Chaves Otimizado para Gemini 2.5 Flash-Lite
 * 
 * Funcionalidades:
 * - Rotação inteligente baseada em performance
 * - Sistema de cooldown para evitar sobrecarga
 * - Rate limiting automático
 * - Fallback automático
 * - Monitoramento de saúde das chaves
 */
@injectable()
export class OptimizedKeyRotationServiceV2 {
  private keys: KeyConfig[] = [];
  private stats: Map<string, KeyStats> = new Map();
  private strategy: 'performance' | 'round_robin' | 'random' = 'performance';
  private fallbackEnabled: boolean = true;
  private timeoutMs: number = 8000;
  private retryAttempts: number = 3;
  private currentIndex: number = 0;
  
  // Rate limiting
  private rateLimiter = {
    requests: 0,
    lastReset: Date.now(),
    maxRequests: 25, // 25 RPM para segurança
    maxRequestsPerDay: 200, // 200 RPD
    dailyRequests: 0,
    lastDailyReset: Date.now()
  };

  constructor() {
    this.loadKeysFromConfig();
  }

  /**
   * 🔧 Carrega chaves da configuração otimizada
   */
  private loadKeysFromConfig(): void {
    try {
      // Carregar chaves do ambiente
      const keys: KeyConfig[] = [];
      let i = 1;
      
      while (process.env[`GEMINI_API_KEY_${i}`]) {
        const key = process.env[`GEMINI_API_KEY_${i}`] as string;
        const name = `Chave ${i}`;
        
        // Estimar latência baseada na posição (chaves mais rápidas primeiro)
        const estimatedLatency = 400 + (i - 1) * 50; // 400ms, 450ms, 500ms, etc.
        
        keys.push({
          key,
          name,
          latency: estimatedLatency,
          priority: i,
          isActive: true,
          successCount: 0,
          errorCount: 0,
          successRate: 100
        });
        i++;
      }

      this.keys = keys;
      
      // Configurar estratégia
      this.strategy = (process.env.GEMINI_ROTATION_STRATEGY as any) || 'performance';
      this.fallbackEnabled = process.env.GEMINI_FALLBACK_ENABLED === 'true';
      this.timeoutMs = parseInt(process.env.GEMINI_TIMEOUT_MS || '8000');
      this.retryAttempts = parseInt(process.env.GEMINI_RETRY_ATTEMPTS || '3');

      console.log(`🔑 [OptimizedKeyRotationServiceV2] ${this.keys.length} chaves carregadas`);
      console.log(`🔑 [OptimizedKeyRotationServiceV2] Estratégia: ${this.strategy}`);
      console.log(`🔑 [OptimizedKeyRotationServiceV2] Fallback: ${this.fallbackEnabled}`);
    } catch (error) {
      console.error('❌ [OptimizedKeyRotationServiceV2] Erro ao carregar configuração:', error);
    }
  }

  /**
   * 🎯 Seleciona a melhor chave baseada na estratégia otimizada
   */
  public selectKey(): KeySelectionResult {
    // Reativar chaves que saíram do cooldown
    this.reactivateExpiredKeys();
    
    const activeKeys = this.keys.filter(key => key.isActive && !this.isKeyInCooldown(key));
    
    if (activeKeys.length === 0) {
      if (this.fallbackEnabled) {
        // Tentar chaves em cooldown como fallback
        const cooldownKeys = this.keys.filter(key => key.isActive && this.isKeyInCooldown(key));
        if (cooldownKeys.length > 0) {
          const fallbackKey = cooldownKeys[0];
          return {
            key: fallbackKey.key,
            name: fallbackKey.name,
            latency: fallbackKey.latency,
            priority: fallbackKey.priority,
            reason: 'fallback',
            isFallback: true
          };
        }
      }
      throw new Error('Nenhuma chave ativa disponível');
    }

    // Verificar rate limiting
    if (!this.canMakeRequest()) {
      throw new Error('Rate limit excedido. Aguarde antes de fazer nova requisição.');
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

    // Atualizar estatísticas
    this.updateKeyUsage(selectedKey);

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
   * 🏆 Seleciona por performance balanceada (garante uso de todas as chaves)
   */
  private selectByPerformance(keys: KeyConfig[]): KeyConfig {
    // Ordenar chaves por score de performance
    const sortedKeys = keys.map(key => {
      const stats = this.stats.get(key.key) || { averageLatency: key.latency, successRate: key.successRate };
      const score = (stats.successRate / 100) * (1000 / (stats.averageLatency || key.latency));
      return { key, score };
    }).sort((a, b) => b.score - a.score);

    // Usar estratégia balanceada: 70% das vezes pegar a melhor, 30% das vezes pegar aleatória entre as top 5
    const random = Math.random();
    if (random < 0.7) {
      return sortedKeys[0].key;
    } else {
      // Escolher aleatoriamente entre as top 5 chaves
      const topKeys = sortedKeys.slice(0, Math.min(5, sortedKeys.length));
      const randomIndex = Math.floor(Math.random() * topKeys.length);
      return topKeys[randomIndex].key;
    }
  }

  /**
   * 🔄 Seleciona por round robin balanceado
   */
  private selectByRoundRobin(keys: KeyConfig[]): KeyConfig {
    // Filtrar apenas chaves que não estão em cooldown
    const availableKeys = keys.filter(key => !this.isKeyInCooldown(key));
    
    if (availableKeys.length === 0) {
      // Se todas estão em cooldown, usar a primeira disponível
      return keys[0];
    }
    
    // Encontrar a próxima chave disponível no round robin
    let attempts = 0;
    while (attempts < keys.length) {
      const key = keys[this.currentIndex % keys.length];
      if (!this.isKeyInCooldown(key)) {
        this.currentIndex = (this.currentIndex + 1) % keys.length;
        return key;
      }
      this.currentIndex = (this.currentIndex + 1) % keys.length;
      attempts++;
    }
    
    // Fallback para primeira chave
    return keys[0];
  }

  /**
   * 🎲 Seleciona aleatoriamente
   */
  private selectByRandom(keys: KeyConfig[]): KeyConfig {
    return keys[Math.floor(Math.random() * keys.length)];
  }

  /**
   * 📊 Atualiza estatísticas de uso da chave
   */
  private updateKeyUsage(key: KeyConfig): void {
    key.lastUsed = new Date();
    this.rateLimiter.requests++;
    this.rateLimiter.dailyRequests++;
  }

  /**
   * ✅ Registra sucesso da chave
   */
  public recordSuccess(key: string, latency: number): void {
    const keyConfig = this.keys.find(k => k.key === key);
    if (keyConfig) {
      keyConfig.successCount++;
      keyConfig.successRate = (keyConfig.successCount / (keyConfig.successCount + keyConfig.errorCount)) * 100;
    }

    const stats = this.stats.get(key) || { averageLatency: latency, successRate: 100, totalRequests: 0, errorRate: 0 };
    stats.totalRequests++;
    stats.averageLatency = (stats.averageLatency + latency) / 2;
    stats.successRate = ((stats.successRate * (stats.totalRequests - 1)) + 100) / stats.totalRequests;
    this.stats.set(key, stats);
  }

  /**
   * ❌ Registra erro da chave com tratamento inteligente
   */
  public recordError(key: string, error: string): void {
    const keyConfig = this.keys.find(k => k.key === key);
    if (keyConfig) {
      keyConfig.errorCount++;
      keyConfig.successRate = (keyConfig.successCount / (keyConfig.successCount + keyConfig.errorCount)) * 100;
      
      // Tratamento especial para erros 429 (rate limit)
      if (error.includes('429') || error.includes('Too Many Requests') || error.includes('quota')) {
        console.log(`🚫 [OptimizedKeyRotationServiceV2] Chave ${keyConfig.name} atingiu limite de quota`);
        keyConfig.cooldownUntil = new Date(Date.now() + 10 * 60 * 1000); // 10 minutos para rate limit
        keyConfig.isActive = false; // Desativar temporariamente
      } else if (keyConfig.errorCount > 3) {
        // Para outros erros, cooldown menor
        keyConfig.cooldownUntil = new Date(Date.now() + 2 * 60 * 1000); // 2 minutos
      }
    }

    const stats = this.stats.get(key) || { averageLatency: 0, successRate: 100, totalRequests: 0, errorRate: 0 };
    stats.totalRequests++;
    stats.errorRate = ((stats.errorRate * (stats.totalRequests - 1)) + 100) / stats.totalRequests;
    stats.lastError = new Date();
    this.stats.set(key, stats);
  }

  /**
   * ⏰ Verifica se chave está em cooldown
   */
  private isKeyInCooldown(key: KeyConfig): boolean {
    if (!key.cooldownUntil) return false;
    return new Date() < key.cooldownUntil;
  }

  /**
   * 🔄 Reativa chaves que saíram do cooldown
   */
  private reactivateExpiredKeys(): void {
    const now = new Date();
    this.keys.forEach(key => {
      if (key.cooldownUntil && now >= key.cooldownUntil) {
        key.cooldownUntil = undefined;
        key.isActive = true;
        console.log(`🔄 [OptimizedKeyRotationServiceV2] Chave ${key.name} reativada automaticamente`);
      }
    });
  }

  /**
   * 🚦 Verifica se pode fazer requisição (rate limiting)
   */
  private canMakeRequest(): boolean {
    const now = Date.now();
    
    // Reset diário
    if (now - this.rateLimiter.lastDailyReset > 24 * 60 * 60 * 1000) {
      this.rateLimiter.dailyRequests = 0;
      this.rateLimiter.lastDailyReset = now;
    }
    
    // Reset por minuto
    if (now - this.rateLimiter.lastReset > 60 * 1000) {
      this.rateLimiter.requests = 0;
      this.rateLimiter.lastReset = now;
    }
    
    return this.rateLimiter.requests < this.rateLimiter.maxRequests && 
           this.rateLimiter.dailyRequests < this.rateLimiter.maxRequestsPerDay;
  }

  /**
   * 📈 Obtém estatísticas das chaves
   */
  public getKeyStats(): Array<{ key: string; name: string; stats: KeyStats; config: KeyConfig }> {
    return this.keys.map(key => ({
      key: key.key,
      name: key.name,
      stats: this.stats.get(key.key) || { averageLatency: key.latency, successRate: key.successRate, totalRequests: 0, errorRate: 0 },
      config: key
    }));
  }

  /**
   * 🔄 Reinicia estatísticas
   */
  public resetStats(): void {
    this.stats.clear();
    this.keys.forEach(key => {
      key.successCount = 0;
      key.errorCount = 0;
      key.successRate = 100;
      key.cooldownUntil = undefined;
    });
  }

  /**
   * 🔄 Obtém próxima chave com fallback automático
   */
  public async getNextKeyWithFallback(): Promise<KeySelectionResult> {
    try {
      return this.selectKey();
    } catch (error) {
      if (this.fallbackEnabled) {
        // Tentar reativar chaves em cooldown
        this.keys.forEach(key => {
          if (!key.isActive && key.errorCount < 3) {
            key.isActive = true;
            key.cooldownUntil = undefined;
          }
        });
        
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
  public getHealthStatus(): {
    totalKeys: number;
    activeKeys: number;
    healthyKeys: number;
    rateLimitStatus: {
      currentRequests: number;
      maxRequests: number;
      dailyRequests: number;
      maxDailyRequests: number;
    };
  } {
    const activeKeys = this.keys.filter(key => key.isActive && !this.isKeyInCooldown(key));
    const healthyKeys = activeKeys.filter(key => key.successRate > 80);
    
    return {
      totalKeys: this.keys.length,
      activeKeys: activeKeys.length,
      healthyKeys: healthyKeys.length,
      rateLimitStatus: {
        currentRequests: this.rateLimiter.requests,
        maxRequests: this.rateLimiter.maxRequests,
        dailyRequests: this.rateLimiter.dailyRequests,
        maxDailyRequests: this.rateLimiter.maxRequestsPerDay
      }
    };
  }
}
