import { CommandContextV2 } from '@/core/BaseCommandV2';

// Re-exportar CommandContextV2 para compatibilidade
export { CommandContextV2 };
import { UserServiceV2 } from '@/services/v2/UserServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';

/**
 * 🎮 Classe base para todos os comandos V2
 * Fornece funcionalidades comuns e estrutura padronizada
 */
export abstract class BaseCommandV2 {
  protected readonly name: string;
  protected readonly aliases: string[];
  protected readonly description: string;
  protected readonly userService: UserServiceV2;
  protected readonly messageService: MessageServiceV2;
  protected readonly commandLogService: CommandLogServiceV2;
  protected readonly statsService: StatsServiceV2;
  protected readonly performanceMonitor: PerformanceMonitor;

  constructor(
    name: string,
    aliases: string[] = [],
    description: string = '',
    userService: UserServiceV2,
    messageService: MessageServiceV2,
    commandLogService: CommandLogServiceV2,
    statsService: StatsServiceV2,
    performanceMonitor: PerformanceMonitor
  ) {
    this.name = name;
    this.aliases = aliases;
    this.description = description;
    this.userService = userService;
    this.messageService = messageService;
    this.commandLogService = commandLogService;
    this.statsService = statsService;
    this.performanceMonitor = performanceMonitor;
  }

  /**
   * 🚀 EXECUTA O COMANDO
   */
  abstract execute(context: CommandContextV2): Promise<void>;

  /**
   * 📤 ENVIA MENSAGEM SIMPLES
   */
  async sendMessage(
    context: CommandContextV2,
    message: string,
    options: any = {}
  ): Promise<void> {
    try {
      await context.sock.sendMessage(context.chatId, { text: message });
      console.log(`✅ [${this.name}] Mensagem enviada: ${message.substring(0, 50)}...`);
    } catch (error) {
      console.error(`❌ [${this.name}] Erro ao enviar mensagem:`, error);
    }
  }

  /**
   * 📤 ENVIA MENSAGEM COM MENÇÕES (SIMPLIFICADO)
   */
  async sendMessageWithMentions(
    context: CommandContextV2,
    message: string,
    mentions: string[] = []
  ): Promise<void> {
    try {
      // Normalizar JIDs para @s.whatsapp.net
      const normalizedMentions = mentions.map(jid => this.normalizeJid(jid));
      
      if (normalizedMentions && normalizedMentions.length > 0) {
        await context.sock.sendMessage(context.chatId, {
          text: message,
          mentions: normalizedMentions
        });
        console.log(`✅ [${this.name}] Mensagem enviada com ${normalizedMentions.length} menções`);
      } else {
        await context.sock.sendMessage(context.chatId, { text: message });
        console.log(`✅ [${this.name}] Mensagem enviada sem menções`);
      }
    } catch (error) {
      console.error(`❌ [${this.name}] Erro ao enviar mensagem com menções:`, error);
      // Fallback: tentar sem menções
      try {
        await context.sock.sendMessage(context.chatId, { text: message });
        console.log(`⚠️ [${this.name}] Mensagem enviada sem menções (fallback)`);
      } catch (fallbackError) {
        console.error(`❌ [${this.name}] Erro no fallback:`, fallbackError);
      }
    }
  }

  /**
   * 🎯 ENVIA MENSAGEM COM QUOTED (RESPOSTA) - BAILEYS V7
   * Responde à mensagem original mantendo contexto da conversa
   */
  async sendQuotedMessage(
    context: CommandContextV2,
    message: string,
    mentions: string[] = []
  ): Promise<void> {
    try {
      console.log(`📨 [${this.name}] Enviando mensagem quoted...`);
      
      // Normalizar JIDs para @s.whatsapp.net
      const normalizedMentions = mentions.map(jid => this.normalizeJid(jid));
      
      const messageOptions: any = {
        text: message,
        contextInfo: {
          quotedMessage: context.message.message, // Conteúdo da mensagem original
          mentionedJid: normalizedMentions // Array de JIDs mencionados
        }
      };

      // Adicionar menções se fornecidas
      if (normalizedMentions && normalizedMentions.length > 0) {
        messageOptions.mentions = normalizedMentions;
        console.log(`📨 [${this.name}] Com ${normalizedMentions.length} menções`);
      }

      await context.sock.sendMessage(context.chatId, messageOptions);
      console.log(`✅ [${this.name}] Mensagem quoted enviada com sucesso!`);
      
    } catch (error) {
      console.error(`❌ [${this.name}] Erro ao enviar mensagem quoted:`, error);
      
      // Fallback: tentar sem quoted
      try {
        console.log(`⚠️ [${this.name}] Tentando fallback sem quoted...`);
        await this.sendMessageWithMentions(context, message, mentions);
      } catch (fallbackError) {
        console.error(`❌ [${this.name}] Erro no fallback:`, fallbackError);
      }
    }
  }

