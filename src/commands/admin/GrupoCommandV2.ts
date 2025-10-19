import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { UserServiceV2 } from '@/services/v2/UserServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';

/**
 * 📊 COMANDO GRUPO - VERSÃO REFATORADA
 * 
 * Estatísticas detalhadas do grupo.
 * Análise completa de membros e atividades.
 */
@injectable()
export class GrupoCommandV2 extends BaseCommandV2 {
  // Propriedades obrigatórias da BaseCommandV2
  protected readonly name = 'grupo';
  protected readonly description = 'Gerencia configurações do grupo';
  protected readonly usage = '!grupo info | !grupo config';
  protected readonly category = 'admin';
  protected readonly permissions = { 
    level: 'admin' as const, 
    requiresGroup: true, 
    requiresUserAdmin: true, 
    requiresBotAdmin: true, 
    cooldown: 0 
  };

  private validationPipeline!: ValidationPipeline;

  protected readonly aliases = ['group', 'grupo'];

  constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor,
    @inject(TYPES.ValidationPipeline) validationPipeline: ValidationPipeline
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
    this.validationPipeline = validationPipeline;
  }

  async execute(context: CommandContextV2): Promise<void> {
    const startTime = Date.now();
    let success = true;
    try {
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'grupo'
      });

      if (!validation.ok) {
        console.log(`❌ [GrupoCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [GrupoCommandV2] Validação centralizada aprovada');
      
      
      const { args, isGroup, groupJid } = context;

      if (!isGroup) {
        await this.sendMessage(context, 
          '❌ *Este comando só funciona em grupos!*'
        );
        success = false;
        return;
      }

      const action = (args && args[0])?.toLowerCase() || 'geral';

      // Enviar reação de processamento
      await this.reactMessage(context, '📊');

      switch (action) {
        case 'detalhes':
          await this.showGroupDetails(context);
          break;
        case 'membros':
          await this.showMemberStats(context);
          break;
        case 'atividade':
          await this.showActivityStats(context);
          break;
        default:
          await this.showGeneralStats(context);
          break;
      }

    } catch (error) {
      await this.handleError(context, error, 'Erro ao analisar estatísticas do grupo');
    }
  }

  private async showGeneralStats(context: CommandContextV2): Promise<void> {
    let success = true;
    const startTime = Date.now();
    
    try {
      const { sock, groupJid } = context;
      
      // Obter informações do grupo usando GroupServiceV2
      const groupInfo = await this.groupService.getGroup(groupJid || '');
      
      if (!groupInfo) {
        await this.sendMessage(context, 
          "❌ *Erro ao obter informações do grupo*\n\n" +
          "Tente novamente em alguns instantes."
        );
        return;
      }

      // Obter estatísticas do grupo usando StatsServiceV2
      const groupStats = await this.statsService.getGroupAggregatedStats(groupJid || '');
      
      // Obter contagem de mensagens usando MessageServiceV2
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      
      const messagesToday = await this.messageService.getMessagesByGroup(groupJid || '', 1000);
      const todayMessages = messagesToday.filter((msg: any) => 
        msg.timestamp >= today && msg.timestamp < tomorrow
      ).length;

      await this.sendMessage(context, 
        "📊 *ESTATÍSTICAS DO GRUPO*\n\n" +
        "🏷️ *Informações básicas:*\n" +
        `• Nome: ${groupInfo.name}\n` +
        `• Criado: ${groupInfo.createdAtPlatform?.toLocaleDateString('pt-BR') || 'N/A'}\n` +
        `• Tipo: Grupo do WhatsApp\n` +
        `• Status: ${groupInfo.isActive ? '✅ Ativo' : '❌ Inativo'}\n\n` +
        "👥 *Membros:*\n" +
        `• Total: ${groupInfo.participantCount} membros\n` +
        `• Administradores: ${groupInfo.admins?.length || 0}\n` +
        `• Membros comuns: ${groupInfo.participantCount - (groupInfo.admins?.length || 0)}\n\n` +
        "💬 *Atividade:*\n" +
        `• Mensagens hoje: ${todayMessages}\n` +
        `• Total de mensagens: ${groupStats?.totalMessagesSent || 0}\n` +
        `• Mídias enviadas: ${groupStats?.totalMediaSent || 0}\n` +
        `• Reações: ${groupStats?.totalReactionsGiven || 0}\n\n` +
        "⚙️ *Comandos:*\n" +
        `• Total executados: ${groupStats?.totalCommandsUsed || 0}\n` +
        `• Taxa de sucesso: ${groupStats?.successRate || 0}%\n\n` +
        "🔧 *Comandos disponíveis:*\n" +
        "• !grupo detalhes - Informações detalhadas\n" +
        "• !grupo membros - Estatísticas de membros\n" +
        "• !grupo atividade - Análise de atividade"
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      success = false;
      await this.handleError(context, error, 'Erro ao obter estatísticas gerais');
    } finally {
          // Salvar analytics do comando usando estrutura otimizada
          const executionTime = Date.now() - startTime;
          // Analytics serão salvos automaticamente pelos serviços V2
    }
  }

  private async showGroupDetails(context: CommandContextV2): Promise<void> {
    try {
      const { groupJid } = context;
      
      // Obter informações detalhadas do grupo
      const groupInfo = await this.groupService.getGroup(groupJid || '');
      const groupStats = await this.statsService.getGroupAggregatedStats(groupJid || '');
      
      if (!groupInfo) {
        await this.sendMessage(context, "❌ Erro ao obter informações do grupo");
        return;
      }

      await this.sendMessage(context, 
        "📊 *DETALHES DO GRUPO*\n\n" +
        "🏷️ *Informações completas:*\n" +
        `• Nome: ${groupInfo.name}\n` +
        `• Descrição: ${groupInfo.description || 'Sem descrição'}\n` +
        `• Criado: ${groupInfo.createdAtPlatform?.toLocaleString('pt-BR') || 'N/A'}\n` +
        `• Criador: ${groupInfo.owner}\n` +
        `• Tipo: Grupo do WhatsApp\n` +
        `• Status: ${groupInfo.isActive ? '✅ Ativo' : '❌ Inativo'}\n\n` +
        "⚙️ *Configurações:*\n" +
        `• Participantes: ${groupInfo.participantCount}\n` +
        `• Administradores: ${groupInfo.admins?.length || 0}\n` +
        `• Configurações: ${Object.keys(groupInfo.settings || {}).length} definidas\n\n` +
        "📈 *Estatísticas:*\n" +
        `• Total de mensagens: ${groupStats?.totalMessagesSent || 0}\n` +
        `• Mídias enviadas: ${groupStats?.totalMediaSent || 0}\n` +
        `• Comandos executados: ${groupStats?.totalCommandsUsed || 0}\n` +
        `• Reações dadas: ${groupStats?.totalReactionsGiven || 0}\n\n` +
        "🎯 *Engajamento:*\n" +
        `• Usuários únicos: ${groupStats?.uniqueUsersCount || 0}\n` +
        `• Dias ativos: ${groupStats?.activeDays || 0}\n` +
        `• Primeira atividade: ${groupStats?.firstActivity?.toLocaleDateString('pt-BR') || 'N/A'}\n` +
        `• Última atividade: ${groupStats?.lastActivity?.toLocaleDateString('pt-BR') || 'N/A'}`
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao obter detalhes do grupo');
    }
  }

  private async showMemberStats(context: CommandContextV2): Promise<void> {
    try {
      const { groupJid } = context;
      
      // 🔧 CORREÇÃO: Obter dados reais do grupo
      const groupInfo = await this.groupService.getGroup(groupJid || '');
      const groupStats = await this.statsService.getGroupAggregatedStats(groupJid || '');
      
      if (!groupInfo) {
        await this.sendMessage(context, "❌ Erro ao obter informações do grupo");
        return;
      }

      // 🔧 CORREÇÃO: Obter ranking real dos membros mais ativos
      const topMembers = await this.statsService.getRealTopActiveMembers(groupJid || '', 5);
      
      // 🔧 CORREÇÃO: Calcular estatísticas reais
      const totalMembers = groupInfo.participantCount || 0;
      const adminsCount = groupInfo.admins?.length || 0;
      const regularMembers = totalMembers - adminsCount;
      const adminPercentage = totalMembers > 0 ? ((adminsCount / totalMembers) * 100).toFixed(1) : '0';
      const regularPercentage = totalMembers > 0 ? ((regularMembers / totalMembers) * 100).toFixed(1) : '0';

      let message = "👥 *ESTATÍSTICAS DE MEMBROS*\n\n";
      message += "📊 *Distribuição:*\n";
      message += `• Total: ${totalMembers} membros\n`;
      message += `• Administradores: ${adminsCount} (${adminPercentage}%)\n`;
      message += `• Membros comuns: ${regularMembers} (${regularPercentage}%)\n\n`;

      // 🔧 CORREÇÃO: Estatísticas de atividade baseadas em dados reais
      if (groupStats) {
        const activeMembers = groupStats.uniqueUsersCount || 0;
        const activePercentage = totalMembers > 0 ? ((activeMembers / totalMembers) * 100).toFixed(1) : '0';
        
        message += "📈 *Atividade:*\n";
        message += `• Membros ativos: ${activeMembers} (${activePercentage}%)\n`;
        message += `• Total de mensagens: ${groupStats.totalMessagesSent || 0}\n`;
        message += `• Média por membro: ${totalMembers > 0 ? Math.floor((groupStats.totalMessagesSent || 0) / totalMembers) : 0}\n\n`;
      }

      // 🔧 CORREÇÃO: Top 5 baseado em dados reais
      if (topMembers.length > 0) {
        message += "🏆 *Top 5 mais ativos:*\n";
        topMembers.forEach((member: any, index: number) => {
          const position = index + 1;
          const userName = member.pushName || member.name || member.id?.split('@')[0] || 'Usuário';
          const messageCount = member.messageCount || 0;
          message += `${position}. @${userName} - ${messageCount} mensagens\n`;
        });
        message += "\n";
      } else {
        message += "🏆 *Top 5 mais ativos:*\n";
        message += "• Dados insuficientes para gerar ranking\n\n";
      }

      message += `📅 *Informações:*\n`;
      message += `• Última atualização: ${new Date().toLocaleString('pt-BR')}\n`;
      message += `• Dados baseados em atividade real do grupo`;

      await this.sendMessage(context, message);

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao obter estatísticas de membros');
    }
  }

  private async showActivityStats(context: CommandContextV2): Promise<void> {
    try {
      const { groupJid } = context;
      
      // 🔧 CORREÇÃO: Obter dados reais de atividade
      const groupStats = await this.statsService.getGroupAggregatedStats(groupJid || '');
      
      // 🔧 CORREÇÃO: Obter mensagens de hoje e ontem
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      
      const messagesToday = await this.messageService.getMessagesInPeriod(groupJid || '', today, tomorrow);
      const messagesYesterday = await this.messageService.getMessagesInPeriod(groupJid || '', yesterday, today);
      
      // 🔧 CORREÇÃO: Calcular médias reais
      const totalMessages = groupStats?.totalMessagesSent || 0;
      const groupCreated = groupStats?.firstActivity || new Date();
      const daysActive = Math.max(1, Math.floor((Date.now() - groupCreated.getTime()) / (1000 * 60 * 60 * 24)));
      const dailyAverage = Math.floor(totalMessages / daysActive);
      
      let message = "💬 *ANÁLISE DE ATIVIDADE*\n\n";
      message += "📊 *Atividade geral:*\n";
      message += `• Mensagens hoje: ${messagesToday.length}\n`;
      message += `• Mensagens ontem: ${messagesYesterday.length}\n`;
      message += `• Total de mensagens: ${totalMessages}\n`;
      message += `• Média diária: ${dailyAverage}\n\n`;

      // 🔧 CORREÇÃO: Estatísticas de comandos reais
      if (groupStats) {
        message += "⚙️ *Comandos:*\n";
        message += `• Total executados: ${groupStats.totalCommandsUsed || 0}\n`;
        message += `• Taxa de sucesso: ${groupStats.successRate || 0}%\n`;
        message += `• Usuários únicos: ${groupStats.uniqueUsersCount || 0}\n\n`;
      }

      // 🔧 CORREÇÃO: Estatísticas de mídia reais
      if (groupStats) {
        message += "🎬 *Mídia:*\n";
        message += `• Total enviada: ${groupStats.totalMediaSent || 0}\n`;
        message += `• Reações dadas: ${groupStats.totalReactionsGiven || 0}\n`;
        
        const mediaPercentage = totalMessages > 0 ? (((groupStats.totalMediaSent || 0) / totalMessages) * 100).toFixed(1) : '0';
        message += `• Percentual de mídia: ${mediaPercentage}%\n\n`;
      }

      message += "📈 *Período analisado:*\n";
      message += `• Dias ativos: ${daysActive}\n`;
      message += `• Primeira atividade: ${groupCreated.toLocaleDateString('pt-BR')}\n`;
      message += `• Última atividade: ${(groupStats?.lastActivity || new Date()).toLocaleDateString('pt-BR')}\n\n`;

      message += "🎯 *Informações:*\n";
      message += `• Dados baseados em atividade real\n`;
      message += `• Atualizado: ${new Date().toLocaleString('pt-BR')}`;

      await this.sendMessage(context, message);

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao obter estatísticas de atividade');
    }
  }
}
