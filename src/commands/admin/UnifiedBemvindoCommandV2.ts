import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { UnifiedWelcomeServiceV2 } from '@/services/v2/UnifiedWelcomeServiceV2';

/**
 * 👋 COMANDO BEMVINDO UNIFICADO - VERSÃO FINAL
 * 
 * Sistema completo de boas-vindas com configuração automática.
 * Mantém 100% de compatibilidade com o sistema antigo.
 */

@injectable()
export class UnifiedBemvindoCommandV2 extends BaseCommandV2 {
  readonly name = 'bemvindo' as const;
  readonly description = 'Sistema completo de boas-vindas automáticas';
  readonly category = 'admin' as const;
  readonly usage = '!bemvindo [texto] | !bemvindo on/off | !bemvindo reset | !bemvindo preview';
  readonly aliases = ['welcome', 'boasvindas', 'boas-vindas', 'boas vindas'];
  readonly examples = [
    '!bemvindo',
    '!bemvindo on',
    '!bemvindo off',
    '!bemvindo Olá [@usr], bem-vindo ao [ndg]! 🎉',
    '!bemvindo reset',
    '!bemvindo preview'
  ];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: true,
    requiresUserAdmin: true,
    requiresBotAdmin: false,
    cooldown: 0
  };

  

  constructor(
    @inject(TYPES.GroupServiceV2) groupService: any,
    @inject(TYPES.MemberServiceV2) memberService: any,
    @inject(TYPES.MessageServiceV2) messageService: any,
    @inject(TYPES.CommandLogServiceV2) commandLogService: any,
    @inject(TYPES.StatsServiceV2) statsService: any,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: any,
    @inject(TYPES.UnifiedWelcomeServiceV2) private unifiedWelcomeService: UnifiedWelcomeServiceV2,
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
        command: 'unifiedbemvindo'
      });

      if (!validation.ok) {
        console.log(`❌ [UnifiedBemvindoCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [UnifiedBemvindoCommandV2] Validação centralizada aprovada');
      
      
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
          await this.activateWelcome(context);
          break;
        case 'off':
          await this.deactivateWelcome(context);
          break;
        case 'reset':
          await this.resetWelcome(context);
          break;
        case 'preview':
          await this.previewWelcome(context);
          break;
        default:
          // Extrair apenas o texto após o comando
          const messageText = text?.replace(/^!bemvindo\s+/, '') || '';
          await this.setWelcomeMessage(context, messageText);
          break;
      }

    } catch (error) {
      await this.handleError(context, error, 'Erro ao configurar boas-vindas');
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
      
      const status = settings.welcomeEnabled ? '✅ *ATIVO*' : '❌ *INATIVO*';
      const message = settings.welcomeMessage || 'Mensagem padrão';
      
      const response = `🎉 *SISTEMA DE BOAS-VINDAS*\n\n` +
        `📊 *Status:* ${status}\n` +
        `📝 *Mensagem atual:*\n\`\`\`${message}\`\`\`\n\n` +
        `🔧 *Comandos disponíveis:*\n` +
        `• \`!bemvindo on\` - Ativar sistema\n` +
        `• \`!bemvindo off\` - Desativar sistema\n` +
        `• \`!bemvindo [texto]\` - Configurar mensagem\n` +
        `• \`!bemvindo reset\` - Resetar para padrão\n` +
        `• \`!bemvindo preview\` - Ver preview\n\n` +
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
   * ✅ Ativar boas-vindas
   */
  private async activateWelcome(context: CommandContextV2): Promise<void> {
    try {
      const groupId = context.groupJid || context.chatId;
      if (!groupId) return;

      await this.unifiedWelcomeService.setWelcomeEnabled(groupId, true);

      await this.sendMessage(context, 
        '✅ *Sistema de boas-vindas ativado!*\n\n' +
        '🎉 Agora todos os novos membros receberão boas-vindas automáticas.'
      );

    } catch (error) {
      await this.handleError(context, error, 'Erro ao ativar boas-vindas');
    }
  }

  /**
   * ❌ Desativar boas-vindas
   */
  private async deactivateWelcome(context: CommandContextV2): Promise<void> {
    try {
      const groupId = context.groupJid || context.chatId;
      if (!groupId) return;

      await this.unifiedWelcomeService.setWelcomeEnabled(groupId, false);

      await this.sendMessage(context, 
        '❌ *Sistema de boas-vindas desativado!*\n\n' +
        '🔇 Novos membros não receberão mais boas-vindas automáticas.'
      );

    } catch (error) {
      await this.handleError(context, error, 'Erro ao desativar boas-vindas');
    }
  }

  /**
   * 🔄 Resetar para padrão
   */
  private async resetWelcome(context: CommandContextV2): Promise<void> {
    try {
      const groupId = context.groupJid || context.chatId;
      if (!groupId) return;

      const defaultMessage = '👋 Olá [@usr],  BEM-VINDO AO [ndg]! 🎉[br]📝 Apresente-se para a família [ndg]:\n✨ Nome/apelido:\n🎂 Idade:\n🏡 Onde mora:\n🎯 O que mais curte:\n🌈 Sexualidade:\n💞 Relacionamento:\n📩 Privado: ON/OFF[br]📷 Não esqueça da foto com visualização normal![br]⚠️ Não esqueça de ler as regras! ⚠️';

      await this.unifiedWelcomeService.setWelcomeMessage(groupId, defaultMessage);
      await this.unifiedWelcomeService.setWelcomeEnabled(groupId, true);

      await this.sendMessage(context, 
        '🔄 *Sistema de boas-vindas resetado!*\n\n' +
        '✅ Configurações restauradas para o padrão.\n' +
        '✅ Sistema ativado automaticamente.'
      );

    } catch (error) {
      await this.handleError(context, error, 'Erro ao resetar boas-vindas');
    }
  }

  /**
   * 👁️ Preview da mensagem
   */
  private async previewWelcome(context: CommandContextV2): Promise<void> {
    try {
      const groupId = context.groupJid || context.chatId;
      if (!groupId) return;

      const settings = await this.unifiedWelcomeService.getGroupSettings(groupId);
      const message = settings.welcomeMessage || 'Mensagem padrão';

      // Criar contexto real para preview
      const previewContext = {
        participantId: context.senderJid || 'usuario@s.whatsapp.net',
        groupName: context.groupName || 'Grupo',
        participantCount: 25,
        groupId,
        userName: 'UsuarioTeste'
      };

      // Processar mensagem com tags
      const processedMessages = this.processMessageWithTags(message, previewContext);
      
      let previewText = '👁️ *PREVIEW DA MENSAGEM DE BOAS-VINDAS*\n\n';
      
      for (const processedMessage of processedMessages) {
        previewText += `\`\`\`${processedMessage.text}\`\`\`\n\n`;
      }

      previewText += '🏷️ *Tags processadas:*\n' +
        '• `[@usr]` → @UsuarioTeste\n' +
        '• `[ndg]` → Grupo de Teste\n' +
        '• `[data]` → ' + new Date().toLocaleDateString('pt-BR') + '\n' +
        '• `[hora]` → ' + new Date().toLocaleTimeString('pt-BR') + '\n' +
        '• `[contador]` → 25';

      await this.sendMessage(context, previewText);

    } catch (error) {
      await this.handleError(context, error, 'Erro ao gerar preview');
    }
  }

  /**
   * 📝 Configurar mensagem de boas-vindas
   */
  private async setWelcomeMessage(context: CommandContextV2, message: string): Promise<void> {
    try {
      const groupId = context.groupJid || context.chatId;
      if (!groupId) return;

      if (!message || message.trim().length === 0) {
        await this.sendMessage(context, 
          '❌ *Mensagem não pode estar vazia!*\n\n' +
          '💡 Use: `!bemvindo Sua mensagem aqui`'
        );
        return;
      }

      await this.unifiedWelcomeService.setWelcomeMessage(groupId, message);
      await this.unifiedWelcomeService.setWelcomeEnabled(groupId, true);

      await this.sendMessage(context, 
        '✅ *Mensagem de boas-vindas configurada!*\n\n' +
        '📝 *Nova mensagem:*\n' +
        `\`\`\`${message}\`\`\`\n\n` +
        '✅ Sistema ativado automaticamente.\n' +
        '👁️ Use `!bemvindo preview` para ver como ficará.'
      );

    } catch (error) {
      await this.handleError(context, error, 'Erro ao configurar mensagem');
    }
  }

  /**
   * 🏷️ Processar mensagem com tags (método auxiliar)
   */
  private processMessageWithTags(message: string, context: any): { text: string; media?: { type: 'image' | 'video'; url: string } }[] {
    const messages: { text: string; media?: { type: 'image' | 'video'; url: string } }[] = [];
    
    // Dividir mensagem por [br]
    const parts = message.split('[br]');
    
    for (const part of parts) {
      let processedText = part.trim();
      
      if (!processedText) continue;

      // Processar tags básicas
      const normalizedParticipantId = context.participantId.split('@')[0];
      processedText = processedText.replace(/\[@usr\]/g, `@${normalizedParticipantId}`);
      processedText = processedText.replace(/\[@usuario\]/g, `@${normalizedParticipantId}`);
      processedText = processedText.replace(/\[ndg\]/g, context.groupName);
      processedText = processedText.replace(/\[grupo\]/g, context.groupName);
      processedText = processedText.replace(/\[data\]/g, new Date().toLocaleDateString('pt-BR'));
      processedText = processedText.replace(/\[hora\]/g, new Date().toLocaleTimeString('pt-BR', { 
        hour: '2-digit', 
        minute: '2-digit' 
      }));
      processedText = processedText.replace(/\[contador\]/g, context.participantCount.toString());

      // Verificar se há mídia
      const mediaMatch = processedText.match(/\[(imagem|video):([^\]]+)\]/);
      if (mediaMatch) {
        const [, mediaType, url] = mediaMatch;
        processedText = processedText.replace(/\[(imagem|video):([^\]]+)\]/g, '');
        
        messages.push({
          text: processedText.trim(),
          media: {
            type: mediaType as 'image' | 'video',
            url: url.trim()
          }
        });
      } else {
        messages.push({
          text: processedText
        });
      }
    }

    return messages;
  }
}