  /**
   * 🎯 ENVIA MENSAGEM COM QUOTED E MENÇÃO DO REMETENTE
   * Responde mencionando quem enviou a mensagem original
   */
  async sendQuotedMessageWithSenderMention(
    context: CommandContextV2,
    message: string,
    customMentions: string[] = []
  ): Promise<void> {
    try {
      console.log(`📨 [${this.name}] Enviando mensagem quoted com menção do remetente...`);
      
      // 🎯 BAILEYS V7: Usar participant || participantAlt para identificar remetente
      const senderJid = context.message?.key?.participant || context.message?.key?.participantAlt || context.senderJid;
      
      if (!senderJid) {
        console.warn(`⚠️ [${this.name}] Não foi possível identificar o remetente, enviando sem menção`);
        await this.sendQuotedMessage(context, message, customMentions);
        return;
      }
      
      // Normalizar JID do remetente
      const normalizedSenderJid = this.normalizeJid(senderJid);
      
      // Normalizar menções customizadas
      const normalizedCustomMentions = customMentions.map(jid => this.normalizeJid(jid));
      
      // Combinar menções: remetente + menções customizadas
      const allMentions = [normalizedSenderJid, ...normalizedCustomMentions].filter((mention, index, arr) => 
        mention && arr.indexOf(mention) === index // Remove duplicatas
      );

      await this.sendQuotedMessage(context, message, allMentions);
      
    } catch (error) {
      console.error(`❌ [${this.name}] Erro ao enviar mensagem quoted com menção:`, error);
      
      // Fallback: enviar sem menções
      try {
        await this.sendQuotedMessage(context, message);
      } catch (fallbackError) {
        console.error(`❌ [${this.name}] Erro no fallback:`, fallbackError);
      }
    }
  }

  /**
   * 🎯 REAGE À MENSAGEM
   */
  async reactMessage(context: CommandContextV2, emoji: string): Promise<void> {
    try {
      await context.sock.sendMessage(context.chatId, {
        react: {
          text: emoji,
          key: context.message.key
        }
      });
    } catch (error) {
      console.error(`❌ [${this.name}] Erro ao reagir:`, error);
    }
  }

  /**
   * ❌ TRATA ERROS
   */
  async handleError(context: CommandContextV2, error: any, message: string): Promise<void> {
    console.error(`❌ [${this.name}] ${message}:`, error);
    try {
      await this.sendMessage(context, `❌ *Erro:* ${message}`);
    } catch (sendError) {
      console.error(`❌ [${this.name}] Erro ao enviar mensagem de erro:`, sendError);
    }
  }

  /**
   * 🎯 Normalizar JID para @s.whatsapp.net
   * 
   * @param jid - JID a ser normalizado
   * @returns JID normalizado no formato correto
   */
  protected normalizeJid(jid: string): string {
    // Se já tem @s.whatsapp.net, retornar como está
    if (jid.includes('@s.whatsapp.net')) {
      return jid;
    }
    
    // Se é apenas número, adicionar @s.whatsapp.net
    if (/^\d+$/.test(jid)) {
      return `${jid}@s.whatsapp.net`;
    }
    
    // Se tem @ mas não é @s.whatsapp.net, substituir
    if (jid.includes('@')) {
      const numero = jid.split('@')[0];
      return `${numero}@s.whatsapp.net`;
    }
    
    // Retornar como está se não conseguir determinar
    return jid;
  }
}
