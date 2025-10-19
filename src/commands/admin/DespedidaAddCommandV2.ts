import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { UnifiedWelcomeServiceV2 } from '@/services/v2/UnifiedWelcomeServiceV2';

/**
 * ➕ COMANDO DESPEDIDA ADD - VERSÃO REFATORADA
 * 
 * Sistema para adicionar múltiplas mensagens de despedida.
 * Permite salvar ilimitadamente mensagens personalizadas.
 */
@injectable()
export class DespedidaAddCommandV2 extends BaseCommandV2 {
  readonly name = 'despedidaadd';
  readonly description = 'Adicionar mensagens de despedida personalizadas (ilimitadas)';
  readonly category = 'admin' as const;
  readonly usage = '!despedidaadd [texto da mensagem]';
  readonly aliases = ['goodbyeadd', 'tchauadd', 'byeadd', 'despedida+'];
  readonly examples = [
    '!despedidaadd Até logo @usr!',
    '!despedidaadd [ndg] perdeu um membro: @usr',
    '!despedidaadd Adeus @usr! [br]Volte sempre!'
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
        command: 'despedidaadd'
      });

      if (!validation.ok) {
        console.log(`❌ [DespedidaAddCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [DespedidaAddCommandV2] Validação centralizada aprovada');
      
      const { args, text, isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, 
          '❌ *Este comando só funciona em grupos!*'
        );
        return;
      }

      // Verificar se foi fornecida uma mensagem
      if (!text || text.trim().length === 0) {
        await this.showUsage(context);
        return;
      }

      // Enviar reação de processamento
      await this.reactMessage(context, '➕');

      // Adicionar mensagem de despedida
      await this.addGoodbyeMessage(context, text.trim());

    } catch (error) {
      await this.handleError(context, error, 'Erro ao adicionar mensagem de despedida');
    }
  }

  /**
   * 📖 Mostrar uso do comando
   */
  private async showUsage(context: CommandContextV2): Promise<void> {
    const response = `➕ *COMANDO DESPEDIDA ADD*\n\n` +
      `📝 *Uso:* \`!despedidaadd [texto da mensagem]\`\n\n` +
      `💡 *Exemplos:*\n` +
      `• \`!despedidaadd Até logo @usr!\`\n` +
      `• \`!despedidaadd [ndg] perdeu um membro: @usr\`\n` +
      `• \`!despedidaadd Adeus @usr! [br]Volte sempre!\`\n\n` +
      `🏷️ *Tags disponíveis:*\n` +
      `• \`@usr\` - Nome do usuário\n` +
      `• \`[ndg]\` - Nome do grupo\n` +
      `• \`[data]\` - Data atual\n` +
      `• \`[hora]\` - Hora atual\n` +
      `• \`[contador]\` - Total de membros\n` +
      `• \`[br]\` - Quebra de linha\n\n` +
      `🔧 *Comandos relacionados:*\n` +
      `• \`!despedida list\` - Ver todas as mensagens\n` +
      `• \`!despedida on/off\` - Ativar/desativar sistema\n` +
      `• \`!despedida clear\` - Limpar todas as mensagens`;

    await this.sendMessage(context, response);
  }

  /**
   * ➕ Adicionar mensagem de despedida
   */
  private async addGoodbyeMessage(context: CommandContextV2, message: string): Promise<void> {
    try {
      const groupId = context.groupJid || context.chatId;
      if (!groupId) return;

      // Validar tamanho da mensagem
      if (message.length > 500) {
        await this.sendMessage(context, 
          '❌ *Mensagem muito longa!*\n\n' +
          '📏 *Limite:* 500 caracteres\n' +
          `📊 *Atual:* ${message.length} caracteres\n\n` +
          '💡 Encurte a mensagem e tente novamente.'
        );
        return;
      }

      // Validar se não está vazia após trim
      if (message.trim().length === 0) {
        await this.sendMessage(context, 
          '❌ *Mensagem não pode estar vazia!*\n\n' +
          '💡 Use: `!despedidaadd Sua mensagem aqui`'
        );
        return;
      }

      // Obter mensagens atuais
      const settings = await this.unifiedWelcomeService.getGroupSettings(groupId);
      const currentMessages = settings.goodbyeMessages || [];
      
      // Verificar limite de mensagens (opcional - pode ser removido para ilimitado)
      const maxMessages = 100; // Limite alto mas razoável
      if (currentMessages.length >= maxMessages) {
        await this.sendMessage(context, 
          `❌ *Limite de mensagens atingido!*\n\n` +
          `📊 *Máximo permitido:* ${maxMessages} mensagens\n` +
          `📊 *Atual:* ${currentMessages.length} mensagens\n\n` +
          `💡 Use \`!despedida clear\` para limpar e adicionar novas.`
        );
        return;
      }

      // Verificar se a mensagem já existe (opcional)
      const messageExists = currentMessages.some(msg => 
        msg.toLowerCase().trim() === message.toLowerCase().trim()
      );

      if (messageExists) {
        await this.sendMessage(context, 
          '⚠️ *Mensagem já existe!*\n\n' +
          '📝 *Mensagem duplicada:*\n' +
          `\`\`\`${message}\`\`\`\n\n` +
          '💡 Use uma mensagem diferente ou verifique com `!despedida list`.'
        );
        return;
      }

      // Adicionar nova mensagem
      const newMessages = [...currentMessages, message];
      await this.unifiedWelcomeService.setGoodbyeMessages(groupId, newMessages);
      await this.unifiedWelcomeService.setGoodbyeEnabled(groupId, true);

      // Log da ação
      console.log(`✅ [DespedidaAddCommandV2] Mensagem adicionada no grupo ${groupId}:`, {
        message,
        totalMessages: newMessages.length,
        addedBy: context.userJid
      });

      await this.sendMessage(context, 
        '✅ *Mensagem de despedida adicionada!*\n\n' +
        '📝 *Nova mensagem:*\n' +
        `\`\`\`${message}\`\`\`\n\n` +
        `📊 *Total de mensagens:* ${newMessages.length}\n` +
        '✅ Sistema de despedidas ativado automaticamente.\n\n' +
        '💡 *Preview com tags:*\n' +
        this.generatePreview(message)
      );

    } catch (error) {
      console.error('❌ [DespedidaAddCommandV2] Erro ao adicionar mensagem:', error);
      await this.handleError(context, error, 'Erro ao adicionar mensagem de despedida');
    }
  }

  /**
   * 🔍 Gerar preview da mensagem com tags
   */
  private generatePreview(message: string): string {
    try {
      let preview = message;
      
      // Substituir tags por exemplos
      preview = preview.replace(/@usr/g, '@João Silva');
      preview = preview.replace(/\[ndg\]/g, 'Grupo do Amanda');
      preview = preview.replace(/\[data\]/g, new Date().toLocaleDateString('pt-BR'));
      preview = preview.replace(/\[hora\]/g, new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
      preview = preview.replace(/\[contador\]/g, '25');
      preview = preview.replace(/\[br\]/g, '\n');
      
      return `\`\`\`${preview}\`\`\``;
    } catch (error) {
      return `\`\`\`${message}\`\`\``;
    }
  }
}
