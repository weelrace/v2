import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { QuotedMessageUtils } from '@/utils/QuotedMessageUtils';
import { MentionUtils } from '@/utils/MentionUtils';

/**
 * 🎯 COMANDO DEMO BAILEYS V7 - EXEMPLO COMPLETO
 * 
 * Demonstra todas as boas práticas do Baileys v7:
 * - Mensagens quoted (respostas)
 * - Menções com fallback para LIDs
 * - Identificação correta de participantes
 * - Tratamento de múltiplas menções
 * - Uso de pushName
 * 
 * @author Wellington
 * @version 1.0.0
 */
@injectable()
export class DemoBaileysV7CommandV2 extends BaseCommandV2 {
  readonly name = 'demobaileys';
  readonly description = 'Demonstra as boas práticas do Baileys v7';
  readonly category = 'utils' as const;
  readonly usage = '!demobaileys [opção]';
  readonly aliases = ['demobaileys', 'demo'];
  readonly examples = [
    '!demobaileys',
    '!demobaileys quoted',
    '!demobaileys mentions @usuario1 @usuario2',
    '!demobaileys sender'
  ];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: true,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 5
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
        command: 'demobaileysv7'
      });

      if (!validation.ok) {
        console.log(`❌ [DemoBaileysV7CommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [DemoBaileysV7CommandV2] Validação centralizada aprovada');
      
      const option = context.args?.[0]?.toLowerCase() || 'help';
      
      switch (option) {
        case 'quoted':
          await this.demoQuotedMessages(context);
          break;
        case 'mentions':
          await this.demoMentions(context);
          break;
        case 'sender':
          await this.demoSenderIdentification(context);
          break;
        case 'multiple':
          await this.demoMultipleMentions(context);
          break;
        case 'fallback':
          await this.demoFallback(context);
          break;
        case 'help':
        default:
          await this.showHelp(context);
      }

    } catch (error) {
      await this.handleError(context, error, 'Erro ao executar demo Baileys v7');
    }
  }

  /**
   * 🎯 Demonstra mensagens quoted
   */
  private async demoQuotedMessages(context: CommandContextV2): Promise<void> {
    await this.reactMessage(context, '📨');
    
    // 🎯 BAILEYS V7: Usar QuotedMessageUtils para resposta quoted
    await QuotedMessageUtils.sendQuotedMessageWithSenderMention(
      context.sock,
      context.chatId,
      context.message,
      '📨 *Esta é uma mensagem quoted!*\n\n' +
      '✅ Mantém referência à mensagem original\n' +
      '🎯 Usuário mencionado automaticamente\n' +
      '💬 Contexto da conversa preservado',
      context.userName
    );
  }

  /**
   * 🎯 Demonstra menções com fallback
   */
  private async demoMentions(context: CommandContextV2): Promise<void> {
    await this.reactMessage(context, '🎯');
    
    // 🎯 BAILEYS V7: Extrair menções da mensagem original
    const mentionedJids = QuotedMessageUtils.extractMentionsFromMessage(context.message);
    
    if (mentionedJids.length === 0) {
      await this.sendMessage(context, 
        '❌ *Você precisa mencionar alguém!*\n\n' +
        '*Uso:* `!demobaileys mentions @usuario`\n' +
        '*Exemplo:* `!demobaileys mentions @amigo`'
      );
      return;
    }

    const targetJid = mentionedJids[0];
    
    // 🎯 BAILEYS V7: Usar MentionUtils com fallback para LIDs
    await MentionUtils.sendMentionMessage(
      context.sock,
      context.chatId,
      '🎯 *@usr foi mencionado com sucesso!*\n\n' +
      '✅ Fallback automático para LIDs\n' +
      '🔄 Suporte a @s.whatsapp.net e @lid\n' +
      '🚀 Identificação robusta de usuários',
      targetJid
    );
  }

  /**
   * 🎯 Demonstra identificação de remetente
   */
  private async demoSenderIdentification(context: CommandContextV2): Promise<void> {
    await this.reactMessage(context, '👤');
    
    // 🎯 BAILEYS V7: Identificar remetente usando participant || participantAlt
    const senderJid = QuotedMessageUtils.identifySender(context.message);
    const chatJid = QuotedMessageUtils.identifyChat(context.message);
    
    const info = `👤 *INFORMAÇÕES DO REMETENTE:*\n\n` +
      `🆔 *JID:* \`${senderJid || 'Não identificado'}\`\n` +
      `💬 *Chat:* \`${chatJid || 'Não identificado'}\`\n` +
      `👤 *Nome:* \`${context.userName}\`\n` +
      `🏷️ *PushName:* \`${context.message?.pushName || 'Não disponível'}\`\n` +
      `📱 *Participant:* \`${context.message?.key?.participant || 'N/A'}\`\n` +
      `🔄 *ParticipantAlt:* \`${context.message?.key?.participantAlt || 'N/A'}\`\n` +
      `🌐 *RemoteJid:* \`${context.message?.key?.remoteJid || 'N/A'}\`\n` +
      `🔄 *RemoteJidAlt:* \`${context.message?.key?.remoteJidAlt || 'N/A'}\``;
    
    await this.sendMessage(context, info);
  }

  /**
   * 🎯 Demonstra múltiplas menções
   */
  private async demoMultipleMentions(context: CommandContextV2): Promise<void> {
    await this.reactMessage(context, '👥');
    
    // 🎯 BAILEYS V7: Extrair todas as menções
    const mentionedJids = QuotedMessageUtils.extractMentionsFromMessage(context.message);
    
    if (mentionedJids.length === 0) {
      await this.sendMessage(context, 
        '❌ *Você precisa mencionar pelo menos um usuário!*\n\n' +
        '*Uso:* `!demobaileys multiple @usuario1 @usuario2`\n' +
        '*Exemplo:* `!demobaileys multiple @amigo1 @amigo2`'
      );
      return;
    }

    if (mentionedJids.length === 1) {
      await this.sendMessage(context, 
        '⚠️ *Mencione pelo menos 2 usuários para ver o demo de múltiplas menções!*\n\n' +
        '*Uso:* `!demobaileys multiple @usuario1 @usuario2`'
      );
      return;
    }

    // 🎯 BAILEYS V7: Usar MentionUtils para múltiplas menções
    const message = `👥 *MÚLTIPLAS MENÇÕES DEMONSTRADAS!*\n\n` +
      `✅ ${mentionedJids.length} usuários mencionados\n` +
      `🎯 Fallback automático para LIDs\n` +
      `🔄 Suporte robusto a diferentes tipos de JID\n` +
      `🚀 Processamento otimizado`;
    
    await MentionUtils.sendMultipleMentionMessage(
      context.sock,
      context.chatId,
      message,
      mentionedJids
    );
  }

  /**
   * 🎯 Demonstra sistema de fallback
   */
  private async demoFallback(context: CommandContextV2): Promise<void> {
    await this.reactMessage(context, '🔄');
    
    const fallbackInfo = `🔄 *SISTEMA DE FALLBACK DEMONSTRADO:*\n\n` +
      `1️⃣ *Primeira tentativa:* @s.whatsapp.net\n` +
      `2️⃣ *Segunda tentativa:* @lid (se disponível)\n` +
      `3️⃣ *Fallback final:* Sem menções\n\n` +
      `✅ *Vantagens:*\n` +
      `• Compatibilidade máxima\n` +
      `• Funciona com LIDs e números\n` +
      `• Nunca falha completamente\n` +
      `• Logs detalhados para debug`;
    
    await this.sendMessage(context, fallbackInfo);
  }

  /**
   * 📚 Mostra ajuda do comando
   */
  private async showHelp(context: CommandContextV2): Promise<void> {
    await this.reactMessage(context, '📚');
    
    const helpMessage = `📚 *DEMO BAILEYS V7 - AJUDA COMPLETA*\n\n` +
      `🎯 *Este comando demonstra as boas práticas do Baileys v7:*\n\n` +
      `📨 *quoted* - Mensagens quoted (respostas)\n` +
      `🎯 *mentions* - Menções com fallback\n` +
      `👤 *sender* - Identificação de remetente\n` +
      `👥 *multiple* - Múltiplas menções\n` +
      `🔄 *fallback* - Sistema de fallback\n\n` +
      `*Exemplos:*\n` +
      `• \`!demobaileys quoted\`\n` +
      `• \`!demobaileys mentions @usuario\`\n` +
      `• \`!demobaileys multiple @user1 @user2\`\n\n` +
      `✅ *Recursos demonstrados:*\n` +
      `• participant || participantAlt\n` +
      `• remoteJid || remoteJidAlt\n` +
      `• Mensagens quoted\n` +
      `• Fallback para LIDs\n` +
      `• Identificação robusta`;
    
    await this.sendMessage(context, helpMessage);
  }
}
