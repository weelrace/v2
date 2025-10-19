/**
 * 🎵 MUSIC CACHE COMMAND V2
 * 
 * Comando para gerenciar o sistema de cache de música
 * - Visualizar estatísticas do cache
 * - Listar músicas em cache
 * - Limpar cache
 * - Buscar músicas no cache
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

@injectable()
export class MusicCacheCommandV2 extends BaseCommandV2 {
  readonly name = 'musiccache';
  readonly description = 'Gerenciar cache de música';
  readonly category = 'admin' as const;
  readonly usage = '!musiccache [stats|list|clear|search]';
  readonly aliases = ['mcache', 'music-cache', 'cache-music'];
  readonly examples = [
    '!musiccache stats',
    '!musiccache list',
    '!musiccache clear',
    '!musiccache search Believer'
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
      const action = args[0]?.toLowerCase();

      switch (action) {
        case 'stats':
          await this.showStats(context);
          break;
        case 'list':
          await this.showList(context);
          break;
        case 'clear':
          await this.clearCache(context);
          break;
        case 'search':
          const query = args.slice(1).join(' ');
          await this.searchCache(context, query);
          break;
        default:
          await this.showHelp(context);
          break;
      }

    } catch (error) {
      console.error('[MusicCacheCommandV2] Erro:', error);
      await this.sendMessage(context, '❌ Erro ao executar comando de cache de música.');
    }
  }

  /**
   * 📊 MOSTRAR ESTATÍSTICAS DO CACHE
   */
  private async showStats(context: CommandContextV2): Promise<void> {
    try {
      const stats = musicCacheService.getStats();
      
      const statsMessage = 
        '🎵 *CACHE DE MÚSICA - ESTATÍSTICAS*\n\n' +
        `📊 *Informações Gerais:*\n` +
        `• Total de músicas: ${stats.totalSongs}\n` +
        `• Total de downloads: ${stats.totalDownloads}\n` +
        `• Tamanho total: ${this.formatBytes(stats.totalSize)}\n` +
        `• Taxa de acerto: ${stats.hitRate.toFixed(1)}%\n` +
        `• Última limpeza: ${this.formatDate(stats.lastCleanup)}\n\n` +
        '🏆 *Top 5 Músicas Mais Populares:*\n' +
        this.formatTopSongs(stats.topSongs.slice(0, 5));

      await this.sendMessage(context, statsMessage);

    } catch (error) {
      await this.sendMessage(context, '❌ Erro ao obter estatísticas do cache.');
    }
  }

  /**
   * 📋 MOSTRAR LISTA DO CACHE
   */
  private async showList(context: CommandContextV2): Promise<void> {
    try {
      const cacheList = musicCacheService.getCacheList();
      
      if (cacheList.length === 0) {
        await this.sendMessage(context, '🎵 *CACHE DE MÚSICA*\n\n📭 Cache vazio - nenhuma música armazenada.');
        return;
      }

      const listMessage = 
        '🎵 *CACHE DE MÚSICA - LISTA COMPLETA*\n\n' +
        `📊 Total: ${cacheList.length} músicas\n\n` +
        cacheList.map((music, index) => 
          `${index + 1}. *${music.title}*\n` +
          `   👤 Canal: ${music.channel}\n` +
          `   📊 Downloads: ${music.downloads}\n` +
          `   📅 Último uso: ${this.formatDate(music.lastUsed)}\n` +
          `   💾 Tamanho: ${this.formatBytes(music.fileSize)}`
        ).join('\n\n');

      await this.sendMessage(context, listMessage);

    } catch (error) {
      await this.sendMessage(context, '❌ Erro ao obter lista do cache.');
    }
  }

  /**
   * 🧹 LIMPAR CACHE
   */
  private async clearCache(context: CommandContextV2): Promise<void> {
    try {
      await this.sendMessage(context, '🧹 *LIMPANDO CACHE DE MÚSICA...*\n\n⏳ Removendo todas as músicas...');
      
      await musicCacheService.clearCache();
      
      await this.sendMessage(context, 
        '✅ *CACHE LIMPO COM SUCESSO!*\n\n' +
        '🗑️ Todas as músicas foram removidas do cache.\n' +
        '💾 Espaço em disco liberado.\n' +
        '🔄 O cache será recriado conforme necessário.'
      );

    } catch (error) {
      await this.sendMessage(context, '❌ Erro ao limpar cache de música.');
    }
  }

  /**
   * 🔍 BUSCAR NO CACHE
   */
  private async searchCache(context: CommandContextV2, query: string): Promise<void> {
    try {
      if (!query || query.trim().length === 0) {
        await this.sendMessage(context, '❌ Por favor, forneça um termo de busca.\n\n💡 Exemplo: !musiccache search Believer');
        return;
      }

      const results = musicCacheService.findMusic(query);
      
      if (results.length === 0) {
        await this.sendMessage(context, 
          `🔍 *BUSCA NO CACHE*\n\n` +
          `❌ Nenhuma música encontrada para: "${query}"\n\n` +
          `💡 Tente com outros termos ou verifique se a música está no cache.`
        );
        return;
      }

      const searchMessage = 
        `🔍 *BUSCA NO CACHE*\n\n` +
        `📝 Termo: "${query}"\n` +
        `📊 Resultados: ${results.length} música(s)\n\n` +
        results.map((music, index) => 
          `${index + 1}. *${music.title}*\n` +
          `   👤 Canal: ${music.channel}\n` +
          `   📊 Downloads: ${music.downloads}\n` +
          `   📅 Último uso: ${this.formatDate(music.lastUsed)}`
        ).join('\n\n');

      await this.sendMessage(context, searchMessage);

    } catch (error) {
      await this.sendMessage(context, '❌ Erro ao buscar no cache.');
    }
  }

  /**
   * 📋 MOSTRAR AJUDA
   */
  private async showHelp(context: CommandContextV2): Promise<void> {
    const helpMessage = 
      '🎵 *CACHE DE MÚSICA - AJUDA*\n\n' +
      '📋 *Comandos disponíveis:*\n\n' +
      '📊 `!musiccache stats`\n' +
      '   Mostra estatísticas do cache\n\n' +
      '📋 `!musiccache list`\n' +
      '   Lista todas as músicas em cache\n\n' +
      '🧹 `!musiccache clear`\n' +
      '   Limpa todo o cache de música\n\n' +
      '🔍 `!musiccache search <termo>`\n' +
      '   Busca músicas no cache\n\n' +
      '💡 *Exemplos:*\n' +
      '• !musiccache stats\n' +
      '• !musiccache search Believer\n' +
      '• !musiccache list\n\n' +
      '🎯 *Funcionalidades:*\n' +
      '• Cache inteligente (até 30 músicas)\n' +
      '• Ranking por popularidade\n' +
      '• Economia de banda e processamento\n' +
      '• Persistência entre reinicializações';

    await this.sendMessage(context, helpMessage);
  }

  /**
   * 🏆 FORMATAR TOP MÚSICAS
   */
  private formatTopSongs(topSongs: any[]): string {
    if (topSongs.length === 0) {
      return '📭 Nenhuma música no cache';
    }

    return topSongs.map((music, index) => 
      `${index + 1}. *${music.title}*\n` +
      `   👤 ${music.channel} | 📊 ${music.downloads} downloads`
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
}
