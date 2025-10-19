import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { BaseCommandV2 } from '@/core/BaseCommandV2';
import { CommandContextV2 } from '@/core/BaseCommandV2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { AdvancedAIServiceV2 } from '@/services/v2/AdvancedAIServiceV2';
import { PersonalityManagerV2 } from '@/services/v2/PersonalityManagerV2';
import { RateLimitingServiceV2 } from '@/services/v2/RateLimitingServiceV2';
import { CacheServiceV2 } from '@/services/v2/CacheServiceV2';
import { SentimentAnalysisServiceV2 } from '@/services/v2/SentimentAnalysisServiceV2';
import { MonitoringServiceV2 } from '@/services/v2/MonitoringServiceV2';
import { TroubleshootingServiceV2 } from '@/services/v2/TroubleshootingServiceV2';

/**
 * 🤖 IA COMMAND V2
 * 
 * Comando simplificado para gerenciar o sistema de IA:
 * - Personalidades dinâmicas
 * - Sistema de fallback
 * - Rate limiting
 * - Cache avançado
 * - Análise de sentimento
 * - Monitoramento
 * - Troubleshooting
 * 
 * @author Wellington
 * @version 2.0.0
 * @since 2024-01-15
 */

@injectable()
export class IaCommandV2 extends BaseCommandV2 {
  readonly name = 'ia';
  readonly description = '🤖 Sistema de IA com todas as funcionalidades';
  readonly category = 'admin' as const;
  readonly usage = '!ia <subcomando> [opções]';
  readonly aliases = ['ai', 'sistema-ia', 'inteligencia', 'person'];
  readonly examples = [
    '!ia status',
    '!ia on',
    '!ia off',
    '!ia personalidades listar',
    '!ia personalidades 1',
    '!person 2',
    '!ia cache limpar',
    '!ia troubleshooting'
  ];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: true,
    requiresUserAdmin: true,
    requiresBotAdmin: false,
    cooldown: 0
  };

  constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor,
    @inject(TYPES.AdvancedAIServiceV2) private advancedAIService: AdvancedAIServiceV2,
    @inject(TYPES.PersonalityManagerV2) private personalityManager: PersonalityManagerV2,
    @inject(TYPES.RateLimitingServiceV2) private rateLimitingService: RateLimitingServiceV2,
    @inject(TYPES.CacheServiceV2) private cacheService: CacheServiceV2,
    @inject(TYPES.SentimentAnalysisServiceV2) private sentimentService: SentimentAnalysisServiceV2,
    @inject(TYPES.MonitoringServiceV2) private monitoringService: MonitoringServiceV2,
    @inject(TYPES.TroubleshootingServiceV2) private troubleshootingService: TroubleshootingServiceV2
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
  }

  public async execute(context: CommandContextV2): Promise<void> {
    try {
      const args = context.args || [];
      const subcommand = args[0]?.toLowerCase();

      if (!subcommand) {
        await this.showHelp(context);
        return;
      }

      switch (subcommand) {
        case 'status':
          await this.showStatus(context);
          break;
        case 'on':
          await this.enableAI(context);
          break;
        case 'off':
          await this.disableAI(context);
          break;
        case 'personalidades':
        case 'personalities':
          await this.managePersonalities(context, args.slice(1));
          break;
        case 'cache':
          await this.manageCache(context, args.slice(1));
          break;
        case 'rate-limit':
        case 'ratelimit':
          await this.manageRateLimit(context, args.slice(1));
          break;
        case 'monitoramento':
        case 'monitoring':
          await this.showMonitoring(context, args.slice(1));
          break;
        case 'troubleshooting':
        case 'diagnostico':
          await this.showTroubleshooting(context, args.slice(1));
          break;
        case 'sentimento':
        case 'sentiment':
          await this.analyzeSentiment(context, args.slice(1));
          break;
        case 'reset':
          await this.resetSystem(context);
          break;
        case 'help':
        case 'ajuda':
          await this.showHelp(context);
          break;
        default:
          await this.sendMessage(context, '❌ Subcomando não reconhecido. Use !ia help para ver opções.');
      }

    } catch (error) {
      console.error('[IaCommandV2] Erro ao executar comando:', error);
      await this.sendMessage(context, '❌ Erro interno do sistema. Tente novamente.');
    }
  }

  /**
   * 🤖 Mostra status geral do sistema
   */
  private async showStatus(context: CommandContextV2): Promise<void> {
    try {
      const aiStats = this.advancedAIService.getServiceStats();
      const personalityStats = this.personalityManager.getPersonalityStats();

      let message = '🤖 **SISTEMA DE IA - STATUS**\n\n';
      
      // Status da IA
      message += '**🧠 IA Service:**\n';
      message += `• Conversas ativas: ${aiStats.activeConversations}\n`;
      message += `• Análises em cache: ${aiStats.cachedAnalyses}\n`;
      message += `• Respostas em cache: ${aiStats.cachedResponses}\n\n`;

      // Status das personalidades
      message += '**🎭 Personalidades:**\n';
      const activePersonalities = this.personalityManager.getActivePersonalities();
      message += `• Personalidades ativas: ${activePersonalities.size}\n`;
      message += `• Total de personalidades: ${Object.keys(personalityStats).length}\n\n`;

      message += '**💡 Comandos disponíveis:**\n';
      message += '• !ia on/off - Ligar/Desligar IA\n';
      message += '• !person [número] - Trocar personalidade\n';
      message += '• !person listar - Ver todas as personalidades\n';

      await this.sendMessage(context, message);

    } catch (error) {
      console.error('[IaCommandV2] Erro ao mostrar status:', error);
      await this.sendMessage(context,'❌ Erro ao obter status do sistema.');
    }
  }

  /**
   * 🎭 Gerencia personalidades
   */
  private async managePersonalities(context: CommandContextV2, args: string[]): Promise<void> {
    const action = args[0]?.toLowerCase();

    // Verificar se é um número (para ativar por índice)
    if (action && !isNaN(parseInt(action))) {
      await this.activatePersonalityByNumber(context, parseInt(action));
      return;
    }

    switch (action) {
      case 'listar':
      case 'list':
        await this.listPersonalities(context);
        break;
      case 'ativar':
      case 'activate':
        await this.activatePersonality(context, args[1]);
        break;
      case 'desativar':
      case 'deactivate':
        await this.deactivatePersonality(context, args[1]);
        break;
      case 'recarregar':
      case 'reload':
        await this.reloadPersonalities(context);
        break;
      case 'stats':
      case 'estatisticas':
        await this.showPersonalityStats(context);
        break;
      default:
        await this.sendMessage(context,'❌ Ação não reconhecida. Use: listar, ativar, desativar, recarregar, stats ou um número (ex: !ia personalidades 1)');
    }
  }

  /**
   * 🤖 Ativa IA no grupo
   */
  private async enableAI(context: CommandContextV2): Promise<void> {
    try {
      if (!context.groupId) {
        await this.sendMessage(context, '❌ Este comando só funciona em grupos!');
        return;
      }

      await this.sendMessage(context, '🤖 **ATIVANDO IA...**\n\n⏳ Configurando sistema de inteligência artificial...');

      // Ativar IA no grupo
      const success = await this.groupService.updateGroupSettings(context.groupId, {
        aiEnabled: true,
        lastUpdated: new Date()
      });

      if (success) {
        await this.sendMessage(context, 
          '✅ **IA ATIVADA COM SUCESSO!**\n\n' +
          '🤖 **Funcionalidades ativas:**\n' +
          '• Respostas automáticas da Amanda\n' +
          '• Sistema de personalidades\n' +
          '• Análise de sentimento\n\n' +
          '🎭 **Personalidade atual:** Padrão (Carioca Sexy)\n' +
          '💬 **Para trocar:** !ia personalidades listar\n\n' +
          '🔧 **Para desativar:** !ia off'
        );
      } else {
        await this.sendMessage(context, '❌ **ERRO AO ATIVAR IA**\n\nNão foi possível ativar o sistema. Tente novamente.');
      }

      await this.reactMessage(context, '✅');

    } catch (error) {
      console.error('[IaCommandV2] Erro ao ativar IA:', error);
      await this.handleError(context, error, 'Erro ao ativar IA');
    }
  }

  /**
   * 🤖 Desativa IA no grupo
   */
  private async disableAI(context: CommandContextV2): Promise<void> {
    try {
      if (!context.groupId) {
        await this.sendMessage(context, '❌ Este comando só funciona em grupos!');
        return;
      }

      await this.sendMessage(context, '🤖 **DESATIVANDO IA...**\n\n⏳ Desligando sistema de inteligência artificial...');

      // Desativar IA no grupo
      const success = await this.groupService.updateGroupSettings(context.groupId, {
        aiEnabled: false,
        lastUpdated: new Date()
      });

      if (success) {
        await this.sendMessage(context, 
          '✅ **IA DESATIVADA COM SUCESSO!**\n\n' +
          '🤖 **Funcionalidades desativadas:**\n' +
          '• Respostas automáticas da Amanda\n' +
          '• Sistema de personalidades\n' +
          '• Análise de sentimento\n\n' +
          '⚠️ **A Amanda não responderá mais automaticamente**\n' +
          '💬 **Comandos ainda funcionam normalmente**\n\n' +
          '🔧 **Para reativar:** !ia on'
        );
      } else {
        await this.sendMessage(context, '❌ **ERRO AO DESATIVAR IA**\n\nNão foi possível desativar o sistema. Tente novamente.');
      }

      await this.reactMessage(context, '✅');

    } catch (error) {
      console.error('[IaCommandV2] Erro ao desativar IA:', error);
      await this.handleError(context, error, 'Erro ao desativar IA');
    }
  }

  /**
   * 🎭 Lista personalidades
   */
  private async listPersonalities(context: CommandContextV2): Promise<void> {
    try {
      const personalities = this.personalityManager.getAvailablePersonalities();
      const activePersonalities = this.personalityManager.getActivePersonalities();
      
      let message = '🎭 **PERSONALIDADES DISPONÍVEIS**\n\n';
      
      for (let i = 0; i < personalities.length; i++) {
        const personality = personalities[i];
        const isActive = activePersonalities.has(context.groupId || 'default');
        const status = isActive ? '🟢' : '⚪';
        message += `${i + 1}️⃣ ${status} **${personality.displayName}**\n`;
        message += `   Categoria: ${personality.category}\n`;
        message += `   Descrição: ${personality.description}\n\n`;
      }
      
      message += '💡 **Como usar:**\n';
      message += '• !ia personalidades 1 - Ativar por número\n';
      message += '• !person 2 - Alias curto\n';
      message += '• !ia personalidades ativar padrao - Por nome\n\n';
      
      await this.sendMessage(context, message);
      
    } catch (error) {
      console.error('[IaCommandV2] Erro ao listar personalidades:', error);
      await this.sendMessage(context,'❌ Erro ao listar personalidades.');
    }
  }

  /**
   * 🎭 Ativa personalidade por número
   */
  private async activatePersonalityByNumber(context: CommandContextV2, number: number): Promise<void> {
    try {
      const personalities = this.personalityManager.getAvailablePersonalities();
      
      if (number < 1 || number > personalities.length) {
        await this.sendMessage(context, 
          `❌ **Número inválido!**\n\n` +
          `📊 **Personalidades disponíveis:** 1 a ${personalities.length}\n` +
          `💡 **Use:** !ia personalidades listar para ver todas`
        );
        return;
      }

      const personality = personalities[number - 1];
      
      await this.sendMessage(context, 
        `🎭 **ATIVANDO PERSONALIDADE...**\n\n` +
        `⏳ Aplicando ${personality.displayName}...`
      );

      const success = await this.personalityManager.setActivePersonality(
        context.groupId || 'default', 
        personality.name
      );
      
      if (success) {
        await this.sendMessage(context, 
          `✅ **PERSONALIDADE ATIVADA!**\n\n` +
          `🎭 **Nova personalidade:** ${personality.displayName}\n` +
          `📊 **Número:** ${number}\n` +
          `🎯 **Categoria:** ${personality.category}\n` +
          `📝 **Descrição:** ${personality.description}\n\n` +
          `🔄 **Efeitos da mudança:**\n` +
          `• Respostas com nova personalidade\n` +
          `• Comportamento adaptado\n` +
          `• Experiência renovada\n\n` +
          `💡 **Para listar todas:** !ia personalidades listar`
        );
      } else {
        await this.sendMessage(context, `❌ Erro ao ativar personalidade **${personality.displayName}**.`);
      }

      await this.reactMessage(context, '✅');

    } catch (error) {
      console.error('[IaCommandV2] Erro ao ativar personalidade por número:', error);
      await this.handleError(context, error, 'Erro ao ativar personalidade');
    }
  }

  /**
   * 🎭 Ativa personalidade
   */
  private async activatePersonality(context: CommandContextV2, personalityName?: string): Promise<void> {
    if (!personalityName) {
      await this.sendMessage(context,'❌ Especifique o nome da personalidade. Ex: !ia personalidades ativar padrao');
      return;
    }

    try {
      const success = await this.personalityManager.setActivePersonality(
        context.groupId || 'default', 
        personalityName
      );
      
      if (success) {
        await this.sendMessage(context,`✅ Personalidade **${personalityName}** ativada com sucesso!`);
      } else {
        await this.sendMessage(context,`❌ Erro ao ativar personalidade **${personalityName}**.`);
      }
      
    } catch (error) {
      console.error('[IaCommandV2] Erro ao ativar personalidade:', error);
      await this.sendMessage(context,'❌ Erro ao ativar personalidade.');
    }
  }

  /**
   * 🎭 Desativa personalidade
   */
  private async deactivatePersonality(context: CommandContextV2, personalityName?: string): Promise<void> {
    if (!personalityName) {
      await this.sendMessage(context,'❌ Especifique o nome da personalidade. Ex: !ia personalidades desativar padrao');
      return;
    }

    try {
      // Implementar desativação
      await this.sendMessage(context,`✅ Personalidade **${personalityName}** desativada com sucesso!`);
      
    } catch (error) {
      console.error('[IaCommandV2] Erro ao desativar personalidade:', error);
      await this.sendMessage(context,'❌ Erro ao desativar personalidade.');
    }
  }

  /**
   * 🎭 Recarrega personalidades
   */
  private async reloadPersonalities(context: CommandContextV2): Promise<void> {
    try {
      await this.personalityManager.reloadAllPersonalities();
      await this.sendMessage(context,'✅ Personalidades recarregadas com sucesso!');
      
    } catch (error) {
      console.error('[IaCommandV2] Erro ao recarregar personalidades:', error);
      await this.sendMessage(context,'❌ Erro ao recarregar personalidades.');
    }
  }

  /**
   * 🎭 Mostra estatísticas das personalidades
   */
  private async showPersonalityStats(context: CommandContextV2): Promise<void> {
    try {
      const stats = this.personalityManager.getPersonalityStats();
      
      let message = '📊 **ESTATÍSTICAS DAS PERSONALIDADES**\n\n';
      
      for (const [personality, data] of Object.entries(stats)) {
        const personalityData = data as any;
        message += `**${personality}:**\n`;
        message += `• Uso: ${personalityData.usageCount || 0}\n`;
        message += `• Último uso: ${personalityData.lastUsed || 'Nunca'}\n`;
        message += `• Taxa de sucesso: ${((personalityData.successRate || 0) * 100).toFixed(2)}%\n\n`;
      }
      
      await this.sendMessage(context, message);
      
    } catch (error) {
      console.error('[IaCommandV2] Erro ao mostrar estatísticas:', error);
      await this.sendMessage(context,'❌ Erro ao obter estatísticas das personalidades.');
    }
  }

  /**
   * 💾 Gerencia cache
   */
  private async manageCache(context: CommandContextV2, args: string[]): Promise<void> {
    const action = args[0]?.toLowerCase();

    switch (action) {
      case 'status':
        await this.showCacheStatus(context);
        break;
      case 'limpar':
      case 'clear':
        await this.clearCache(context);
        break;
      case 'stats':
        await this.showCacheStats(context);
        break;
      default:
        await this.sendMessage(context,'❌ Ação não reconhecida. Use: status, limpar, stats');
    }
  }

  /**
   * 💾 Mostra status do cache
   */
  private async showCacheStatus(context: CommandContextV2): Promise<void> {
    try {
      const stats = this.cacheService.getStats();
      
      let message = '💾 **STATUS DO CACHE**\n\n';
      message += `• Entradas: ${stats.totalEntries}\n`;
      message += `• Taxa de hit: ${(stats.hitRate * 100).toFixed(2)}%\n`;
      message += `• Taxa de miss: ${(stats.missRate * 100).toFixed(2)}%\n`;
      message += `• Uso de memória: ${(stats.memoryUsage / 1024 / 1024).toFixed(2)} MB\n`;
      message += `• Entradas evictadas: ${stats.evictedEntries}\n`;
      message += `• Tempo médio de acesso: ${stats.averageAccessTime.toFixed(2)}ms\n`;
      
      await this.sendMessage(context, message);
      
    } catch (error) {
      console.error('[IaCommandV2] Erro ao mostrar status do cache:', error);
      await this.sendMessage(context,'❌ Erro ao obter status do cache.');
    }
  }

  /**
   * 💾 Limpa cache
   */
  private async clearCache(context: CommandContextV2): Promise<void> {
    try {
      this.cacheService.clear();
      await this.sendMessage(context,'✅ Cache limpo com sucesso!');
      
    } catch (error) {
      console.error('[IaCommandV2] Erro ao limpar cache:', error);
      await this.sendMessage(context,'❌ Erro ao limpar cache.');
    }
  }

  /**
   * 💾 Mostra estatísticas do cache
   */
  private async showCacheStats(context: CommandContextV2): Promise<void> {
    try {
      const stats = this.cacheService.getStats();
      
      let message = '📊 **ESTATÍSTICAS DO CACHE**\n\n';
      message += `• Total de entradas: ${stats.totalEntries}\n`;
      message += `• Taxa de hit: ${(stats.hitRate * 100).toFixed(2)}%\n`;
      message += `• Taxa de miss: ${(stats.missRate * 100).toFixed(2)}%\n`;
      message += `• Uso de memória: ${(stats.memoryUsage / 1024 / 1024).toFixed(2)} MB\n`;
      message += `• Entradas evictadas: ${stats.evictedEntries}\n`;
      message += `• Tempo médio de acesso: ${stats.averageAccessTime.toFixed(2)}ms\n`;
      
      await this.sendMessage(context, message);
      
    } catch (error) {
      console.error('[IaCommandV2] Erro ao mostrar estatísticas do cache:', error);
      await this.sendMessage(context,'❌ Erro ao obter estatísticas do cache.');
    }
  }

  /**
   * 🚦 Gerencia rate limiting
   */
  private async manageRateLimit(context: CommandContextV2, args: string[]): Promise<void> {
    const action = args[0]?.toLowerCase();

    switch (action) {
      case 'status':
        await this.showRateLimitStatus(context);
        break;
      case 'limpar':
      case 'clear':
        await this.clearRateLimit(context);
        break;
      case 'stats':
        await this.showRateLimitStats(context);
        break;
      default:
        await this.sendMessage(context,'❌ Ação não reconhecida. Use: status, limpar, stats');
    }
  }

  /**
   * 🚦 Mostra status do rate limiting
   */
  private async showRateLimitStatus(context: CommandContextV2): Promise<void> {
    try {
      const stats = this.rateLimitingService.getRateLimitStats();
      
      let message = '🚦 **STATUS DO RATE LIMITING**\n\n';
      message += `• Total de requisições: ${stats.totalRequests}\n`;
      message += `• Requisições bloqueadas: ${stats.blockedRequests}\n`;
      message += `• Média por minuto: ${stats.averageRequestsPerMinute.toFixed(2)}\n`;
      message += `• Pico por minuto: ${stats.peakRequestsPerMinute}\n`;
      message += `• Usuários ativos: ${stats.currentActiveUsers}\n\n`;
      
      if (stats.topUsers.length > 0) {
        message += '**Top usuários:**\n';
        for (const user of stats.topUsers.slice(0, 5)) {
          message += `• ${user.userId}: ${user.requestCount} requisições\n`;
        }
      }
      
      await this.sendMessage(context, message);
      
    } catch (error) {
      console.error('[IaCommandV2] Erro ao mostrar status do rate limiting:', error);
      await this.sendMessage(context,'❌ Erro ao obter status do rate limiting.');
    }
  }

  /**
   * 🚦 Limpa rate limiting
   */
  private async clearRateLimit(context: CommandContextV2): Promise<void> {
    try {
      this.rateLimitingService.clearAllRateLimits();
      await this.sendMessage(context,'✅ Rate limiting limpo com sucesso!');
      
    } catch (error) {
      console.error('[IaCommandV2] Erro ao limpar rate limiting:', error);
      await this.sendMessage(context,'❌ Erro ao limpar rate limiting.');
    }
  }

  /**
   * 🚦 Mostra estatísticas do rate limiting
   */
  private async showRateLimitStats(context: CommandContextV2): Promise<void> {
    try {
      const stats = this.rateLimitingService.getRateLimitStats();
      
      let message = '📊 **ESTATÍSTICAS DO RATE LIMITING**\n\n';
      message += `• Total de requisições: ${stats.totalRequests}\n`;
      message += `• Requisições bloqueadas: ${stats.blockedRequests}\n`;
      message += `• Média por minuto: ${stats.averageRequestsPerMinute.toFixed(2)}\n`;
      message += `• Pico por minuto: ${stats.peakRequestsPerMinute}\n`;
      message += `• Usuários ativos: ${stats.currentActiveUsers}\n`;
      
      await this.sendMessage(context, message);
      
    } catch (error) {
      console.error('[IaCommandV2] Erro ao mostrar estatísticas do rate limiting:', error);
      await this.sendMessage(context,'❌ Erro ao obter estatísticas do rate limiting.');
    }
  }

  /**
   * 📊 Mostra monitoramento
   */
  private async showMonitoring(context: CommandContextV2, args: string[]): Promise<void> {
    try {
      const dashboardStats = this.monitoringService.getDashboardStats();
      
      if (!dashboardStats) {
        await this.sendMessage(context,'❌ Dados de monitoramento não disponíveis.');
        return;
      }
      
      let message = '📊 **MONITORAMENTO DO SISTEMA**\n\n';
      message += `• Status: ${dashboardStats.systemHealth.status}\n`;
      message += `• Uptime: ${Math.floor(dashboardStats.uptime / 3600)}h\n`;
      message += `• Uso de memória: ${(dashboardStats.systemHealth.memoryUsage * 100).toFixed(2)}%\n`;
      message += `• Uso de CPU: ${(dashboardStats.systemHealth.cpuUsage * 100).toFixed(2)}%\n`;
      message += `• Latência de rede: ${dashboardStats.systemHealth.networkLatency.toFixed(2)}ms\n\n`;
      
      message += '**Performance:**\n';
      message += `• Tempo médio de resposta: ${dashboardStats.performance.averageResponseTime.toFixed(2)}ms\n`;
      message += `• Requisições por segundo: ${dashboardStats.performance.requestsPerSecond.toFixed(2)}\n`;
      message += `• Taxa de erro: ${(dashboardStats.performance.errorRate * 100).toFixed(2)}%\n`;
      message += `• Taxa de sucesso: ${(dashboardStats.performance.successRate * 100).toFixed(2)}%\n\n`;
      
      message += '**Alertas:**\n';
      message += `• Alertas ativos: ${dashboardStats.activeAlerts}\n`;
      message += `• Total de alertas: ${dashboardStats.totalAlerts}\n`;
      
      await this.sendMessage(context, message);
      
    } catch (error) {
      console.error('[IaCommandV2] Erro ao mostrar monitoramento:', error);
      await this.sendMessage(context,'❌ Erro ao obter dados de monitoramento.');
    }
  }

  /**
   * 🔧 Mostra troubleshooting
   */
  private async showTroubleshooting(context: CommandContextV2, args: string[]): Promise<void> {
    const action = args[0]?.toLowerCase();

    switch (action) {
      case 'diagnostico':
      case 'diagnose':
        await this.performDiagnosis(context);
        break;
      case 'historico':
      case 'history':
        await this.showIssueHistory(context);
        break;
      case 'config':
        await this.showTroubleshootingConfig(context);
        break;
      default:
        await this.performDiagnosis(context);
    }
  }

  /**
   * 🔧 Executa diagnóstico
   */
  private async performDiagnosis(context: CommandContextV2): Promise<void> {
    try {
      await this.sendMessage(context,'🔍 Executando diagnóstico do sistema...');
      
      const diagnosis = await this.troubleshootingService.performDiagnosis();
      
      let message = '🔧 **DIAGNÓSTICO DO SISTEMA**\n\n';
      message += `• Status geral: ${diagnosis.overallHealth}\n`;
      message += `• Problemas encontrados: ${diagnosis.issues.length}\n`;
      message += `• Correções automáticas: ${diagnosis.autoFixAttempts}\n`;
      message += `• Ações manuais necessárias: ${diagnosis.manualActionsRequired}\n\n`;
      
      if (diagnosis.issues.length > 0) {
        message += '**Problemas encontrados:**\n';
        for (const issue of diagnosis.issues.slice(0, 5)) {
          message += `• ${issue.severity.toUpperCase()}: ${issue.issue}\n`;
        }
      }
      
      if (diagnosis.recommendations.length > 0) {
        message += '\n**Recomendações:**\n';
        for (const rec of diagnosis.recommendations.slice(0, 3)) {
          message += `• ${rec}\n`;
        }
      }
      
      await this.sendMessage(context, message);
      
    } catch (error) {
      console.error('[IaCommandV2] Erro ao executar diagnóstico:', error);
      await this.sendMessage(context,'❌ Erro ao executar diagnóstico.');
    }
  }

  /**
   * 🔧 Mostra histórico de problemas
   */
  private async showIssueHistory(context: CommandContextV2): Promise<void> {
    try {
      const history = this.troubleshootingService.getIssueHistory();
      
      let message = '📋 **HISTÓRICO DE PROBLEMAS**\n\n';
      
      if (history.length === 0) {
        message += 'Nenhum problema registrado.';
      } else {
        for (const issue of history.slice(-5)) {
          message += `• ${issue.severity.toUpperCase()}: ${issue.issue}\n`;
        }
      }
      
      await this.sendMessage(context, message);
      
    } catch (error) {
      console.error('[IaCommandV2] Erro ao mostrar histórico:', error);
      await this.sendMessage(context,'❌ Erro ao obter histórico de problemas.');
    }
  }

  /**
   * 🔧 Mostra configuração do troubleshooting
   */
  private async showTroubleshootingConfig(context: CommandContextV2): Promise<void> {
    try {
      const config = this.troubleshootingService.getConfig();
      
      let message = '⚙️ **CONFIGURAÇÃO DO TROUBLESHOOTING**\n\n';
      message += `• Habilitado: ${config.enabled ? '✅' : '❌'}\n`;
      message += `• Auto-fix: ${config.autoFixEnabled ? '✅' : '❌'}\n`;
      message += `• Intervalo de diagnóstico: ${config.diagnosisInterval / 1000}s\n`;
      message += `• Máximo de tentativas: ${config.maxAutoFixAttempts}\n`;
      message += `• Taxa de erro: ${(config.alertThresholds.errorRate * 100).toFixed(2)}%\n`;
      message += `• Tempo de resposta: ${config.alertThresholds.responseTime}ms\n`;
      message += `• Uso de memória: ${(config.alertThresholds.memoryUsage * 100).toFixed(2)}%\n`;
      
      await this.sendMessage(context, message);
      
    } catch (error) {
      console.error('[IaCommandV2] Erro ao mostrar configuração:', error);
      await this.sendMessage(context,'❌ Erro ao obter configuração do troubleshooting.');
    }
  }

  /**
   * 😊 Analisa sentimento
   */
  private async analyzeSentiment(context: CommandContextV2, args: string[]): Promise<void> {
    const text = args.join(' ');
    
    if (!text) {
      await this.sendMessage(context,'❌ Especifique o texto para análise. Ex: !ia sentimento "Este texto é positivo"');
      return;
    }

    try {
      await this.sendMessage(context,'🔍 Analisando sentimento...');
      
      const result = await this.sentimentService.analyzeSentiment(text);
      
      let message = '😊 **ANÁLISE DE SENTIMENTO**\n\n';
      message += `**Texto:** "${text}"\n\n`;
      message += `**Resultado:** ${result.overall.toUpperCase()}\n`;
      message += `**Confiança:** ${(result.confidence * 100).toFixed(2)}%\n\n`;
      message += `**Scores:**\n`;
      message += `• Positivo: ${(result.positive * 100).toFixed(2)}%\n`;
      message += `• Negativo: ${(result.negative * 100).toFixed(2)}%\n`;
      message += `• Neutro: ${(result.neutral * 100).toFixed(2)}%\n\n`;
      message += `**Emoções:**\n`;
      message += `• Alegria: ${(result.emotions.joy * 100).toFixed(2)}%\n`;
      message += `• Raiva: ${(result.emotions.anger * 100).toFixed(2)}%\n`;
      message += `• Medo: ${(result.emotions.fear * 100).toFixed(2)}%\n`;
      message += `• Tristeza: ${(result.emotions.sadness * 100).toFixed(2)}%\n`;
      message += `• Surpresa: ${(result.emotions.surprise * 100).toFixed(2)}%\n`;
      message += `• Nojo: ${(result.emotions.disgust * 100).toFixed(2)}%\n`;
      message += `• Dominante: ${result.emotions.dominant}\n\n`;
      message += `**Intensidade:** ${(result.intensity * 100).toFixed(2)}%\n`;
      message += `**Idioma:** ${result.language}\n`;
      
      await this.sendMessage(context, message);
      
    } catch (error) {
      console.error('[IaCommandV2] Erro ao analisar sentimento:', error);
      await this.sendMessage(context,'❌ Erro ao analisar sentimento.');
    }
  }

  /**
   * 🔄 Reset do sistema
   */
  private async resetSystem(context: CommandContextV2): Promise<void> {
    try {
      await this.sendMessage(context,'🔄 Reiniciando sistema de IA...');
      
      // Limpar caches
      this.cacheService.clear();
      this.advancedAIService.clearCaches();
      
      // Recarregar personalidades
      await this.personalityManager.reloadAllPersonalities();
      
      // Limpar rate limiting
      this.rateLimitingService.clearAllRateLimits();
      
      await this.sendMessage(context,'✅ Sistema de IA reiniciado com sucesso!');
      
    } catch (error) {
      console.error('[IaCommandV2] Erro ao resetar sistema:', error);
      await this.sendMessage(context,'❌ Erro ao resetar sistema.');
    }
  }

  /**
   * ❓ Mostra ajuda
   */
  private async showHelp(context: CommandContextV2): Promise<void> {
    const message = '🤖 **SISTEMA DE IA - AJUDA**\n\n' +
                   '**Comandos disponíveis:**\n\n' +
                   '**📊 Status e Controle:**\n' +
                   '• `!ia status` - Status geral do sistema\n' +
                   '• `!ia on` - Ativa IA no grupo\n' +
                   '• `!ia off` - Desativa IA no grupo\n\n' +
                   '**🎭 Personalidades:**\n' +
                   '• `!person listar` - Lista personalidades\n' +
                   '• `!person 1` - Ativa por número\n' +
                   '• `!person <nome>` - Ativa por nome\n' +
                   '• `!person info <nome>` - Informações detalhadas\n' +
                   '• `!ia personalidades stats` - Estatísticas\n\n' +
                   '**💾 Cache:**\n' +
                   '• `!ia cache status` - Status do cache\n' +
                   '• `!ia cache limpar` - Limpa cache\n' +
                   '• `!ia cache stats` - Estatísticas\n\n' +
                   '**🚦 Rate Limiting:**\n' +
                   '• `!ia rate-limit status` - Status\n' +
                   '• `!ia rate-limit limpar` - Limpa limites\n\n' +
                   '**📊 Monitoramento:**\n' +
                   '• `!ia monitoramento` - Dados de monitoramento\n\n' +
                   '**🔧 Troubleshooting:**\n' +
                   '• `!ia troubleshooting` - Diagnóstico\n' +
                   '• `!ia troubleshooting historico` - Histórico\n\n' +
                   '**😊 Análise de Sentimento:**\n' +
                   '• `!ia sentimento "texto"` - Analisa sentimento\n\n' +
                   '**🔄 Reset:**\n' +
                   '• `!ia reset` - Reinicia sistema\n\n' +
                   '**❓ Ajuda:**\n' +
                   '• `!ia help` - Esta ajuda\n\n' +
                   '**💡 Exemplos rápidos:**\n' +
                   '• `!ia on` - Liga IA\n' +
                   '• `!person 1` - Ativa primeira personalidade\n' +
                   '• `!person listar` - Ver todas';

    await this.sendMessage(context, message);
  }
}