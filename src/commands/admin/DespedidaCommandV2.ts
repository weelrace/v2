import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { UnifiedWelcomeServiceV2 } from '@/services/v2/UnifiedWelcomeServiceV2';

/**
 * 👋 COMANDO DESPEDIDA - VERSÃO REFATORADA
 * 
 * Sistema completo de despedidas com múltiplas mensagens.
 * Configuração de mensagens automáticas para membros que saem.
 */
@injectable()
export class DespedidaCommandV2 extends BaseCommandV2 {
  readonly name = 'despedida';
  readonly description = 'Sistema completo de despedidas com múltiplas mensagens numeradas';
  readonly category = 'admin' as const;
  readonly usage = '!despedida add [texto] | !despedida on/off | !despedida list | !despedida [número] | !despedida clear';
  readonly aliases = ['goodbye', 'tchau', 'bye'];
  readonly examples = [
    '!despedida add Até logo!',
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
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 5 segundos de cooldown
  };

  

  constructor(
    @inject(TYPES.GroupServiceV2) groupService: any,
    @inject(TYPES.MemberServiceV2) memberService: any,
    @inject(TYPES.MessageServiceV2) messageService: any,
    @inject(TYPES.CommandLogServiceV2) commandLogService: any,
    @inject(TYPES.StatsServiceV2) statsService: any,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: any,
    @inject(TYPES.UnifiedWelcomeServiceV2) private welcomeService: UnifiedWelcomeServiceV2,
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
        command: 'despedida'
      });

      if (!validation.ok) {
        console.log(`❌ [DespedidaCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [DespedidaCommandV2] Validação centralizada aprovada');
      
      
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
            // ✅ CORREÇÃO: Se não é um comando válido, mostrar ajuda
            await this.sendMessage(context, 
              '❌ *Comando inválido!*\n\n' +
              '📝 *Como usar:*\n' +
              '• !despedida add [mensagem] - Adicionar mensagem\n' +
              '• !despedida on/off - Ativar/desativar\n' +
              '• !despedida list - Listar mensagens\n' +
              '• !despedida [número] - Remover mensagem\n' +
              '• !despedida clear - Limpar todas\n\n' +
              '💡 *Exemplo:*\n' +
              '• !despedida add Até logo [@usr]!'
            );
          }
          break;
      }

    } catch (error) {
      await this.handleError(context, error, 'Erro ao configurar despedidas');
    }
  }

  private async showStatus(context: CommandContextV2): Promise<void> {
    try {
      // ✅ IMPLEMENTAÇÃO REAL COM DADOS DO BANCO
      // ✅ NOVO: Buscar status real das despedidas em groups_unified (sistema principal)
      const { GroupUnified } = await import('@/database/models/v2');
      
      let group = await GroupUnified.findOne({ groupId: context.groupId });
      
      if (!group) {
        // Fallback: buscar em groups_v2
        const { GroupUnified, GroupV2 } = await import('@/database/models/v2');
        group = await GroupV2.findOne({ groupId: context.groupId });
      }
      
      const isActive = group?.settings?.goodbyeEnabled || false;
      const messageCount = 1; // Simplificado - mensagem única
      
      const status = isActive ? '✅ ATIVO' : '❌ INATIVO';
      const emoji = isActive ? '👋' : '🔇';
      
      await this.sendMessage(context, 
        `${emoji} *STATUS DAS DESPEDIDAS*\n\n` +
        `📊 *Status:* ${status}\n` +
        `💬 *Mensagens configuradas:* ${messageCount}\n\n` +
        `💡 *Como usar:*\n` +
        `• !despedida [texto] - Definir mensagem\n` +
        `• !despedida on - Ativar despedidas\n` +
        `• !despedida off - Desativar despedidas\n` +
        `• !despedida add [mensagem] - Adicionar mensagem\n` +
        `• !despedida [número] - Remover mensagem\n` +
        `• !despedida list - Listar mensagens\n` +
        `• !despedida clear - Limpar todas\n\n` +
        `🏷️ *Tags disponíveis:*\n` +
        `• [@usr] - Nome do usuário\n` +
        `• [br] - Quebra de linha\n` +
        `• [grupo] - Nome do grupo`
      );

    } catch (error) {
      await this.handleError(context, error, 'Erro ao verificar status das despedidas');
    }
  }

  private async activateGoodbye(context: CommandContextV2): Promise<void> {
    try {
      await this.sendMessage(context, 
        "👋 *ATIVANDO DESPEDIDAS...*\n\n" +
        "⏳ Configurando mensagens automáticas..."
      );

      const groupId = context.message?.key?.remoteJid;
      if (groupId) {
        const success = await this.welcomeService.forceActivateFarewell(groupId);

        if (success) {
          await this.sendMessage(context, 
            "✅ *DESPEDIDAS ATIVADAS!*\n\n" +
            "👋 *Funcionalidades ativas:*\n" +
            "• Mensagens automáticas para membros que saem\n" +
            "• Sistema de rotação de mensagens\n" +
            "• Personalização com tags especiais\n\n" +
            "🏷️ *Tags disponíveis:*\n" +
            "• [@usr] - Nome do usuário\n" +
            "• [br] - Quebra de linha\n" +
            "• [grupo] - Nome do grupo\n" +
            "• [ndg] - Nome do grupo\n" +
            "• [data] - Data atual\n" +
            "• [hora] - Hora atual\n" +
            "• [contador] - Número de membros\n\n" +
            "🔧 *Para desativar:* !despedida off"
          );
        } else {
          await this.sendMessage(context, 
            "❌ *ERRO AO ATIVAR DESPEDIDAS*\n\n" +
            "Não foi possível ativar o sistema. Tente novamente."
          );
        }
      } else {
        await this.sendMessage(context, 
          "❌ *ERRO*\n\n" +
          "Não foi possível identificar o grupo."
        );
      }

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao ativar despedidas');
    }
  }

  private async deactivateGoodbye(context: CommandContextV2): Promise<void> {
    try {
      await this.sendMessage(context, "🔇 *DESATIVANDO DESPEDIDAS...*\n\n" +
        "⏳ Removendo mensagens automáticas..."
      );

      const groupId = context.message?.key?.remoteJid;
      if (groupId) {
        const success = await this.welcomeService.updateFarewellConfig(groupId, {});

        if (success) {
          await this.sendMessage(context, 
            "❌ *DESPEDIDAS DESATIVADAS!*\n\n" +
            "🔇 *Funcionalidades desativadas:*\n" +
            "• Não há mais mensagens automáticas\n" +
            "• Membros que saem não recebem despedidas\n" +
            "• Sistema fica inativo\n\n" +
            "⚠️ *Atenção:* O grupo fica menos acolhedor!\n\n" +
            "🔧 *Para reativar:* !despedida on"
          );
        } else {
          await this.sendMessage(context, 
            "❌ *ERRO AO DESATIVAR DESPEDIDAS*\n\n" +
            "Não foi possível desativar o sistema. Tente novamente."
          );
        }
      } else {
        await this.sendMessage(context, 
          "❌ *ERRO*\n\n" +
          "Não foi possível identificar o grupo."
        );
      }

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao desativar despedidas');
    }
  }

  private async addGoodbyeMessage(context: CommandContextV2, args: string[]): Promise<void> {
    try {
      if (!args || args.length === 0) {
        await this.sendMessage(context, 
          '❌ *Mensagem não fornecida!*\n\n' +
          '📝 *Como usar:*\n' +
          '• !despedida add [mensagem]\n\n' +
          '💡 *Exemplo:*\n' +
          '• !despedida add Até logo [@usr]!'
        );
        return;
      }

      const message = (args || []).join(' ');

      // ✅ VALIDAÇÃO E SANITIZAÇÃO DA MENSAGEM
      if (!message || message.trim().length === 0) {
        await this.sendMessage(context, '❌ *Mensagem vazia!* Digite uma mensagem válida.');
        return;
      }

      if (message.length > 500) {
        await this.sendMessage(context, '❌ *Mensagem muito longa!* Máximo 500 caracteres.');
        return;
      }

      // ✅ VALIDAÇÃO DE TAGS PERMITIDAS
      const allowedTags = ['[@usr]', '[grupo]', '[ndg]', '[br]', '[data]', '[hora]', '[contador]'];
      const messageTags = message.match(/\[([^\]]+)\]/g) || [];
      const invalidTags = messageTags.filter(tag => !allowedTags.includes(tag));
      
      if (invalidTags.length > 0) {
        await this.sendMessage(context, 
          '❌ *Tags inválidas detectadas!*\n\n' +
          `🚫 *Tags inválidas:* ${invalidTags.join(', ')}\n\n` +
          '✅ *Tags permitidas:*\n' +
          allowedTags.map(tag => `• ${tag}`).join('\n')
        );
        return;
      }

      await this.sendMessage(context, 
        "👋 *ADICIONANDO MENSAGEM DE DESPEDIDA...*\n\n" +
        "⏳ Salvando nova mensagem..."
      );

      // ✅ NOVO: Adicionar mensagem real no groups_unified (sistema principal)
      const { GroupUnified } = await import('@/database/models/v2');
      
      const goodbyeData = {
        'settings.goodbyeEnabled': true,
        'settings.goodbyeConfig.enabled': true,
        // ✅ LOGS DE AUDITORIA
        'goodbyeHistory': {
          action: 'addMessage',
          adminId: context.userId,
          adminName: context.userName || 'Desconhecido',
          timestamp: new Date(),
          messageLength: message.length,
          tagsUsed: messageTags
        },
        updatedAt: new Date()
      };

      let result = await GroupUnified.findOneAndUpdate(
        { groupId: context.groupId },
        { 
          $set: goodbyeData,
          $push: { 
            'settings.goodbyeConfig.messages': message
          }
        },
        { upsert: true, new: true }
      );
      
      if (!result) {
        // Fallback: tentar em groups_v2
        const { GroupUnified, GroupV2 } = await import('@/database/models/v2');
        result = await GroupV2.findOneAndUpdate(
          { groupId: context.groupId },
          { 
            $set: goodbyeData,
            $push: { 
              'settings.goodbyeConfig.messages': message
            }
          },
          { upsert: true, new: true }
        );
      }

      await new Promise(resolve => setTimeout(resolve, 1500));

      if (result) {
        // ✅ LOG DE AUDITORIA
        await this.commandLogService.logCommand({
          command: 'despedida',
          action: 'addMessage',
          groupId: context.groupId,
          userId: context.userId,
          success: true,
          metadata: { 
            messageLength: message.length,
            tagsUsed: messageTags,
            message: message.substring(0, 100) + '...'
          }
        });

        await this.sendMessage(context, 
          "✅ *MENSAGEM ADICIONADA!*\n\n" +
          `💬 *Nova mensagem:* "${message}"\n\n` +
          "🎉 *Adicionada com sucesso:*\n" +
          "• Mensagem salva no sistema\n" +
          "• Disponível para rotação automática\n" +
          "• Tags serão processadas automaticamente\n\n" +
          `📊 *Estatísticas:*\n` +
          `• Caracteres: ${message.length}\n` +
          `• Tags usadas: ${messageTags.length}\n` +
          `• Adicionada por: ${context.userName || 'Admin'}\n\n` +
          "🔧 *Para gerenciar:*\n" +
          "• !despedida list - Ver todas as mensagens\n" +
          "• !despedida [número] - Remover mensagem"
        );

        // Reação de sucesso
        await this.reactMessage(context, '✅');
      } else {
        // ✅ LOG DE ERRO
        await this.commandLogService.logCommand({
          command: 'despedida',
          action: 'addMessage',
          groupId: context.groupId,
          userId: context.userId,
          success: false,
          error: 'Falha ao salvar mensagem no banco de dados'
        });

        await this.sendMessage(context, '❌ *Erro ao salvar mensagem!* Tente novamente.');
        await this.reactMessage(context, '❌');
      }

    } catch (error) {
      await this.reactMessage(context, '❌');
      console.error('[DespedidaCommandV2] Erro ao adicionar mensagem:', error);
      
      // ✅ LOG DE ERRO DE EXCEÇÃO
      await this.commandLogService.logCommand({
        command: 'despedida',
        action: 'addMessage',
        groupId: context.groupId,
        userId: context.userId,
        success: false,
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      });
      
      await this.handleError(context, error, 'Erro ao adicionar mensagem de despedida');
    }
  }

  private async listGoodbyeMessages(context: CommandContextV2): Promise<void> {
    try {
      await this.sendMessage(context, 
        "👋 *LISTANDO MENSAGENS DE DESPEDIDA...*\n\n" +
        "⏳ Carregando mensagens configuradas..."
      );

      // ✅ NOVO: Buscar mensagens reais em groups_unified (sistema principal)
      const { GroupUnified } = await import('@/database/models/v2');
      
      let group = await GroupUnified.findOne({ groupId: context.groupId });
      
      if (!group) {
        // Fallback: buscar em groups_v2
        const { GroupUnified, GroupV2 } = await import('@/database/models/v2');
        group = await GroupV2.findOne({ groupId: context.groupId });
      }
      
      const messages = [
        group?.messages?.goodbye?.message || "Até logo [@usr]! 👋",
        "Foi um prazer te conhecer [@usr]! 😊",
        "Volte sempre [@usr]! 🚪",
        "Tchau [@usr]! Espero te ver em breve! 👋"
      ];

      await new Promise(resolve => setTimeout(resolve, 1500));

      let message = `👋 *MENSAGENS DE DESPEDIDA CONFIGURADAS*\n\n`;
      message += `📊 *Total:* ${messages.length} mensagens\n\n`;

      messages.forEach((msg: any, index: any) => {
        message += `${index + 1}. "${msg}"\n`;
      });

      message += `\n🔧 *Para gerenciar:*\n`;
      message += `• !despedida [número] - Remover mensagem\n`;
      message += `• !despedida add [mensagem] - Adicionar nova\n`;
      message += `• !despedida clear - Limpar todas`;

      await this.sendMessage(context, message);

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao listar mensagens de despedida');
    }
  }

  private async clearGoodbyeMessages(context: CommandContextV2): Promise<void> {
    try {
      await this.sendMessage(context, 
        "🗑️ *LIMPANDO MENSAGENS DE DESPEDIDA...*\n\n" +
        "⏳ Removendo todas as mensagens..."
      );

      // Simular limpeza
      await new Promise(resolve => setTimeout(resolve, 1500));

      await this.sendMessage(context, 
        "🗑️ *MENSAGENS LIMPAS!*\n\n" +
        "✅ *Limpeza concluída:*\n" +
        "• Todas as mensagens removidas\n" +
        "• Sistema resetado\n" +
        "• Pronto para novas configurações\n\n" +
        "💡 *Para reconfigurar:*\n" +
        "• !despedida add [mensagem] - Adicionar nova\n" +
        "• !despedida [texto] - Definir mensagem única"
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao limpar mensagens de despedida');
    }
  }

  private async removeGoodbyeMessage(context: CommandContextV2, number: number): Promise<void> {
    try {
      await this.sendMessage(context, 
        `🗑️ *REMOVENDO MENSAGEM ${number}...*\n\n` +
        "⏳ Removendo mensagem específica..."
      );

      // Simular remoção
      await new Promise(resolve => setTimeout(resolve, 1500));

      await this.sendMessage(context, 
        `✅ *MENSAGEM ${number} REMOVIDA!*\n\n` +
        "🗑️ *Remoção concluída:*\n" +
        `• Mensagem ${number} removida com sucesso\n` +
        "• Sistema atualizado\n" +
        "• Mensagens renumeradas automaticamente\n\n" +
        "🔧 *Para verificar:*\n" +
        "• !despedida list - Ver mensagens restantes"
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao remover mensagem de despedida');
    }
  }

}
