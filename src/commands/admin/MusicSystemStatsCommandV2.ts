/**
 * 🎵 MUSIC SYSTEM STATS COMMAND V2
 * 
 * Comando para visualizar estatísticas do sistema de música otimizado
 * - Pool de downloads
 * - Rate limiting
 * - Cache de música
 * - Performance geral
 */

import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { inject, injectable } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { musicCacheService } from '@/services/MusicCacheService';
import { musicDownloadPool } from '@/services/MusicDownloadPool';
import { musicRateLimiter } from '@/services/MusicRateLimiter';

@injectable()
export class MusicSystemStatsCommandV2 extends BaseCommandV2 {
  readonly name = 'musicstats';
  readonly description = 'Estatísticas do sistema de música otimizado';
  readonly category = 'admin' as const;
  readonly usage = '!musicstats [pool|rate|cache|all]';
  readonly aliases = ['mstats', 'music-system-stats', 'system-music-stats'];
  readonly examples = [
    '!musicstats all',
    '!musicstats pool',
    '!musicstats rate',
    '!musicstats cache'
  ];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: false,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 5
  };

  constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
  }

  async execute(context: CommandContextV2): Promise<void> {
    try {
      const args = context.args || [];
      const section = args[0]?.toLowerCase();

      switch (section) {
        case 'pool':
          await this.showPoolStats(context);
          break;
        case 'rate':
          await this.showRateLimitStats(context);
          break;
        case 'cache':
          await this.showCacheStats(context);
          break;
        case 'all':
          await this.showAllStats(context);
          break;
        default:
          await this.showOverview(context);
          break;
      }

    } catch (error) {
      console.error('[MusicSystemStatsCommandV2] Erro:', error);
      await this.sendMessage(context, '❌ Erro ao obter estatísticas do sistema de música.');
    }
  }

  /**
   * 📊 MOSTRAR VISÃO GERAL
   */
  private async showOverview(context: CommandContextV2): Promise<void> {
    const cacheStats = musicCacheService.getStats();
    const poolStats = musicDownloadPool.getStats();
    const rateStats = musicRateLimiter.getAllStats();

    const overviewMessage = 
      '🎵 *SISTEMA DE MÚSICA - VISÃO GERAL*\n\n' +
      
      '📊 *Cache de Música:*\n' +
      `• Músicas em cache: ${cacheStats.totalSongs}\n` +
      `• Tamanho total: ${this.formatBytes(cacheStats.totalSize)}\n` +
      `• Total de downloads: ${cacheStats.totalDownloads}\n\n` +
      
      '🏊 *Pool de Downloads:*\n' +
      `• Conexões ativas: ${poolStats.activeDownloads}\n` +
      `• Fila de downloads: ${poolStats.queueSize}\n` +
      `• Máximo simultâneo: ${poolStats.maxConcurrent}\n\n` +
      
      '🚦 *Rate Limiting:*\n' +
      `• Limites ativos: ${rateStats.totalLimits}\n` +
      `• Configurações: ${Object.keys(rateStats.configs).length} tipos\n\n` +
      
      '💡 *Comandos disponíveis:*\n' +
      '• `!musicstats pool` - Pool de downloads\n' +
      '• `!musicstats rate` - Rate limiting\n' +
      '• `!musicstats cache` - Cache de música\n' +
      '• `!musicstats all` - Todas as estatísticas';

    await this.sendMessage(context, overviewMessage);
  }

  /**
   * 🏊 MOSTRAR ESTATÍSTICAS DO POOL
   */
  private async showPoolStats(context: CommandContextV2): Promise<void> {
    const poolStats = musicDownloadPool.getStats();

    const poolMessage = 
      '🏊 *POOL DE DOWNLOADS*\n\n' +
      '📊 *Configuração:*\n' +
      `• Tamanho do pool: ${poolStats.poolSize} conexões\n` +
      `• Máximo simultâneo: ${poolStats.maxConcurrent}\n` +
      `• Tamanho máximo da fila: ${poolStats.maxQueueSize}\n\n` +
      
      '⚡ *Status Atual:*\n' +
      `• Downloads ativos: ${poolStats.activeDownloads}\n` +
      `• Downloads na fila: ${poolStats.queueSize}\n` +
      `• Utilização: ${((poolStats.activeDownloads / poolStats.maxConcurrent) * 100).toFixed(1)}%\n\n` +
      
      '🎯 *Performance:*\n' +
      `${poolStats.activeDownloads === 0 ? '🟢 Pool livre' : '🟡 Pool em uso'}\n` +
      `${poolStats.queueSize === 0 ? '🟢 Fila vazia' : '🟡 Downloads pendentes'}\n` +
      `${poolStats.activeDownloads >= poolStats.maxConcurrent ? '🔴 Pool saturado' : '🟢 Capacidade disponível'}`;

    await this.sendMessage(context, poolMessage);
  }

  /**
   * 🚦 MOSTRAR ESTATÍSTICAS DE RATE LIMITING
   */
  private async showRateLimitStats(context: CommandContextV2): Promise<void> {
    const rateStats = musicRateLimiter.getAllStats();

    const rateMessage = 
      '🚦 *RATE LIMITING*\n\n' +
      
      '⚙️ *Configurações:*\n' +
      Object.entries(rateStats.configs).map(([type, config]) => 
        `• ${type.toUpperCase()}: ${config.maxRequests} requests/${config.windowMs/1000}s`
      ).join('\n') + '\n\n' +
      
      '📊 *Limites Ativos:*\n' +
      `• Total de usuários/grupos: ${rateStats.totalLimits}\n` +
      `• Limites por tipo: ${this.getLimitsByType(rateStats.limits)}\n\n` +
      
      '🎯 *Status:*\n' +
      `${rateStats.totalLimits === 0 ? '🟢 Nenhum limite ativo' : '🟡 Limites em vigor'}\n` +
      `${this.getBlockedUsers(rateStats.limits) > 0 ? `🔴 ${this.getBlockedUsers(rateStats.limits)} usuários bloqueados` : '🟢 Nenhum usuário bloqueado'}`;

    await this.sendMessage(context, rateMessage);
  }

  /**
   * 💾 MOSTRAR ESTATÍSTICAS DO CACHE
   */
  private async showCacheStats(context: CommandContextV2): Promise<void> {
    const cacheStats = musicCacheService.getStats();

    const cacheMessage = 
      '💾 *CACHE DE MÚSICA*\n\n' +
      
      '📊 *Estatísticas Gerais:*\n' +
      `• Total de músicas: ${cacheStats.totalSongs}\n` +
      `• Total de downloads: ${cacheStats.totalDownloads}\n` +
      `• Tamanho total: ${this.formatBytes(cacheStats.totalSize)}\n` +
      `• Taxa de acerto: ${cacheStats.hitRate.toFixed(1)}%\n` +
      `• Última limpeza: ${this.formatDate(cacheStats.lastCleanup)}\n\n` +
      
      '🏆 *Top 5 Músicas Mais Populares:*\n' +
      this.formatTopSongs(cacheStats.topSongs.slice(0, 5)) + '\n\n' +
      
      '🎯 *Status:*\n' +
      `${cacheStats.totalSongs === 0 ? '🟡 Cache vazio' : '🟢 Cache ativo'}\n` +
      `${cacheStats.totalSize > 100 * 1024 * 1024 ? '🟡 Cache grande (>100MB)' : '🟢 Cache otimizado'}\n` +
      `${cacheStats.hitRate > 50 ? '🟢 Boa taxa de acerto' : '🟡 Taxa de acerto baixa'}`;

    await this.sendMessage(context, cacheMessage);
  }

  /**
   * 📈 MOSTRAR TODAS AS ESTATÍSTICAS
   */
  private async showAllStats(context: CommandContextV2): Promise<void> {
    const cacheStats = musicCacheService.getStats();
    const poolStats = musicDownloadPool.getStats();
    const rateStats = musicRateLimiter.getAllStats();

    const allMessage = 
      '🎵 *ESTATÍSTICAS COMPLETAS DO SISTEMA*\n\n' +
      
      '💾 *Cache de Música:*\n' +
      `• Músicas: ${cacheStats.totalSongs} | Downloads: ${cacheStats.totalDownloads}\n` +
      `• Tamanho: ${this.formatBytes(cacheStats.totalSize)} | Taxa de acerto: ${cacheStats.hitRate.toFixed(1)}%\n\n` +
      
      '🏊 *Pool de Downloads:*\n' +
      `• Ativos: ${poolStats.activeDownloads}/${poolStats.maxConcurrent} | Fila: ${poolStats.queueSize}\n` +
      `• Utilização: ${((poolStats.activeDownloads / poolStats.maxConcurrent) * 100).toFixed(1)}%\n\n` +
      
      '🚦 *Rate Limiting:*\n' +
      `• Limites ativos: ${rateStats.totalLimits} | Bloqueados: ${this.getBlockedUsers(rateStats.limits)}\n` +
      `• Configurações: ${Object.keys(rateStats.configs).join(', ')}\n\n` +
      
      '🏆 *Top 3 Músicas:*\n' +
      this.formatTopSongs(cacheStats.topSongs.slice(0, 3)) + '\n\n' +
      
      '📊 *Performance Geral:*\n' +
      `${this.getSystemHealth(cacheStats, poolStats, rateStats)}`;

    await this.sendMessage(context, allMessage);
  }

  /**
   * 🏆 FORMATAR TOP MÚSICAS
   */
  private formatTopSongs(topSongs: any[]): string {
    if (topSongs.length === 0) {
      return '📭 Nenhuma música no cache';
    }

    return topSongs.map((music, index) => 
      `${index + 1}. *${music.title}*\n   📊 ${music.downloads} downloads`
    ).join('\n');
  }

  /**
   * 📅 FORMATAR DATA
   */
  private formatDate(timestamp: number): string {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      return 'Hoje';
    } else if (diffDays === 1) {
      return 'Ontem';
    } else if (diffDays < 7) {
      return `${diffDays} dias atrás`;
    } else {
      return date.toLocaleDateString('pt-BR');
    }
  }

  /**
   * 💾 FORMATAR BYTES
   */
  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';
    
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  /**
   * 📊 OBTER LIMITES POR TIPO
   */
  private getLimitsByType(limits: Map<string, any>): string {
    const types = { user: 0, group: 0, admin: 0 };
    
    for (const [key] of limits) {
      const type = key.split(':')[0];
      if (type in types) {
        types[type as keyof typeof types]++;
      }
    }
    
    return Object.entries(types)
      .map(([type, count]) => `${type}: ${count}`)
      .join(', ');
  }

  /**
   * 🔴 OBTER USUÁRIOS BLOQUEADOS
   */
  private getBlockedUsers(limits: Map<string, any>): number {
    let blocked = 0;
    
    for (const [, limit] of limits) {
      if (limit && limit.blocked) {
        blocked++;
      }
    }
    
    return blocked;
  }

  /**
   * 🎯 OBTER SAÚDE DO SISTEMA
   */
  private getSystemHealth(cacheStats: any, poolStats: any, rateStats: any): string {
    const indicators = [];
    
    // Cache
    if (cacheStats.totalSongs > 0) indicators.push('🟢 Cache ativo');
    if (cacheStats.hitRate > 50) indicators.push('🟢 Boa taxa de acerto');
    
    // Pool
    if (poolStats.activeDownloads < poolStats.maxConcurrent) indicators.push('🟢 Pool disponível');
    if (poolStats.queueSize === 0) indicators.push('🟢 Fila vazia');
    
    // Rate limiting
    if (this.getBlockedUsers(rateStats.limits) === 0) indicators.push('🟢 Sem bloqueios');
    
    return indicators.length > 0 ? indicators.join('\n') : '🟡 Sistema em uso normal';
  }
}
