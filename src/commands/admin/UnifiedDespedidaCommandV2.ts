import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { UnifiedWelcomeServiceV2 } from '@/services/v2/UnifiedWelcomeServiceV2';

/**
 * 👋 COMANDO DESPEDIDA UNIFICADO - VERSÃO FINAL
 * 
 * Sistema completo de despedidas com múltiplas mensagens.
 * Mantém 100% de compatibilidade com o sistema antigo.
 */

@injectable()
export class UnifiedDespedidaCommandV2 extends BaseCommandV2 {
  readonly name = 'despedida';
  readonly description = 'Sistema completo de despedidas com múltiplas mensagens numeradas';
  readonly category = 'admin' as const;
  readonly usage = '!despedida [texto] | !despedida on/off | !despedida add [mensagem] | !despedida x [número] | !despedida list | !despedida clear';
  readonly aliases = ['goodbye', 'tchau', 'bye'];
  readonly examples = [
    '!despedida Até logo!',
    '!despedida on',
    '!despedida off',
    '!despedida add Nova mensagem',
    '!despedida list'
  ];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: true,
    requiresUserAdmin: true,
    requiresBotAdmin: false,
    cooldown: 0
  };

  private validationPipeline!: ValidationPipeline;

  constructor(
    @inject(TYPES.GroupServiceV2) groupService: any,
    @inject(TYPES.MemberServiceV2) memberService: any,
    @inject(TYPES.MessageServiceV2) messageService: any,
    @inject(TYPES.CommandLogServiceV2) commandLogService: any,
    @inject(TYPES.StatsServiceV2) statsService: any,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: any,
    @inject(TYPES.UnifiedWelcomeServiceV2) private unifiedWelcomeService: UnifiedWelcomeServiceV2,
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
        command: 'unifieddespedida'
      });

      if (!validation.ok) {
        console.log(`❌ [UnifiedDespedidaCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [UnifiedDespedidaCommandV2] Validação centralizada aprovada');
      
      
      const { args, text, isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, 
          '❌ *Este comando só funciona em grupos!*'
        );
        return;
      }

      // Se não passou argumentos, mostrar status atual
      if (!args || args.length === 0) {
        await this.showStatus(context);
        return;
      }

      const action = (args && args[0]).toLowerCase();

      // Enviar reação de processamento
      await this.reactMessage(context, '👋');

      // Processar ação
      switch (action) {
        case 'on':
          await this.activateGoodbye(context);
          break;
        case 'off':
          await this.deactivateGoodbye(context);
          break;
        case 'add':
          await this.addGoodbyeMessage(context, (args || []).slice(1));
          break;
        case 'list':
          await this.listGoodbyeMessages(context);
          break;
        case 'clear':
          await this.clearGoodbyeMessages(context);
          break;
        default:
          if ((args && args[0]).match(/^\d+$/)) {
            await this.removeGoodbyeMessage(context, parseInt((args && args[0])));
          } else {
            // Extrair apenas o texto após o comando
            const messageText = text?.replace(/^!despedida\s+/, '') || '';
            await this.setGoodbyeMessage(context, messageText);
          }
          break;
      }

    } catch (error) {
      await this.handleError(context, error, 'Erro ao configurar despedidas');
    }
  }

  /**
   * 📊 Mostrar status atual
   */
  private async showStatus(context: CommandContextV2): Promise<void> {
    try {
      const groupId = context.groupJid || context.chatId;
      if (!groupId) return;

      const settings = await this.unifiedWelcomeService.getGroupSettings(groupId);
      
      const status = settings.goodbyeEnabled ? '✅ *ATIVO*' : '❌ *INATIVO*';
      const messagesCount = settings.goodbyeMessages.length;
      
      const response = `👋 *SISTEMA DE DESPEDIDAS*\n\n` +
        `📊 *Status:* ${status}\n` +
        `📝 *Mensagens configuradas:* ${messagesCount}\n\n` +
        `🔧 *Comandos disponíveis:*\n` +
        `• \`!despedida on\` - Ativar sistema\n` +
        `• \`!despedida off\` - Desativar sistema\n` +
        `• \`!despedida [texto]\` - Configurar mensagem única\n` +
        `• \`!despedida add [mensagem]\` - Adicionar mensagem\n` +
        `• \`!despedida list\` - Listar mensagens\n` +
        `• \`!despedida [número]\` - Remover mensagem\n` +
        `• \`!despedida clear\` - Limpar todas\n\n` +
        `🏷️ *Tags disponíveis:*\n` +
        `• \`[@usr]\` - Nome do usuário\n` +
        `• \`[ndg]\` - Nome do grupo\n` +
        `• \`[data]\` - Data atual\n` +
        `• \`[hora]\` - Hora atual\n` +
        `• \`[contador]\` - Total de membros\n` +
        `• \`[br]\` - Quebra de linha`;

      await this.sendMessage(context, response);

    } catch (error) {
      await this.handleError(context, error, 'Erro ao mostrar status');
    }
  }

  /**
   * ✅ Ativar despedidas
   */
  private async activateGoodbye(context: CommandContextV2): Promise<void> {
    try {
      const groupId = context.groupJid || context.chatId;
      if (!groupId) return;

      await this.unifiedWelcomeService.setGoodbyeEnabled(groupId, true);

      await this.sendMessage(context, 
        '✅ *Sistema de despedidas ativado!*\n\n' +
        '👋 Agora quando alguém sair do grupo, será enviada uma mensagem de despedida aleatória.'
      );

    } catch (error) {
      await this.handleError(context, error, 'Erro ao ativar despedidas');
    }
  }

  /**
   * ❌ Desativar despedidas
   */
  private async deactivateGoodbye(context: CommandContextV2): Promise<void> {
    try {
      const groupId = context.groupJid || context.chatId;
      if (!groupId) return;

      await this.unifiedWelcomeService.setGoodbyeEnabled(groupId, false);

      await this.sendMessage(context, 
        '❌ *Sistema de despedidas desativado!*\n\n' +
        '🔇 Mensagens de despedida não serão mais enviadas.'
      );

    } catch (error) {
      await this.handleError(context, error, 'Erro ao desativar despedidas');
    }
  }

  /**
   * 📝 Configurar mensagem única de despedida
   */
  private async setGoodbyeMessage(context: CommandContextV2, message: string): Promise<void> {
    try {
      const groupId = context.groupJid || context.chatId;
      if (!groupId) return;

      if (!message || message.trim().length === 0) {
        await this.sendMessage(context, 
          '❌ *Mensagem não pode estar vazia!*\n\n' +
          '💡 Use: `!despedida Sua mensagem aqui`'
        );
        return;
      }

      await this.unifiedWelcomeService.setGoodbyeMessages(groupId, [message]);
      await this.unifiedWelcomeService.setGoodbyeEnabled(groupId, true);

      await this.sendMessage(context, 
        '✅ *Mensagem de despedida configurada!*\n\n' +
        '📝 *Nova mensagem:*\n' +
        `\`\`\`${message}\`\`\`\n\n` +
        '✅ Sistema ativado automaticamente.'
      );

    } catch (error) {
      await this.handleError(context, error, 'Erro ao configurar mensagem');
    }
  }

  /**
   * ➕ Adicionar mensagem de despedida
   */
  private async addGoodbyeMessage(context: CommandContextV2, args: string[]): Promise<void> {
    try {
      const groupId = context.groupJid || context.chatId;
      if (!groupId) return;

      if (!args || args.length === 0) {
        await this.sendMessage(context, 
          '❌ *Mensagem não pode estar vazia!*\n\n' +
          '💡 Use: `!despedida add Sua mensagem aqui`'
        );
        return;
      }

      const message = args.join(' ').trim();
      
      if (message.length === 0) {
        await this.sendMessage(context, 
          '❌ *Mensagem não pode estar vazia!*'
        );
        return;
      }

      // Obter mensagens atuais
      const settings = await this.unifiedWelcomeService.getGroupSettings(groupId);
      const currentMessages = settings.goodbyeMessages || [];
      
      // Adicionar nova mensagem
      const newMessages = [...currentMessages, message];
      await this.unifiedWelcomeService.setGoodbyeMessages(groupId, newMessages);
      await this.unifiedWelcomeService.setGoodbyeEnabled(groupId, true);

      await this.sendMessage(context, 
        '✅ *Mensagem de despedida adicionada!*\n\n' +
        '📝 *Nova mensagem:*\n' +
        `\`\`\`${message}\`\`\`\n\n` +
        `📊 *Total de mensagens:* ${newMessages.length}\n` +
        '✅ Sistema ativado automaticamente.'
      );

    } catch (error) {
      await this.handleError(context, error, 'Erro ao adicionar mensagem');
    }
  }

  /**
   * 📋 Listar mensagens de despedida
   */
  private async listGoodbyeMessages(context: CommandContextV2): Promise<void> {
    try {
      const groupId = context.groupJid || context.chatId;
      if (!groupId) return;

      const settings = await this.unifiedWelcomeService.getGroupSettings(groupId);
      const messages = settings.goodbyeMessages || [];
      
      if (messages.length === 0) {
        await this.sendMessage(context, 
          '📋 *MENSAGENS DE DESPEDIDA*\n\n' +
          '❌ *Nenhuma mensagem configurada*\n\n' +
          '💡 Use `!despedida add [mensagem]` para adicionar mensagens.'
        );
        return;
      }

      let response = `📋 *MENSAGENS DE DESPEDIDA* (${messages.length})\n\n`;
      
      messages.forEach((message, index) => {
        response += `**${index + 1}.** \`${message}\`\n\n`;
      });

      response += `🔧 *Comandos:*\n` +
        `• \`!despedida [número]\` - Remover mensagem\n` +
        `• \`!despedida clear\` - Limpar todas\n` +
        `• \`!despedida add [mensagem]\` - Adicionar nova`;

      await this.sendMessage(context, response);

    } catch (error) {
      await this.handleError(context, error, 'Erro ao listar mensagens');
    }
  }

  /**
   * 🗑️ Remover mensagem de despedida
   */
  private async removeGoodbyeMessage(context: CommandContextV2, index: number): Promise<void> {
    try {
      const groupId = context.groupJid || context.chatId;
      if (!groupId) return;

      const settings = await this.unifiedWelcomeService.getGroupSettings(groupId);
      const messages = settings.goodbyeMessages || [];
      
      if (index < 1 || index > messages.length) {
        await this.sendMessage(context, 
          `❌ *Número inválido!*\n\n` +
          `📊 *Mensagens disponíveis:* 1 a ${messages.length}\n` +
          `💡 Use \`!despedida list\` para ver todas.`
        );
        return;
      }

      const removedMessage = messages[index - 1];
      const newMessages = messages.filter((_, i) => i !== index - 1);
      
      await this.unifiedWelcomeService.setGoodbyeMessages(groupId, newMessages);

      await this.sendMessage(context, 
        '✅ *Mensagem removida!*\n\n' +
        '📝 *Mensagem removida:*\n' +
        `\`\`\`${removedMessage}\`\`\`\n\n` +
        `📊 *Mensagens restantes:* ${newMessages.length}`
      );

    } catch (error) {
      await this.handleError(context, error, 'Erro ao remover mensagem');
    }
  }

  /**
   * 🧹 Limpar todas as mensagens
   */
  private async clearGoodbyeMessages(context: CommandContextV2): Promise<void> {
    try {
      const groupId = context.groupJid || context.chatId;
      if (!groupId) return;

      await this.unifiedWelcomeService.setGoodbyeMessages(groupId, []);
      await this.unifiedWelcomeService.setGoodbyeEnabled(groupId, false);

      await this.sendMessage(context, 
        '🧹 *Todas as mensagens de despedida foram removidas!*\n\n' +
        '❌ Sistema de despedidas desativado.\n' +
        '💡 Use `!despedida add [mensagem]` para adicionar novas mensagens.'
      );

    } catch (error) {
      await this.handleError(context, error, 'Erro ao limpar mensagens');
    }
  }
}
