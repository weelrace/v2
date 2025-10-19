/**
 * 🚀 SISTEMA DE CACHE INTELIGENTE PARA COMANDOS
 * 
 * Cache de alta performance para comandos, permissões e respostas
 * para reduzir drasticamente o tempo de resposta.
 */

import { injectable } from 'inversify';
import NodeCache from 'node-cache';
import Logger from '@/utils/Logger';

export interface CachedCommand {
  command: any;
  aliases: string[];
  category: string;
  permissions: string[];
  cooldown: number;
  lastAccess: number;
  accessCount: number;
}

export interface CachedPermission {
  userId: string;
  isAdmin: boolean;
  isGroupAdmin: boolean;
  isBotAdmin: boolean;
  permissions: string[];
  lastCheck: number;
}

export interface CachedResponse {
  response: string;
  timestamp: number;
  usageCount: number;
  lastAccess: number;
}

@injectable()
export class CommandCache {
  private readonly logger = Logger;
  
  // Cache de comandos (TTL: 1 hora)
  private commandCache = new NodeCache({ 
    stdTTL: 3600, 
    checkperiod: 600,
    useClones: false 
  });
  
  // Cache de permissões (TTL: 30 minutos)
  private permissionCache = new NodeCache({ 
    stdTTL: 1800, 
    checkperiod: 300,
    useClones: false 
  });
  
  // Cache de respostas frequentes (TTL: 2 horas)
  private responseCache = new NodeCache({ 
    stdTTL: 7200, 
    checkperiod: 600,
    useClones: false 
  });
  
  // Cache de contexto de grupos (TTL: 15 minutos)
  private groupContextCache = new NodeCache({ 
    stdTTL: 900, 
    checkperiod: 150,
    useClones: false 
  });
  
  // Cache de usuários (TTL: 1 hora)
  private userCache = new NodeCache({ 
    stdTTL: 3600, 
    checkperiod: 300,
    useClones: false 
  });
  
  // Estatísticas
  private stats = {
    commandHits: 0,
    commandMisses: 0,
    permissionHits: 0,
    permissionMisses: 0,
    responseHits: 0,
    responseMisses: 0,
    totalRequests: 0
  };
  
  constructor() {
    this.setupCacheEvents();
  }
  
  /**
   * 🎯 Cache de comandos
   */
  public getCommand(commandName: string): CachedCommand | null {
    this.stats.totalRequests++;
    const cached = this.commandCache.get<CachedCommand>(commandName);
    
    if (cached) {
      this.stats.commandHits++;
      cached.lastAccess = Date.now();
      cached.accessCount++;
      return cached;
    }
    
    this.stats.commandMisses++;
    return null;
  }
  
  public setCommand(commandName: string, commandData: CachedCommand): void {
    this.commandCache.set(commandName, commandData);
    
    // Cache aliases também
    if (commandData.aliases) {
      commandData.aliases.forEach(alias => {
        this.commandCache.set(alias, commandData);
      });
    }
  }
  
  /**
   * 🔐 Cache de permissões
   */
  public getPermission(userId: string, groupId?: string): CachedPermission | null {
    this.stats.totalRequests++;
    const key = groupId ? `${userId}:${groupId}` : userId;
    const cached = this.permissionCache.get<CachedPermission>(key);
    
    if (cached) {
      this.stats.permissionHits++;
      cached.lastCheck = Date.now();
      return cached;
    }
    
    this.stats.permissionMisses++;
    return null;
  }
  
  public setPermission(userId: string, permissionData: CachedPermission, groupId?: string): void {
    const key = groupId ? `${userId}:${groupId}` : userId;
    this.permissionCache.set(key, permissionData);
  }
  
  /**
   * 💬 Cache de respostas
   */
  public getResponse(query: string): CachedResponse | null {
    this.stats.totalRequests++;
    const cacheKey = this.generateResponseKey(query);
    const cached = this.responseCache.get<CachedResponse>(cacheKey);
    
    if (cached) {
      this.stats.responseHits++;
      cached.lastAccess = Date.now();
      cached.usageCount++;
      return cached;
    }
    
    this.stats.responseMisses++;
    return null;
  }
  
  public setResponse(query: string, response: string): void {
    const cacheKey = this.generateResponseKey(query);
    const cachedResponse: CachedResponse = {
      response,
      timestamp: Date.now(),
      usageCount: 1,
      lastAccess: Date.now()
    };
    
    this.responseCache.set(cacheKey, cachedResponse);
  }
  
