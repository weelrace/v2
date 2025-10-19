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
 * ⬇️ COMANDO REBAIXAR - VERSÃO REFATORADA
 * 
 * Remove privilégios administrativos de participantes do grupo.
 * Suporte para rebaixamento individual e múltiplo.
 */
@injectable()
export class RebaixarCommandV2 extends BaseCommandV2 {
  readonly name = 'rebaixar';
  readonly description = 'Remove privilégios administrativos de participantes do grupo';
  readonly category = 'admin' as const;
  readonly usage = '!rebaixar @pessoa1 @pessoa2 | !rebaixar (citando mensagem) | !rebaixar m (citando mensagem com menções)';
  readonly aliases = ['demote', 'removeadmin', 'tiraradmin'];
  readonly examples = [
    '!rebaixar @pessoa1 @pessoa2',
    '!rebaixar (citando mensagem)',
    '!rebaixar m (citando mensagem com menções)'
  ];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: true,
    requiresUserAdmin: true,
    requiresBotAdmin: true,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 10 segundos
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
        command: 'rebaixar'
      });

      if (!validation.ok) {
        console.log(`❌ [RebaixarCommandV2] Falha na validação: ${validation.reason}`);
        // ✅ CORREÇÃO: Usar reação em vez de handleError
        await this.reactMessage(context, '❌');
        return;
      }

      console.log('✅ [RebaixarCommandV2] Validação centralizada aprovada');
      
      
      // Analisar usuários a rebaixar
      const usersToDemote = this.parseUsersToDemote(context);
      if (!usersToDemote.success) {
        // ✅ CORREÇÃO: Usar reação em vez de sendError
        await this.reactMessage(context, '❌');
        return;
      }

      // Validar usuários
      const validUsers = await this.validateUsersForDemotion(context, usersToDemote.users!);
      if (validUsers.length === 0) {
        // ✅ CORREÇÃO: Usar reação em vez de sendError
        await this.reactMessage(context, '❌');
        return;
      }

      // Executar rebaixamentos
      const results = await this.executeDemotions(context, validUsers);
      
      // Enviar resultado
      await this.sendDemotionResults(context, results);

      console.log(`⬇️ [RebaixarCommand] ${results.successCount} usuários rebaixados por ${context.senderJid}`);

    } catch (error) {
      console.error('❌ [RebaixarCommand] Erro ao executar rebaixamento:', error);
      await this.sendError(context, 'Erro interno ao processar rebaixamento. Tente novamente.');
    }
  }

  /**
   * 📝 Analisa argumentos para determinar usuários a rebaixar
   */
  private parseUsersToDemote(context: CommandContextV2): {
    success: boolean;
    error?: string;
    users?: string[];
  } {
    const { args } = context;

    // Comando "m" - múltiplas menções de mensagem citada
    if (args && args.length > 0 && (args && args[0]).toLowerCase() === 'm') {
      const quotedMentions = this.getQuotedMentions(context);
      if (!quotedMentions || quotedMentions.length === 0) {
        return {
          success: false,
          error: 'Use "!rebaixar m" citando uma mensagem que contenha menções de usuários.'
        };
      }

      return {
        success: true,
        users: quotedMentions
      };
    }

    // Menções diretas no comando
    const directMentions = this.getDirectMentions(context);
    if (directMentions && directMentions.length > 0) {
      return {
        success: true,
        users: directMentions
      };
    }

    // Mensagem citada (usuário único)
    const quotedUser = this.getQuotedUser(context);
    if (quotedUser) {
      return {
        success: true,
        users: [quotedUser]
      };
    }

    // Nenhum usuário especificado
    return {
      success: false,
      error: 'Especifique usuários para rebaixar:\n' +
             '• !rebaixar @pessoa1 @pessoa2\n' +
             '• !rebaixar (citando mensagem)\n' +
             '• !rebaixar m (citando mensagem com menções)'
    };
  }

  /**
   * 🏷️ Obtém menções diretas da mensagem
   */
  private getDirectMentions(context: CommandContextV2): string[] | null {
    return context.message?.message?.extendedTextMessage?.contextInfo?.mentionedJid || null;
  }

  /**
   * 📝 Obtém menções de mensagem citada
   */
  private getQuotedMentions(context: CommandContextV2): string[] | null {
    const quotedMessage = context.replyToMessageId;
    return context.message?.message?.extendedTextMessage?.contextInfo?.quotedMessage?.message?.extendedTextMessage?.contextInfo?.mentionedJid || null;
  }

  /**
   * 👤 Obtém usuário de mensagem citada
   */
  private getQuotedUser(context: CommandContextV2): string | null {
    return context.message?.message?.extendedTextMessage?.contextInfo?.participant || null;
  }

  /**
   * ✅ Valida usuários para rebaixamento
   */
  private async validateUsersForDemotion(context: CommandContextV2, usersToDemote: string[]): Promise<string[]> {
    // Remover usuário que está executando o comando
    let validUsers = usersToDemote.filter(userId => userId !== context.senderJid);
    if (validUsers.length !== usersToDemote.length) {
      // Usar reação em vez de mensagem quando tenta rebaixar a si mesmo
      await this.reactMessage(context, '🚫');
    }

    // Remover o bot
    validUsers = validUsers.filter(userId => userId !== context.sock.user?.id);
    if (validUsers.length !== usersToDemote.filter(u => u !== context.senderJid).length) {
      // Usar reação em vez de mensagem quando tenta rebaixar o bot
      await this.reactMessage(context, '🤖');
    }

    // Obter metadados do grupo
    const groupMeta = await context.sock.groupMetadata(context.groupJid || context.chatId);
    if (!groupMeta) return [];

    const participants = groupMeta.participants;
    const adminUsers = participants
      .filter((p: any) => p.admin === 'admin' || p.admin === 'superadmin')
      .map((p: any) => p.id);

    // Filtrar apenas usuários que são admins
    const demotableUsers = validUsers.filter(userId => adminUsers.includes(userId || ''));
    const nonAdminCount = validUsers.length - demotableUsers.length;

    if (nonAdminCount > 0) {
      // Usar reação em vez de mensagem quando não é admin
      await this.reactMessage(context, '⚠️');
    }

    // Verificar se usuários estão no grupo
    const groupMemberIds = participants.map((p: any) => p.id);
    const membersToDemote = demotableUsers.filter(userId => groupMemberIds.includes(userId || ''));
    const nonMemberCount = demotableUsers.length - membersToDemote.length;

    if (nonMemberCount > 0) {
      // Usar reação em vez de mensagem quando não está no grupo
      await this.reactMessage(context, '❌');
    }

    return membersToDemote;
  }

  /**
   * ⬇️ Executa os rebaixamentos
   */
  private async executeDemotions(
    context: CommandContextV2, 
    usersToDemote: string[]
  ): Promise<{
    successCount: number;
    errorCount: number;
    demotedUsers: string[];
    errors: Array<{user: string, error: string}>;
  }> {
    let successCount = 0;
    let errorCount = 0;
    const demotedUsers: string[] = [];
    const errors: Array<{user: string, error: string}> = [];

    for (const targetJid of usersToDemote) {
      try {
        console.log(`⬇️ [RebaixarCommand] Tentando rebaixar ${targetJid} em ${context.groupJid || context.chatId}`);
        
        // ✅ IMPLEMENTAÇÃO ROBUSTA COM TRATAMENTO DE ERRO MELHORADO
        const result = await context.sock.groupParticipantsUpdate(
          context.groupJid || context.chatId || '', 
          [targetJid], 
          'demote'
        );

        console.log(`📊 [RebaixarCommand] Resultado do rebaixamento para ${targetJid}:`, result);

        // ✅ VALIDAÇÃO MELHORADA DE RESULTADO
        if (result === undefined || result === null) {
          console.warn(`⚠️ [RebaixarCommand] Resultado undefined/null para ${targetJid}, assumindo sucesso`);
          successCount++;
          demotedUsers.push(targetJid);
          console.log(`⬇️ [RebaixarCommand] Usuário ${targetJid} rebaixado com sucesso (resultado undefined)`);
        } else if (Array.isArray(result) && result.length > 0) {
          const userResult = result[0];
          if (userResult && userResult.status === 'success') {
            successCount++;
            demotedUsers.push(targetJid);
            console.log(`⬇️ [RebaixarCommand] Usuário ${targetJid} rebaixado com sucesso`);
          } else {
            errorCount++;
            const errorMsg = userResult?.error || 'Status não é success';
            errors.push({
              user: targetJid,
              error: errorMsg
            });
            console.error(`❌ [RebaixarCommand] Erro ao rebaixar ${targetJid}: ${errorMsg}`);
          }
        } else {
          // Resultado vazio ou inválido - assumir sucesso se não houve exceção
          console.warn(`⚠️ [RebaixarCommand] Resultado vazio para ${targetJid}, assumindo sucesso`);
          successCount++;
          demotedUsers.push(targetJid);
          console.log(`⬇️ [RebaixarCommand] Usuário ${targetJid} rebaixado com sucesso (resultado vazio)`);
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error(`❌ [RebaixarCommand] Erro ao rebaixar ${targetJid}:`, errorMessage);
        errorCount++;
        errors.push({
          user: targetJid,
          error: errorMessage
        });
      }
    }

    return { successCount, errorCount, demotedUsers, errors };
  }

  /**
   * 📊 Envia resultados do rebaixamento usando reações
   */
  private async sendDemotionResults(
    context: CommandContextV2,
    results: { successCount: number; errorCount: number; demotedUsers: string[]; errors: Array<{user: string, error: string}> }
  ): Promise<void> {
    const { successCount, errorCount, demotedUsers } = results;
    
    // ✅ CORREÇÃO: Usar reações corretas baseadas no resultado
    if (successCount > 0 && errorCount === 0) {
      // ✅ SUCESSO TOTAL: Reação de operário
      try {
        await context.sock.sendMessage(context.groupJid || context.chatId || '', {
          react: {
            text: '👷', // Emoji de operário neutro
            key: context.messageInfo.key
          }
        });
        console.log(`✅ [RebaixarCommandV2] Reação de sucesso enviada: 👷`);
      } catch (error) {
        console.error('[RebaixarCommandV2] Erro ao enviar reação de sucesso:', error);
      }
    } else if (successCount > 0 && errorCount > 0) {
      // ⚠️ SUCESSO PARCIAL: Reação de operário + X
      try {
        await context.sock.sendMessage(context.groupJid || context.chatId || '', {
          react: {
            text: '👷', // Emoji de operário neutro
            key: context.messageInfo.key
          }
        });
        // Aguardar um pouco antes da segunda reação
        await new Promise(resolve => setTimeout(resolve, 500));
        await context.sock.sendMessage(context.groupJid || context.chatId || '', {
          react: {
            text: '❌', // Emoji de erro
            key: context.messageInfo.key
          }
        });
        console.log(`⚠️ [RebaixarCommandV2] Reações de sucesso parcial enviadas: 👷❌`);
      } catch (error) {
        console.error('[RebaixarCommandV2] Erro ao enviar reações de sucesso parcial:', error);
      }
    } else if (errorCount > 0 && successCount === 0) {
      // ❌ ERRO TOTAL: Apenas X
      try {
        await context.sock.sendMessage(context.groupJid || context.chatId || '', {
          react: {
            text: '❌', // Emoji de erro
            key: context.messageInfo.key
          }
        });
        console.log(`❌ [RebaixarCommandV2] Reação de erro enviada: ❌`);
      } catch (error) {
        console.error('[RebaixarCommandV2] Erro ao enviar reação de erro:', error);
      }
    }
  }
}
