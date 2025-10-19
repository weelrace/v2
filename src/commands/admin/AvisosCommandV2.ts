import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { UserServiceV2 } from '@/services/v2/UserServiceV2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { TYPES } from '@/config/container-v2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { WarningServiceV2 } from '@/services/v2/WarningServiceV2';
import { injectable, inject } from 'inversify';

/**
 * 📋 COMANDO AVISOS - VERSÃO REFATORADA
 * 
 * Mostra os avisos/advertências de um membro do grupo.
 * Sistema de consulta de histórico de advertências.
 */
@injectable()
export class AvisosCommandV2 extends BaseCommandV2 {
  // Propriedades obrigatórias da BaseCommandV2
  protected readonly name = 'avisos';
  protected readonly description = 'Lista advertências de usuários';
  protected readonly usage = '!avisos @usuario | !avisos';
  protected readonly category = 'admin';
  protected readonly permissions = { 
    level: 'admin' as const, 
    requiresGroup: true, 
    requiresUserAdmin: true, 
    requiresBotAdmin: true, 
    cooldown: 0 
  };
  protected readonly aliases = ['warnings', 'avisos'];

  // Serviços adicionais
  private warningServiceV2: WarningServiceV2;
  private validationPipeline!: ValidationPipeline;

  constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor,
    @inject(TYPES.WarningServiceV2) warningServiceV2: WarningServiceV2
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
    this.warningServiceV2 = warningServiceV2;
  }

  async execute(context: CommandContextV2): Promise<void> {
    try {
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'avisos'
      });

      if (!validation.ok) {
        console.log(`❌ [AvisosCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [AvisosCommandV2] Validação centralizada aprovada');
      
      
      const { args, isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, 
          '❌ *Este comando só funciona em grupos!*'
        );
        return;
      }

      // Verificar se mencionou alguém
      if (!args || args.length === 0) {
        await this.showHelp(context);
        return;
      }

      const targetUser = (args && args[0]);

      // Enviar reação de processamento
      await this.reactMessage(context, '📋');

      // Processar consulta
      await this.processWarningsQuery(context, targetUser);

    } catch (error) {
      await this.handleError(context, error, 'Erro ao consultar avisos');
    }
  }

  private async showHelp(context: CommandContextV2): Promise<void> {
    try {
      await this.sendMessage(context, 
        '❌ *Uso incorreto!*\n\n' +
        '📝 *Como usar:*\n' +
        '• !avisos @usuario\n' +
        '• !warnings @usuario\n\n' +
        '💡 *Exemplos:*\n' +
        '• !avisos @João\n' +
        '• !warnings @Maria\n\n' +
        '⚠️ *Atenção:*\n' +
        '• Apenas admins podem usar este comando\n' +
      '• Mostra histórico completo de advertências\n' +
        '• Inclui motivos e datas das advertências');
    } catch (error) {
      await this.handleError(context, error, 'Erro ao exibir ajuda');
    }
  }

  private async processWarningsQuery(context: CommandContextV2, targetUser: string): Promise<void> {
    try {
      const { groupJid } = context;
      
      // Obter advertências reais do banco de dados
      const warningData = await this.warningServiceV2.getUserWarnings(
        groupJid || '',
        targetUser
      );
      
      // Construir mensagem com dados reais
      const message = this.buildWarningsMessage(targetUser, warningData);
      
      // Enviar mensagem
      await this.sendMessage(context, message);
      
      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.reactMessage(context, '❌');
      console.error('[AvisosCommandV2] Erro ao processar consulta de avisos:', error);
    }
  }

  private getMockWarningsData() {
    const hasWarnings = Math.random() > 0.3; // 70% chance de ter advertências
    
    if (!hasWarnings) {
      return {
        totalWarnings: 0,
        warnings: [],
        lastWarning: null,
        riskLevel: 'low'
      };
    }

    const totalWarnings = Math.floor(Math.random() * 3) + 1; // 1-3 advertências
    const warnings = [];

    for (let i = 0; i < totalWarnings; i++) {
      const daysAgo = Math.floor(Math.random() * 60) + 1; // 1-60 dias atrás
      const date = new Date();
      date.setDate(date.getDate() - daysAgo);

      warnings.push({
        id: i + 1,
        reason: this.getRandomReason(),
        admin: `Admin${i + 1}`,
        date: date,
        daysAgo: daysAgo
      });
    }

    // Ordenar por data (mais recente primeiro)
    warnings.sort((a, b) => b.date.getTime() - a.date.getTime());

    return {
      totalWarnings,
      warnings,
      lastWarning: warnings[0]?.date || null,
      riskLevel: totalWarnings >= 3 ? 'high' : totalWarnings >= 2 ? 'medium' : 'low'
    };
  }

  private getRandomReason(): string {
    const reasons = [
      'Spam no grupo',
      'Comportamento inadequado',
      'Envio de conteúdo impróprio',
      'Desrespeito aos membros',
      'Uso excessivo de comandos',
      'Violação das regras do grupo',
      'Comportamento ofensivo',
      'Flood de mensagens'
    ];
    return reasons[Math.floor(Math.random() * reasons.length)];
  }

  private buildWarningsMessage(targetUser: string, data: any): string {
    let message = `📋 *HISTÓRICO DE AVISOS*\n\n`;
    message += `👤 *Usuário:* ${targetUser}\n`;
    message += `📊 *Total de advertências:* ${data.totalCount}/3\n\n`;

    if (data.totalCount === 0) {
      message += `✅ *Usuário limpo!*\n`;
      message += `Não há advertências registradas.\n\n`;
      message += `🎉 *Status:* Usuário em dia com as regras`;
    } else {
      // Mostrar nível de risco
      const riskEmoji = data.riskLevel === 'high' ? '🚨' : data.riskLevel === 'medium' ? '⚠️' : 'ℹ️';
      const riskText = data.riskLevel === 'high' ? 'ALTO RISCO' : data.riskLevel === 'medium' ? 'RISCO MÉDIO' : 'BAIXO RISCO';
      
      message += `${riskEmoji} *Nível de risco:* ${riskText}\n\n`;

      // Mostrar advertências
      message += `📜 *ADVERTÊNCIAS REGISTRADAS:*\n`;
      data.warnings.forEach((warning: any, index: number) => {
        const daysAgo = Math.floor((Date.now() - new Date(warning.createdAt).getTime()) / (1000 * 60 * 60 * 24));
        message += `\n${index + 1}. *${warning.reason}*\n`;
        message += `   👑 Admin: ${warning.adminId}\n`;
        message += `   📅 Data: ${new Date(warning.createdAt).toLocaleDateString('pt-BR')}\n`;
        message += `   ⏰ Há ${daysAgo} dias`;
        message += `   🔢 Advertência #${warning.warningNumber}`;
      });

      // Mostrar informações adicionais
      const remaining = 3 - data.totalCount;
      if (remaining > 0) {
        message += `\n\n⚠️ *Atenção:*\n`;
        message += `Faltam ${remaining} advertência(s) para banimento automático.\n`;
        message += `⏰ *Tempo restante:* 2 meses para expirar advertências`;
      } else {
        message += `\n\n🚨 *LIMITE ATINGIDO!*\n`;
        message += `Usuário deve ser banido imediatamente.\n`;
        message += `⏰ *Tempo restante:* 2 meses para expirar advertências`;
      }
    }

    message += `\n\n🔧 *Comandos relacionados:*\n`;
    message += `• !adv @usuario [motivo] - Advertir\n`;
    message += `• !limparadvertencias @usuario - Limpar avisos`;

    return message;
  }
}