  /**
   * 👥 Cache de contexto de grupos
   */
  public getGroupContext(groupId: string): any {
    return this.groupContextCache.get(groupId);
  }
  
  public setGroupContext(groupId: string, context: any): void {
    this.groupContextCache.set(groupId, context);
  }
  
  /**
   * 👤 Cache de usuários
   */
  public getUser(userId: string): any {
    return this.userCache.get(userId);
  }
  
  public setUser(userId: string, userData: any): void {
    this.userCache.set(userId, userData);
  }
  
  /**
   * 🔑 Gera chave para cache de respostas
   */
  private generateResponseKey(query: string): string {
    // Normalizar query para melhor cache hit rate
    return query.toLowerCase()
      .replace(/[^\w\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .substring(0, 100); // Limitar tamanho da chave
  }
  
  /**
   * 📊 Obtém estatísticas do cache
   */
  public getStats(): any {
    const totalHits = this.stats.commandHits + this.stats.permissionHits + this.stats.responseHits;
    const totalMisses = this.stats.commandMisses + this.stats.permissionMisses + this.stats.responseMisses;
    const totalRequests = totalHits + totalMisses;
    
    return {
      ...this.stats,
      hitRate: totalRequests > 0 ? (totalHits / totalRequests * 100).toFixed(2) + '%' : '0%',
      cacheSizes: {
        commands: this.commandCache.keys().length,
        permissions: this.permissionCache.keys().length,
        responses: this.responseCache.keys().length,
        groupContexts: this.groupContextCache.keys().length,
        users: this.userCache.keys().length
      }
    };
  }
  
  /**
   * 🧹 Limpa caches específicos
   */
  public clearCommandCache(): void {
    this.commandCache.flushAll();
    this.logger.info('🧹 [CommandCache] Cache de comandos limpo');
  }
  
  public clearPermissionCache(): void {
    this.permissionCache.flushAll();
    this.logger.info('🧹 [CommandCache] Cache de permissões limpo');
  }
  
  public clearResponseCache(): void {
    this.responseCache.flushAll();
    this.logger.info('🧹 [CommandCache] Cache de respostas limpo');
  }
  
  public clearAllCaches(): void {
    this.commandCache.flushAll();
    this.permissionCache.flushAll();
    this.responseCache.flushAll();
    this.groupContextCache.flushAll();
    this.userCache.flushAll();
    
    this.stats = {
      commandHits: 0,
      commandMisses: 0,
      permissionHits: 0,
      permissionMisses: 0,
      responseHits: 0,
      responseMisses: 0,
      totalRequests: 0
    };
    
    this.logger.info('🧹 [CommandCache] Todos os caches foram limpos');
  }
  
  /**
   * 🔧 Configura eventos dos caches
   */
  private setupCacheEvents(): void {
    this.commandCache.on('set', (key, value) => {
      this.logger.debug('📝 [CommandCache] Comando cacheado', { key });
    });
    
    this.permissionCache.on('set', (key, value) => {
      this.logger.debug('🔐 [CommandCache] Permissão cacheada', { key });
    });
    
    this.responseCache.on('set', (key, value) => {
      this.logger.debug('💬 [CommandCache] Resposta cacheada', { key });
    });
  }
  
  /**
   * 📈 Obtém comandos mais acessados
   */
  public getMostAccessedCommands(limit: number = 10): Array<{command: string, accessCount: number}> {
    const commands: Array<{command: string, accessCount: number}> = [];
    
    this.commandCache.keys().forEach(key => {
      const cached = this.commandCache.get<CachedCommand>(key);
      if (cached) {
        commands.push({
          command: key,
          accessCount: cached.accessCount
        });
      }
    });
    
    return commands
      .sort((a, b) => b.accessCount - a.accessCount)
      .slice(0, limit);
  }
  
  /**
   * 🗑️ Remove itens expirados manualmente
   */
  public cleanup(): void {
    this.commandCache.flushAll();
    this.permissionCache.flushAll();
    this.responseCache.flushAll();
    this.groupContextCache.flushAll();
    this.userCache.flushAll();
    
    this.logger.info('🧹 [CommandCache] Limpeza manual executada');
  }
}
