import { BaseCommandV2, CommandContextV2 } from '@/core/v2/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { UserServiceV2 } from '@/services/v2/UserServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';

/**
 * 👑 COMANDO PROMOVER - VERSÃO REFATORADA
 * 
 * Promove participantes a administradores do grupo.
 * Suporte para promoção individual, múltipla e com diferentes níveis.
 */
@injectable()
export class PromoverCommandV2 extends BaseCommandV2 {
  readonly name = 'promover';
  readonly description = 'Promove participantes a administradores do grupo';
  readonly category = 'admin' as const;
  readonly usage = '!promover @pessoa1 @pessoa2 | !promover (citando mensagem) | !promover m (citando mensagem com menções)';
  readonly aliases = ['promote', 'admin', 'daradmin'];
  readonly examples = [
    '!promover @pessoa1 @pessoa2',
    '!promover (citando mensagem)',
    '!promover m (citando mensagem com menções)'
  ];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: true,
    requiresUserAdmin: true,
    requiresBotAdmin: true,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 10 segundos
  };
  constructor(
    @inject(TYPES.UserServiceV2) userService: UserServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor,
    @inject(TYPES.ValidationPipeline) validationPipeline: ValidationPipeline
  ) {
    super('promover', ['promote', 'admin', 'daradmin'], 'Promove participantes a administradores do grupo', userService, messageService, commandLogService, statsService, performanceMonitor);
    this.validationPipeline = validationPipeline;
  }

  private validationPipeline: ValidationPipeline;


  async execute(context: CommandContextV2): Promise<void> {
    try {
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'promover'
      });

      if (!validation.ok) {
        console.log(`❌ [PromoverCommandV2] Falha na validação: ${validation.reason}`);
        // ✅ CORREÇÃO: Usar reação em vez de handleError
        await this.reactMessage(context, '❌');
        return;
      }

      console.log('✅ [PromoverCommandV2] Validação centralizada aprovada');
      
      
      // Analisar usuários a promover
      const usersToPromote = this.parseUsersToPromote(context);
      if (!usersToPromote.success) {
        // ✅ CORREÇÃO: Usar reação em vez de mensagem
        await this.reactMessage(context, '❌');
        return;
      }

      // Validar usuários
      const validUsers = await this.validateUsersForPromotion(context, usersToPromote.users!);
      if (validUsers.length === 0) {
        // ✅ CORREÇÃO: Usar reação em vez de mensagem
        await this.reactMessage(context, '❌');
        return;
      }

      // Executar promoções
      const results = await this.executePromotions(context, validUsers);
      
      // Enviar resultado
      await this.sendPromotionResults(context, results);

      console.log(`👑 [PromoverCommand] ${results.successCount} usuários promovidos por ${context.senderJid}`);

    } catch (error) {
      console.error('❌ [PromoverCommand] Erro ao executar promoção:', error);
      await this.sendMessage(context, '❌ Erro interno ao processar promoção. Tente novamente.');
    }
  }

  /**
   * 📝 Analisa argumentos para determinar usuários a promover
   */
  private parseUsersToPromote(context: CommandContextV2): {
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
          error: 'Use "!promover m" citando uma mensagem que contenha menções de usuários.'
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
      error: 'Especifique usuários para promover:\n' +
             '• !promover @pessoa1 @pessoa2\n' +
             '• !promover (citando mensagem)\n' +
             '• !promover m (citando mensagem com menções)'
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
   * ✅ Valida usuários para promoção
   */
  private async validateUsersForPromotion(context: CommandContextV2, usersToPromote: string[]): Promise<string[]> {
    // Remover usuário que está executando o comando
    let validUsers = usersToPromote.filter(userId => userId !== context.senderJid);
    if (validUsers.length !== usersToPromote.length) {
      // Usar reação em vez de mensagem quando tenta promover a si mesmo
      await this.reactMessage(context, '🚫');
    }

    // Remover o bot
    validUsers = validUsers.filter(userId => userId !== context.sock.user?.id);
    if (validUsers.length !== usersToPromote.filter(u => u !== context.senderJid).length) {
      // Usar reação em vez de mensagem quando tenta promover o bot
      await this.reactMessage(context, '🤖');
    }

    // Obter metadados do grupo
    const groupMeta = await context.sock.groupMetadata(context.groupJid || context.chatId);
    if (!groupMeta) return [];

    const participants = groupMeta.participants;
    const adminUsers = participants
      .filter((p: any) => p.admin === 'admin' || p.admin === 'superadmin')
      .map((p: any) => p.id);

    // Filtrar usuários que já são admins
    const promotableUsers = validUsers.filter(userId => !adminUsers.includes(userId || ''));
    const alreadyAdminCount = validUsers.length - promotableUsers.length;

    // ✅ CORREÇÃO: Não enviar reação de atenção amarelo aqui - será tratado no resultado final
    if (alreadyAdminCount > 0) {
      console.log(`⚠️ [PromoverCommand] ${alreadyAdminCount} usuários já são administradores`);
    }

    // Verificar se usuários estão no grupo
    const groupMemberIds = participants.map((p: any) => p.id);
    const membersToPromote = promotableUsers.filter(userId => groupMemberIds.includes(userId || ''));
    const nonMemberCount = promotableUsers.length - membersToPromote.length;

    if (nonMemberCount > 0) {
      // Usar reação em vez de mensagem quando não está no grupo
      await this.reactMessage(context, '❌');
    }

    return membersToPromote;
  }

  /**
   * 👑 Executa as promoções
   */
  private async executePromotions(
    context: CommandContextV2, 
    usersToPromote: string[]
  ): Promise<{
    successCount: number;
    errorCount: number;
    promotedUsers: string[];
    errors: Array<{user: string, error: string}>;
  }> {
    let successCount = 0;
    let errorCount = 0;
    const promotedUsers: string[] = [];
    const errors: Array<{user: string, error: string}> = [];

    for (const targetJid of usersToPromote) {
      try {
        console.log(`👑 [PromoverCommand] Tentando promover ${targetJid} em ${context.groupJid || context.chatId}`);
        
        // ✅ IMPLEMENTAÇÃO ROBUSTA COM TRATAMENTO DE ERRO MELHORADO
        const result = await context.sock.groupParticipantsUpdate(
          context.groupJid || context.chatId || '', 
          [targetJid], 
          'promote'
        );

        console.log(`📊 [PromoverCommand] Resultado da promoção para ${targetJid}:`, result);

        // ✅ VALIDAÇÃO MELHORADA DE RESULTADO
        if (result === undefined || result === null) {
          console.warn(`⚠️ [PromoverCommand] Resultado undefined/null para ${targetJid}, assumindo sucesso`);
          successCount++;
          promotedUsers.push(targetJid);
          console.log(`👑 [PromoverCommand] Usuário ${targetJid} promovido com sucesso (resultado undefined)`);
        } else if (Array.isArray(result) && result.length > 0) {
          const userResult = result[0];
          if (userResult && userResult.status === 'success') {
            successCount++;
            promotedUsers.push(targetJid);
            console.log(`👑 [PromoverCommand] Usuário ${targetJid} promovido com sucesso`);
          } else {
            errorCount++;
            const errorMsg = userResult?.error || 'Status não é success';
            errors.push({
              user: targetJid,
              error: errorMsg
            });
            console.error(`❌ [PromoverCommand] Erro ao promover ${targetJid}: ${errorMsg}`);
          }
        } else {
          // Resultado vazio ou inválido - assumir sucesso se não houve exceção
          console.warn(`⚠️ [PromoverCommand] Resultado vazio para ${targetJid}, assumindo sucesso`);
          successCount++;
          promotedUsers.push(targetJid);
          console.log(`👑 [PromoverCommand] Usuário ${targetJid} promovido com sucesso (resultado vazio)`);
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error(`❌ [PromoverCommand] Erro ao promover ${targetJid}:`, errorMessage);
        errorCount++;
        errors.push({
          user: targetJid,
          error: errorMessage
        });
      }
    }

    return { successCount, errorCount, promotedUsers, errors };
  }

  /**
   * 📊 Envia resultados da promoção usando reações
   */
  private async sendPromotionResults(
    context: CommandContextV2,
    results: { successCount: number; errorCount: number; promotedUsers: string[]; errors: Array<{user: string, error: string}> }
  ): Promise<void> {
    const { successCount, errorCount, promotedUsers } = results;
    
    // ✅ CORREÇÃO: Lógica simplificada e correta de reações
    try {
      if (successCount > 0 && errorCount === 0) {
        // ✅ SUCESSO TOTAL: Apenas coroa
        await context.sock.sendMessage(context.groupJid || context.chatId || '', {
          react: {
            text: '👑', // Emoji de rei/coroa
            key: context.messageInfo.key
          }
        });
        console.log(`✅ [PromoverCommandV2] Reação de sucesso total enviada: 👑`);
      } else if (successCount > 0 && errorCount > 0) {
        // ⚠️ SUCESSO PARCIAL: Apenas coroa (não enviar X para não confundir)
        await context.sock.sendMessage(context.groupJid || context.chatId || '', {
          react: {
            text: '👑', // Emoji de rei/coroa
            key: context.messageInfo.key
          }
        });
        console.log(`⚠️ [PromoverCommandV2] Reação de sucesso parcial enviada: 👑`);
      } else if (errorCount > 0 && successCount === 0) {
        // ❌ ERRO TOTAL: Apenas X
        await context.sock.sendMessage(context.groupJid || context.chatId || '', {
          react: {
            text: '❌', // Emoji de erro
            key: context.messageInfo.key
          }
        });
        console.log(`❌ [PromoverCommandV2] Reação de erro enviada: ❌`);
      }
    } catch (error) {
      console.error('[PromoverCommandV2] Erro ao enviar reação:', error);
    }
  }
}
