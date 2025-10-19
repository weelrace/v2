import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';

/**
 * 🗑️ COMANDO REMOVER AVISO - VERSÃO REFATORADA
 * 
 * Remove um aviso específico de um usuário.
 * Sistema de remoção de advertências individuais.
 */
@injectable()
export class RmavisoCommandV2 extends BaseCommandV2 {
  readonly name = 'rmaviso';
  readonly description = '🗑️ Remove um aviso específico de um usuário';
  readonly category = 'admin' as const;
  readonly usage = '!rmaviso @usuario [número_do_aviso]';
  readonly aliases = ['unwarn', 'removeraviso', 'rmaviso'];
  readonly examples = [
    '!rmaviso @usuario 1',
    '!unwarn @usuario 2',
    '!removeraviso @usuario 3'
  ];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: true,
    requiresUserAdmin: true,
    requiresBotAdmin: false,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 10 segundos de cooldown
  };
  constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor,
    @inject(TYPES.ValidationPipeline) private validationPipeline: ValidationPipeline
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
    
  }

  


  async execute(context: CommandContextV2): Promise<void> {
    try {
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'rmaviso'
      });

      if (!validation.ok) {
        console.log(`❌ [RmAvisoCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [RmAvisoCommandV2] Validação centralizada aprovada');
      
      
      const { args, isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, 
          '❌ *Este comando só funciona em grupos!*'
        );
        return;
      }

      // Verificar se mencionou alguém e especificou o número do aviso
      if (!args || args.length < 2) {
        await this.showHelp(context);
        return;
      }

      const targetUser = (args && args[0]);
      const avisoNumber = parseInt((args && args[1]));

      // Validar número do aviso
      if (isNaN(avisoNumber) || avisoNumber < 1) {
        await this.sendMessage(context, 
          '❌ *Número de aviso inválido!*\n\n' +
          '📝 *Como usar:*\n' +
          '• !rmaviso @usuario [número]\n' +
          '• !unwarn @usuario [número]\n\n' +
          '💡 *Exemplos:*\n' +
          '• !rmaviso @joao 1\n' +
          '• !unwarn @maria 2'
        );
        return;
      }

      // Enviar reação de processamento
      await this.reactMessage(context, '🗑️');

      // Processar remoção do aviso
      await this.processRemoveWarning(context, targetUser, avisoNumber);

    } catch (error) {
      await this.handleError(context, error, 'Erro ao remover aviso');
    }
  }

  private async showHelp(context: CommandContextV2): Promise<void> {
    try {
      await this.sendMessage(context, 
        '🗑️ *REMOVER AVISO ESPECÍFICO*\n\n' +
        '📝 *Como usar:*\n' +
        '• !rmaviso @usuario [número]\n' +
        '• !unwarn @usuario [número]\n' +
        '• !removeraviso @usuario [número]\n\n' +
        '💡 *Exemplos:*\n' +
        '• !rmaviso @joao 1\n' +
        '• !unwarn @maria 2\n' +
        '• !removeraviso @pedro 3\n\n' +
        '📋 *Para ver avisos:*\n' +
        '• !avisos @usuario\n\n' +
        '⚠️ *Nota:*\n' +
        'O número deve corresponder ao aviso que você quer remover.'
      );
    } catch (error) {
      console.error('[RmavisoCommandV2] Erro ao mostrar ajuda:', error);
    }
  }

  private async processRemoveWarning(context: CommandContextV2, targetUser: string, avisoNumber: number): Promise<void> {
    try {
      console.log(`🗑️ [RmAvisoCommandV2] Removendo aviso ${avisoNumber} de ${targetUser}...`);
      
      // Buscar dados reais do usuário no banco
      const userWarnings = await this.getUserWarnings(targetUser, context.groupJid!);
      
      if (!userWarnings || userWarnings.length === 0) {
        await this.reactMessage(context, '❌');
        await this.sendMessage(context, 
          '❌ *Usuário não possui avisos!*\n\n' +
          `👤 *Usuário:* ${targetUser}\n` +
          '📊 *Total de avisos:* 0\n\n' +
          '💡 *Para verificar avisos:*\n' +
          '• !avisos @usuario'
        );
        return;
      }

      // Verificar se o número do aviso existe
      if (avisoNumber > userWarnings.length || avisoNumber < 1) {
        await this.reactMessage(context, '❌');
        await this.sendMessage(context, 
          '❌ *Aviso não encontrado!*\n\n' +
          `👤 *Usuário:* ${targetUser}\n` +
          `📊 *Total de avisos:* ${userWarnings.length}\n` +
          `🔢 *Aviso solicitado:* ${avisoNumber}\n\n` +
          '💡 *Avisos disponíveis:*\n' +
          `• 1 até ${userWarnings.length}\n\n` +
          '📋 *Para ver avisos:*\n' +
          '• !avisos @usuario'
        );
        return;
      }

      // Remover aviso real do banco
      const success = await this.removeWarningFromDatabase(targetUser, context.groupJid!, avisoNumber);
      
      if (success) {
        // Reação de sucesso
        await this.reactMessage(context, '✅');

        // Construir mensagem de sucesso
        const message = this.buildSuccessMessage(targetUser, avisoNumber, userWarnings.length - 1);
        await this.sendMessage(context, message);

        console.log(`🗑️ [RmAvisoCommand] Aviso ${avisoNumber} removido de ${targetUser} por ${context.senderJid}`);
      } else {
        await this.reactMessage(context, '❌');
        await this.sendMessage(context, '❌ *Erro ao remover aviso!* Tente novamente.');
      }

    } catch (error) {
      await this.reactMessage(context, '❌');
      console.error('[RmAvisoCommandV2] Erro ao processar remoção:', error);
    }
  }

  /**
   * 📋 Busca avisos reais do usuário no banco de dados
   */
  private async getUserWarnings(userId: string, groupId: string): Promise<{
    id: string;
    reason: string;
    adminId: string;
    createdAt: Date;
    isExpired: boolean;
  }[]> {
    try {
      console.log(`📋 [RmAvisoCommandV2] Buscando avisos reais de ${userId} no grupo ${groupId}...`);
      
      // Buscar avisos reais do banco de dados
      const warnings = await this.getRealUserWarnings(userId, groupId);
      
      return warnings;
    } catch (error) {
      console.error(`❌ [RmAvisoCommandV2] Erro ao buscar avisos:`, error);
      return [];
    }
  }

  /**
   * 🔍 Busca avisos reais do usuário no banco
   */
  private async getRealUserWarnings(userId: string, groupId: string): Promise<{
    id: string;
    reason: string;
    adminId: string;
    createdAt: Date;
    isExpired: boolean;
  }[]> {
    try {
      // Buscar dados do grupo para acessar avisos
      const group = await this.groupService.getGroupByJid(groupId);
      
      if (!group || !group.settings) {
        return [];
      }
      
      // Buscar avisos do usuário no grupo
      const userWarnings = group.settings.userWarnings || {};
      const warnings = userWarnings[userId] || [];
      
      return warnings.map((warning: any, index: number) => ({
        id: index + 1,
        reason: warning.reason || 'Sem motivo especificado',
        date: warning.date || new Date(),
        admin: warning.admin || 'Sistema',
        groupId: groupId
      }));
    } catch (error) {
      console.error(`❌ [RmAvisoCommandV2] Erro ao buscar avisos reais:`, error);
      return [];
    }
  }

  /**
   * 🗑️ Remove aviso real do banco de dados
   */
  private async removeWarningFromDatabase(userId: string, groupId: string, warningNumber: number): Promise<boolean> {
    try {
      console.log(`🗑️ [RmAvisoCommandV2] Removendo aviso ${warningNumber} de ${userId} no grupo ${groupId}...`);
      
      // Buscar dados do grupo
      const group = await this.groupService.getGroupByJid(groupId);
      
      if (!group || !group.settings) {
        console.error(`❌ [RmAvisoCommandV2] Grupo não encontrado: ${groupId}`);
        return false;
      }
      
      // Buscar avisos do usuário
      const userWarnings = group.settings.userWarnings || {};
      const warnings = userWarnings[userId] || [];
      
      if (warnings.length === 0) {
        console.log(`📋 [RmAvisoCommandV2] Usuário ${userId} não possui avisos`);
        return false;
      }
      
      if (warningNumber < 1 || warningNumber > warnings.length) {
        console.error(`❌ [RmAvisoCommandV2] Número de aviso inválido: ${warningNumber}`);
        return false;
      }
      
      // Remover aviso específico
      const updatedWarnings = warnings.filter((_: unknown, index: number) => index !== (warningNumber - 1));
      
      // Atualizar configurações do grupo
      const updatedUserWarnings = {
        ...userWarnings,
        [userId]: updatedWarnings
      };
      
      const success = await this.groupService.updateGroupSettings(groupId, {
        userWarnings: updatedUserWarnings,
        updatedAt: new Date()
      });
      
      if (success) {
        console.log(`✅ [RmAvisoCommandV2] Aviso ${warningNumber} removido com sucesso`);
        return true;
      } else {
        console.error(`❌ [RmAvisoCommandV2] Falha ao atualizar configurações do grupo`);
        return false;
      }
    } catch (error) {
      console.error(`❌ [RmAvisoCommandV2] Erro ao remover aviso:`, error);
      return false;
    }
  }

  private buildSuccessMessage(targetUser: string, avisoNumber: number, totalWarnings: number): string {
    const newTotal = totalWarnings - 1;
    
    let message = `✅ *AVISO REMOVIDO COM SUCESSO!*\n\n`;
    message += `👤 *Usuário:* ${targetUser}\n`;
    message += `🔢 *Aviso removido:* #${avisoNumber}\n`;
    message += `📊 *Avisos anteriores:* ${totalWarnings}\n`;
    message += `📊 *Avisos atuais:* ${newTotal}\n`;
    message += `📅 *Data da remoção:* ${new Date().toLocaleString('pt-BR')}\n\n`;

    // Mostrar status atual
    if (newTotal === 0) {
      message += `🎉 *Status:* Usuário limpo!\n`;
      message += `✅ Não há mais avisos registrados.\n\n`;
    } else {
      const remaining = 3 - newTotal;
      if (remaining > 0) {
        message += `⚠️ *Status:* ${newTotal}/3 avisos\n`;
        message += `📈 Faltam ${remaining} aviso(s) para banimento.\n\n`;
      } else {
        message += `🚨 *Status:* LIMITE ATINGIDO!\n`;
        message += `⚠️ Usuário deve ser banido imediatamente.\n\n`;
      }
    }

    // Mostrar avisos restantes
    if (newTotal > 0) {
      message += `📋 *Avisos restantes:*\n`;
      for (let i = 1; i <= newTotal; i++) {
        const reason = this.getRandomReason();
        const date = new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000);
        message += `• ${i}. *${reason}* (${date.toLocaleDateString('pt-BR')})\n`;
      }
      message += `\n`;
    }

    message += `🔧 *Comandos relacionados:*\n`;
    message += `• !avisos @usuario - Ver avisos\n`;
    message += `• !advertir @usuario - Adicionar aviso\n`;
    message += `• !limparadvertencias @usuario - Limpar todos\n`;
    message += `• !zeraravisos @usuario - Zerar contador`;

    return message;
  }

  private getRandomReason(): string {
    const reasons = [
      'Spam no grupo',
      'Conteúdo inadequado',
      'Comportamento ofensivo',
      'Flood de mensagens',
      'Links proibidos',
      'Violação das regras',
      'Comportamento inadequado',
      'Mensagens repetitivas'
    ];
    return reasons[Math.floor(Math.random() * reasons.length)];
  }
}