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
 * ➕ COMANDO ADICIONAR - VERSÃO REFATORADA
 * 
 * Adiciona participantes ao grupo.
 * Suporte para adição individual, múltipla e com validações.
 */
@injectable()
export class AdicionarCommandV2 extends BaseCommandV2 {
  readonly name = 'adicionar';
  readonly description = 'Adiciona participantes ao grupo';
  readonly category = 'admin' as const;
  readonly usage = '!adicionar @pessoa1 @pessoa2 | !adicionar (citando mensagem) | !adicionar m (citando mensagem com menções)';
  readonly aliases = ['add', 'adicionar', 'convidar'];
  readonly examples = [
    '!adicionar @pessoa1 @pessoa2',
    '!adicionar (citando mensagem)',
    '!adicionar m (citando mensagem com menções)'
  ];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: true,
    requiresUserAdmin: true,
    requiresBotAdmin: true,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE
  };

  constructor(
    @inject(TYPES.UserServiceV2) userService: UserServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor,
    @inject(TYPES.ValidationPipeline) validationPipeline: ValidationPipeline
  ) {
    super('adicionar', ['add', 'adicionar', 'convidar'], 'Adiciona participantes ao grupo', userService, messageService, commandLogService, statsService, performanceMonitor);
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
        command: 'adicionar'
      });

      if (!validation.ok) {
        console.log(`❌ [AdicionarCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [AdicionarCommandV2] Validação centralizada aprovada');
      
      // Analisar usuários a adicionar
      const usersToAdd = this.parseUsersToAdd(context);
      if (!usersToAdd.success) {
        await this.sendMessage(context, `❌ ${usersToAdd.error!}`);
        return;
      }

      // Validar usuários
      const validUsers = await this.validateUsersForAddition(context, usersToAdd.users!);
      if (validUsers.length === 0) {
        await this.sendMessage(context, '❌ Não há usuários válidos para adicionar.');
        return;
      }

      // Executar adições
      const results = await this.executeAdditions(context, validUsers);
      
      // Enviar resultado
      await this.sendAdditionResults(context, results);

      console.log(`➕ [AdicionarCommand] ${results.successCount} usuários adicionados por ${context.senderJid}`);

    } catch (error) {
      console.error('❌ [AdicionarCommand] Erro ao executar adição:', error);
      await this.sendMessage(context, '❌ Erro interno ao processar adição. Tente novamente.');
    }
  }

  /**
   * 📝 Analisa argumentos para determinar usuários a adicionar
   */
  private parseUsersToAdd(context: CommandContextV2): {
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
          error: 'Use "!adicionar m" citando uma mensagem que contenha menções de usuários.'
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
      error: 'Especifique usuários para adicionar:\n' +
             '• !adicionar @pessoa1 @pessoa2\n' +
             '• !adicionar (citando mensagem)\n' +
             '• !adicionar m (citando mensagem com menções)'
    };
  }

  /**
   * 🏷️ Obtém menções diretas da mensagem
   */
  private getDirectMentions(context: CommandContextV2): string[] | null {
    return context.message.message?.extendedTextMessage?.contextInfo?.mentionedJid || null;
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
    return context.message.message?.extendedTextMessage?.contextInfo?.participant || null;
  }

  /**
   * ✅ Valida usuários para adição
   */
  private async validateUsersForAddition(context: CommandContextV2, usersToAdd: string[]): Promise<string[]> {
    // Remover o bot da lista
    let validUsers = usersToAdd.filter(userId => userId !== context.sock.user?.id);
    if (validUsers.length !== usersToAdd.length) {
      await this.reactMessage(context, '🤖');
    }

    // Obter metadados do grupo
    const groupMeta = await context.sock.groupMetadata(context.groupJid || context.chatId);
    if (!groupMeta) return [];

    const participants = groupMeta.participants;
    const groupMemberIds = participants.map((p: any) => p.id);

    // Filtrar usuários que já estão no grupo
    const usersToAddFiltered = validUsers.filter(userId => !groupMemberIds.includes(userId || ''));
    const alreadyInGroupCount = validUsers.length - usersToAddFiltered.length;

    if (alreadyInGroupCount > 0) {
      await this.reactMessage(context, '⚠️');
    }

    return usersToAddFiltered;
  }

  /**
   * ➕ Executa as adições
   */
  private async executeAdditions(
    context: CommandContextV2, 
    usersToAdd: string[]
  ): Promise<{
    successCount: number;
    errorCount: number;
    addedUsers: string[];
    errors: Array<{user: string, error: string}>;
  }> {
    let successCount = 0;
    let errorCount = 0;
    const addedUsers: string[] = [];
    const errors: Array<{user: string, error: string}> = [];

    for (const targetJid of usersToAdd) {
      try {
        console.log(`➕ [AdicionarCommand] Tentando adicionar ${targetJid} em ${context.groupJid || context.chatId}`);
        
        // ✅ IMPLEMENTAÇÃO ROBUSTA COM TRATAMENTO DE ERRO MELHORADO
        const result = await context.sock.groupParticipantsUpdate(
          context.groupJid || context.chatId || '', 
          [targetJid], 
          'add'
        );

        console.log(`📊 [AdicionarCommand] Resultado da adição para ${targetJid}:`, result);

        // ✅ VALIDAÇÃO MELHORADA DE RESULTADO
        if (result === undefined || result === null) {
          console.warn(`⚠️ [AdicionarCommand] Resultado undefined/null para ${targetJid}, assumindo sucesso`);
          successCount++;
          addedUsers.push(targetJid);
          console.log(`➕ [AdicionarCommand] Usuário ${targetJid} adicionado com sucesso (resultado undefined)`);
        } else if (Array.isArray(result) && result.length > 0) {
          const userResult = result[0];
          if (userResult && userResult.status === 'success') {
            successCount++;
            addedUsers.push(targetJid);
            console.log(`➕ [AdicionarCommand] Usuário ${targetJid} adicionado com sucesso`);
          } else {
            errorCount++;
            const errorMsg = userResult?.error || 'Status não é success';
            errors.push({
              user: targetJid,
              error: errorMsg
            });
            console.error(`❌ [AdicionarCommand] Erro ao adicionar ${targetJid}: ${errorMsg}`);
          }
        } else {
          // Resultado vazio ou inválido - assumir sucesso se não houve exceção
          console.warn(`⚠️ [AdicionarCommand] Resultado vazio para ${targetJid}, assumindo sucesso`);
          successCount++;
          addedUsers.push(targetJid);
          console.log(`➕ [AdicionarCommand] Usuário ${targetJid} adicionado com sucesso (resultado vazio)`);
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error(`❌ [AdicionarCommand] Erro ao adicionar ${targetJid}:`, errorMessage);
        errorCount++;
        errors.push({
          user: targetJid,
          error: errorMessage
        });
      }
    }

    return { successCount, errorCount, addedUsers, errors };
  }

  /**
   * 📊 Envia resultados da adição usando reações
   */
  private async sendAdditionResults(
    context: CommandContextV2,
    results: { 
      successCount: number; 
      errorCount: number; 
      addedUsers: string[];
      errors: Array<{user: string, error: string}>;
    }
  ): Promise<void> {
    const { successCount, errorCount, addedUsers, errors } = results;
    
    // Usar reações em vez de mensagens
    if (successCount > 0) {
      // Reação de sucesso (check) para cada usuário adicionado
      for (const userJid of addedUsers) {
        try {
          await context.sock.sendMessage(context.groupJid || context.chatId || '', {
            react: {
              text: '✅', // Emoji de sucesso
              key: context.messageInfo.key
            }
          });
        } catch (error) {
          console.error('[AdicionarCommandV2] Erro ao enviar reação:', error);
        }
      }
    }
    
    if (errorCount > 0) {
      // Reação de erro (X) se houver problemas
      try {
        await context.sock.sendMessage(context.groupJid || context.chatId || '', {
          react: {
            text: '❌', // Emoji de erro
            key: context.messageInfo.key
          }
        });
      } catch (error) {
        console.error('[AdicionarCommandV2] Erro ao enviar reação de erro:', error);
      }
    }

    // Log detalhado dos erros para debug
    if (errors.length > 0) {
      console.log('❌ [AdicionarCommand] Erros detalhados:', errors);
    }
  }
}
