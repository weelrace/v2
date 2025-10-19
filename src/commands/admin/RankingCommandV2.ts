import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { UserServiceV2 } from '@/services/v2/UserServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';

/**
 * 🏆 COMANDO RANKING - VERSÃO REFATORADA
 * 
 * Exibe o ranking dos membros mais ativos do grupo.
 * Sistema de classificação e competição entre membros.
 */
@injectable()
export class RankingCommandV2 extends BaseCommandV2 {
  // Propriedades obrigatórias da BaseCommandV2
  protected readonly name = 'ranking';
  protected readonly description = 'Mostra ranking de atividade';
  protected readonly usage = '!ranking 10 | !ranking';
  protected readonly category = 'admin';
  protected readonly permissions = { 
    level: 'admin' as const, 
    requiresGroup: true, 
    requiresUserAdmin: true, 
    requiresBotAdmin: true, 
    cooldown: 0 
  };

  private validationPipeline!: ValidationPipeline;

  protected readonly aliases = ['rank', 'ranking'];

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
    try {
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'ranking'
      });

      if (!validation.ok) {
        console.log(`❌ [RankingCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [RankingCommandV2] Validação centralizada aprovada');
      
      
      const { args, isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, 
          '❌ *Este comando só funciona em grupos!*'
        );
        return;
      }

      // Determinar quantidade de membros para exibir
      const qty = (args && args.length > 0) ? parseInt((args && args[0]) || '10') : 10;
      const maxQty = Math.min(qty, 20); // Máximo de 20 membros

      if (isNaN(qty) || qty < 1 || qty > 20) {
        await this.sendMessage(context, 
          '❌ *Quantidade inválida!*\n\n' +
          'Forneça um número entre 1 e 20.\n\n' +
          '📝 *Exemplos:*\n' +
          '• !ranking 10\n' +
      '• !ranking 5\n' +
          '• !ranking 20');
        return;
      }

      // Enviar reação de processamento
      await this.reactMessage(context, '🏆');

      // Gerar ranking com dados reais
      await this.generateRealRanking(context, maxQty);

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao gerar ranking');
    }
  }

  private async generateRealRanking(context: CommandContextV2, qty: number): Promise<void> {
    try {
      const { groupJid } = context;
      
      // Obter ranking real dos membros mais ativos
      const realRanking = await this.statsService.getRealTopActiveMembers(context.groupJid || context.chatId || '', qty);
      
      // Se não há dados reais, informar que não há dados suficientes
      if (realRanking.length === 0) {
        console.log('[RankingCommandV2] Nenhum dado real encontrado');
        await this.sendMessage(context, 
          '📊 *RANKING DOS MEMBROS MAIS ATIVOS*\n\n' +
          '❌ *Nenhum dado de atividade encontrado*\n\n' +
          '💡 *Dica:* Aguarde mais atividade no grupo para gerar o ranking.'
        );
        return;
      }

      let message = `🏆 *RANKING DOS MEMBROS MAIS ATIVOS*\n\n`;
      message += `📅 *Período:* Baseado em atividade total\n`;
      message += `🕒 *Atualizado:* ${new Date().toLocaleString('pt-BR')}\n`;
      message += `👥 *Total de membros analisados:* ${realRanking.length}\n\n`;

      message += `🥇 *TOP ${realRanking.length} RANKING:*\n\n`;
      
      const mentions: string[] = [];
      
      realRanking.forEach((member: any, index: any) => {
        const position = index + 1;
        const medal = position === 1 ? '🥇' : position === 2 ? '🥈' : position === 3 ? '🥉' : `${position}º`;
        const emoji = position === 1 ? '👑' : position <= 3 ? '⭐' : position <= 5 ? '🔥' : '📈';
        
        // Usar dados reais do MongoDB
        const messageCount = member.messageCount || 0;
        const activityScore = messageCount; // Pontuação baseada em mensagens
        const level = this.getMemberLevel(activityScore);
        
        // Extrair JID para menção
        const userJid = member.id || member._id;
        const userNumber = userJid ? userJid.split('@')[0] : 'Usuário';
        
        // ✅ CORREÇÃO: Usar nome do usuário se disponível, senão número
        const userName = member.pushName || member.name || userNumber;
        
        // Adicionar @nome na mensagem e JID completo nas menções
        message += `${medal} ${emoji} *@${userName}*\n`;
        message += `   🎯 Pontuação: ${activityScore}\n`;
        message += `   📊 Nível: ${level}\n`;
        message += `   💬 Mensagens: ${messageCount}\n`;
        message += `   ⏰ Última atividade: ${member.lastActivity ? new Date(member.lastActivity).toLocaleDateString('pt-BR') : 'N/A'}\n\n`;
        
        // Adicionar JID completo para menção
        if (userJid) {
          mentions.push(userJid);
        }
      });

      // Calcular estatísticas
      const totalMessages = realRanking.reduce((sum: any, member: any) => sum + (member.messageCount || 0), 0);
      const averageScore = realRanking.reduce((sum: any, member: any) => sum + (member.messageCount || 0), 0) / realRanking.length;

      message += `📊 *ESTATÍSTICAS DO RANKING:*\n`;
      message += `• Maior pontuação: ${realRanking[0]?.messageCount || 0} pontos\n`;
      message += `• Média de pontos: ${averageScore.toFixed(1)}\n`;
      message += `• Total de mensagens: ${totalMessages}\n\n`;

      message += `🎯 *SISTEMA DE PONTUAÇÃO:*\n`;
      message += `• Mensagem: 1 ponto\n`;
      message += `• Comando usado: 2 pontos\n`;
      message += `• Baseado em atividade real do grupo\n\n`;

      message += `🏅 *NÍVEIS DISPONÍVEIS:*\n`;
      message += `• 🥉 Bronze: 0-50 pontos\n`;
      message += `• 🥈 Prata: 51-150 pontos\n`;
      message += `• 🥇 Ouro: 151-300 pontos\n`;
      message += `• 💎 Diamante: 301+ pontos\n\n`;

      message += `💡 *Para subir no ranking:*\n`;
      message += `• Seja ativo no grupo\n`;
      message += `• Use comandos regularmente\n`;
      message += `• Interaja com outros membros`;

      // ✅ IMPLEMENTAÇÃO BASEADA NO SISTEMA DE BOAS-VINDAS
      // Usar a mesma lógica de marcação do WelcomeServiceV2
      
      // Enviar mensagem com menções usando a mesma lógica do sistema de boas-vindas
      await context.sock.sendMessage(context.groupJid || context.chatId || '', {
        text: message,
        mentions: mentions
      });

    } catch (error) {
      await this.handleError(context, error, 'Erro ao gerar ranking');
    }
  }

  private getMemberLevel(points: number): string {
    if (points >= 301) return '💎 Diamante';
    if (points >= 151) return '🥇 Ouro';
    if (points >= 51) return '🥈 Prata';
    return '🥉 Bronze';
  }

}
