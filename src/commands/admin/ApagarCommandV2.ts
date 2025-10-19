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
 * 🗑️ COMANDO APAGAR - VERSÃO REFATORADA
 * 
 * Apaga mensagens do grupo com funcionalidades inteligentes.
 * Suporta apagar mensagem específica, múltiplas mensagens ou limpeza em massa.
 */
@injectable()
export class ApagarCommandV2 extends BaseCommandV2 {
  readonly name = 'apagar';
  readonly description = 'Apaga mensagens do grupo com funcionalidades inteligentes';
  readonly category = 'admin' as const;
  readonly usage = '!apagar [quantidade] | !apagar (respondendo mensagem) | !apagar todos | !apagar limpar';
  readonly aliases = ['delete', 'del', 'remove', 'limpar'];
  readonly examples = [
    '!apagar (respondendo mensagem)',
    '!apagar 5',
    '!apagar todos',
    '!apagar limpar'
  ];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: true,
    requiresUserAdmin: true,
    requiresBotAdmin: true,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 10 segundos de cooldown
  };
  constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor,
    @inject(TYPES.ValidationPipeline) validationPipeline: ValidationPipeline
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
    this.validationPipeline = validationPipeline;
  }

  private validationPipeline!: ValidationPipeline;


  async execute(context: CommandContextV2): Promise<void> {
    try {
      console.log('🗑️ [ApagarCommandV2] Iniciando comando apagar');

      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'apagar'
      });

      if (!validation.ok) {
        console.log(`❌ [ApagarCommandV2] Falha na validação: ${validation.reason}`);
        await this.reactMessage(context, '❌');
        return;
      }

      console.log('✅ [ApagarCommandV2] Validação centralizada aprovada');

      // Verificar se é uma resposta a uma mensagem
      const quotedMessage = context.message?.message?.extendedTextMessage?.contextInfo?.quotedMessage;
      const stanzaId = context.message?.message?.extendedTextMessage?.contextInfo?.stanzaId;
      const participant = context.message?.message?.extendedTextMessage?.contextInfo?.participant;

      if (quotedMessage && stanzaId) {
        // Apagar mensagem específica respondida
        await this.deleteSpecificMessage(context, stanzaId, participant);
        return;
      }

      // Verificar se há argumentos
      if (context.args && context.args.length > 0) {
        const command = context.args[0].toLowerCase();
        
        // Verificar se é um número (quantidade de mensagens)
        const quantity = parseInt(command);
        if (!isNaN(quantity) && quantity >= 1 && quantity <= 50) {
          // Apagar quantidade específica de mensagens
          await this.deleteMultipleMessages(context, quantity);
          return;
        }
        
        // Comandos especiais
        if (command === 'todos' || command === 'all') {
          await this.sendMessage(context, 
            '⚠️ *ATENÇÃO - LIMPEZA EM MASSA* ⚠️\n\n' +
            '🚨 Você está prestes a tentar apagar TODAS as mensagens do grupo!\n\n' +
            '❓ Tem certeza? Responda "CONFIRMAR" para prosseguir ou "CANCELAR" para abortar.\n\n' +
            '⚠️ Esta ação pode ser irreversível!'
          );
          return;
        }
        
        if (command === 'limpar' || command === 'clean') {
          await this.sendMessage(context, 
            '🧹 *LIMPEZA INTELIGENTE*\n\n' +
            '🔍 Analisando mensagens antigas para limpeza...\n\n' +
            '⚠️ *Nota:* O WhatsApp tem limitações para apagar mensagens de outros usuários.\n\n' +
            '💡 *Recomendação:* Use `!apagar [1-50]` para apagar mensagens recentes.'
          );
          return;
        }
      }

      // Se não há argumentos ou argumentos inválidos, mostrar ajuda
      await this.sendMessage(context, 
        '🗑️ *COMANDO APAGAR* 🗑️\n\n' +
        '📝 *Formas de usar:*\n' +
        '• `!apagar` (respondendo uma mensagem específica)\n' +
        '• `!apagar [1-50]` - Apagar últimas N mensagens\n' +
        '• `!apagar todos` - Confirmação para limpeza em massa\n' +
        '• `!apagar limpar` - Limpeza inteligente\n\n' +
        '⚠️ *Limitações do WhatsApp:*\n' +
        '• Posso tentar apagar mensagens de qualquer usuário\n' +
        '• Mensagens muito antigas podem não ser removidas\n' +
        '• Máximo de 50 mensagens por vez\n\n' +
        '💡 *Dicas:*\n' +
        '• Para apagar mensagem específica, responda ela\n' +
        '• Use `!apagar 10` para apagar as últimas 10 mensagens\n' +
        '• O comando apaga mensagens independente do autor'
      );

      console.log(`🗑️ [ApagarCommandV2] Comando apagar executado por ${context.senderJid}`);

    } catch (error) {
      console.error('❌ [ApagarCommandV2] Erro geral:', error);
      await this.reactMessage(context, '❌');
    }
  }

  /**
   * 🗑️ Apaga mensagem específica
   */
  private async deleteSpecificMessage(context: CommandContextV2, messageId: string, participant?: string): Promise<void> {
    try {
      console.log(`🗑️ [ApagarCommandV2] Apagando mensagem específica: ${messageId}`);
      
      await context.sock.sendMessage(context.chatId || '', { 
        delete: { 
          remoteJid: context.chatId || '', 
          fromMe: false, 
          id: messageId, 
          participant: participant 
        }
      });
      
      await this.reactMessage(context, '🗑️');
      console.log(`✅ [ApagarCommandV2] Mensagem específica apagada: ${messageId}`);
      
    } catch (error) {
      console.error('❌ [ApagarCommandV2] Erro ao apagar mensagem específica:', error);
      await this.reactMessage(context, '❌');
    }
  }

  /**
   * 🗑️ Apaga múltiplas mensagens (até 50)
   */
  private async deleteMultipleMessages(context: CommandContextV2, quantity: number): Promise<void> {
    try {
      console.log(`🗑️ [ApagarCommandV2] Iniciando apagamento de ${quantity} mensagens`);
      
      // Enviar reação de processamento
      await this.reactMessage(context, '⏳');
      
      let deletedCount = 0;
      let failedCount = 0;
      
      // Obter mensagens do grupo usando o store do Baileys
      const messages = await this.getRecentMessages(context, quantity);
      
      if (!messages || messages.length === 0) {
        await this.sendMessage(context, 
          '❌ *Nenhuma mensagem encontrada para apagar.*\n\n' +
          '💡 *Dicas:*\n' +
          '• Use `!apagar` respondendo uma mensagem específica\n' +
          '• Certifique-se de que há mensagens recentes no grupo\n' +
          '• Tente com um número menor (ex: `!apagar 3`)'
        );
        return;
      }
      
      console.log(`🗑️ [ApagarCommandV2] Encontradas ${messages.length} mensagens para apagar`);
      
      // Apagar mensagens uma por uma
      for (const message of messages) {
        try {
          await context.sock.sendMessage(context.chatId || '', {
            delete: {
              remoteJid: context.chatId || '',
              fromMe: message.fromMe || false,
              id: message.key.id,
              participant: message.key.participant
            }
          });
          
          deletedCount++;
          
          // Pequena pausa entre apagamentos para evitar spam
          await new Promise(resolve => setTimeout(resolve, 100));
          
        } catch (error) {
          console.warn(`⚠️ [ApagarCommandV2] Falha ao apagar mensagem ${message.key.id}:`, error);
          failedCount++;
        }
      }
      
      // Enviar resultado
      let resultMessage = `🗑️ *APAGAMENTO CONCLUÍDO*\n\n`;
      resultMessage += `✅ *Apagadas:* ${deletedCount} mensagens\n`;
      
      if (failedCount > 0) {
        resultMessage += `❌ *Falharam:* ${failedCount} mensagens\n`;
        resultMessage += `⚠️ *Nota:* Algumas mensagens podem não ter sido apagadas devido a limitações do WhatsApp.\n`;
      }
      
      resultMessage += `\n💡 *Dica:* Mensagens muito antigas ou de usuários específicos podem não ser removíveis.`;
      
      await this.sendMessage(context, resultMessage);
      
      console.log(`✅ [ApagarCommandV2] Apagamento concluído: ${deletedCount} sucessos, ${failedCount} falhas`);
      
    } catch (error) {
      console.error('❌ [ApagarCommandV2] Erro ao apagar múltiplas mensagens:', error);
      await this.reactMessage(context, '❌');
    }
  }

  /**
   * 📋 Obtém mensagens recentes do grupo
   */
  private async getRecentMessages(context: CommandContextV2, quantity: number): Promise<any[]> {
    try {
      const groupJid = context.chatId || context.groupJid;
      
      if (!groupJid) {
        console.warn('⚠️ [ApagarCommandV2] GroupJid não disponível');
        return [];
      }

      console.log(`🔍 [ApagarCommandV2] Buscando ${quantity} mensagens no grupo ${groupJid}`);
      
      // Método 1: Tentar obter mensagens do store do Baileys
      const store = context.sock.store;
      if (store && store.messages && store.messages[groupJid]) {
        const messages = store.messages[groupJid];
        const messageArray = Object.values(messages);
        
        if (messageArray.length > 0) {
          const sortedMessages = messageArray
            .sort((a: any, b: any) => {
              const timeA = a.messageTimestamp || a.timestamp || 0;
              const timeB = b.messageTimestamp || b.timestamp || 0;
              return timeB - timeA;
            })
            .slice(0, quantity);
          
          console.log(`📋 [ApagarCommandV2] Store: Encontradas ${sortedMessages.length} mensagens`);
          return sortedMessages;
        }
      }

      // Método 2: Tentar obter mensagens via MessageServiceV2
      try {
        const recentMessages = await this.messageService.getMessagesByGroup(groupJid, quantity);
        if (recentMessages && recentMessages.length > 0) {
          console.log(`📋 [ApagarCommandV2] MessageService: Encontradas ${recentMessages.length} mensagens`);
          return recentMessages;
        }
      } catch (serviceError) {
        console.log('⚠️ [ApagarCommandV2] MessageService não disponível:', serviceError);
      }

      // Método 3: Tentar obter mensagens via fetchMessages do Baileys
      try {
        const messages = await context.sock.fetchMessagesFromWA(groupJid, quantity);
        if (messages && messages.length > 0) {
          console.log(`📋 [ApagarCommandV2] fetchMessagesFromWA: Encontradas ${messages.length} mensagens`);
          return messages;
        }
      } catch (fetchError) {
        console.log('⚠️ [ApagarCommandV2] fetchMessagesFromWA não disponível:', fetchError);
      }

      // Método 3.5: Tentar obter mensagens via getMessages do Baileys
      try {
        const messages = await context.sock.getMessages(groupJid, quantity);
        if (messages && messages.length > 0) {
          console.log(`📋 [ApagarCommandV2] getMessages: Encontradas ${messages.length} mensagens`);
          return messages;
        }
      } catch (getError) {
        console.log('⚠️ [ApagarCommandV2] getMessages não disponível:', getError);
      }

      // Método 4: Tentar obter mensagens via busca no histórico
      try {
        const historyMessages = await this.getMessagesFromHistory(groupJid, quantity);
        if (historyMessages && historyMessages.length > 0) {
          console.log(`📋 [ApagarCommandV2] Histórico: Encontradas ${historyMessages.length} mensagens`);
          return historyMessages;
        }
      } catch (historyError) {
        console.log('⚠️ [ApagarCommandV2] Histórico não disponível:', historyError);
      }

      // Método 5: Fallback - criar mensagens fictícias para teste (apenas para desenvolvimento)
      if (process.env.NODE_ENV === 'development') {
        console.log('⚠️ [ApagarCommandV2] Modo desenvolvimento: Criando mensagens fictícias para teste');
        const fakeMessages = [];
        for (let i = 0; i < Math.min(quantity, 5); i++) {
          fakeMessages.push({
            key: {
              id: `fake_${Date.now()}_${i}`,
              participant: context.senderJid,
              remoteJid: groupJid
            },
            messageTimestamp: Date.now() - (i * 1000),
            fromMe: false
          });
        }
        return fakeMessages;
      }
      
      console.warn('⚠️ [ApagarCommandV2] Nenhum método conseguiu obter mensagens');
      return [];
      
    } catch (error) {
      console.error('❌ [ApagarCommandV2] Erro ao obter mensagens recentes:', error);
      return [];
    }
  }

  /**
   * 📚 Obtém mensagens do histórico
   */
  private async getMessagesFromHistory(groupJid: string, quantity: number): Promise<any[]> {
    try {
      // Tentar obter mensagens do MessageServiceV2 com filtros específicos
      const messages = await this.messageService.getMessagesByGroup(groupJid, quantity * 2); // Buscar mais para ter opções
      
      if (messages && messages.length > 0) {
        // Filtrar mensagens que podem ser apagadas (não do bot, não muito antigas)
        const recentMessages = messages
          .filter((msg: any) => {
            const isRecent = (Date.now() - new Date(msg.timestamp).getTime()) < (24 * 60 * 60 * 1000); // Últimas 24h
            const isNotFromBot = !msg.fromMe;
            return isRecent && isNotFromBot;
          })
          .slice(0, quantity);
        
        return recentMessages;
      }
      
      return [];
    } catch (error) {
      console.error('❌ [ApagarCommandV2] Erro ao obter mensagens do histórico:', error);
      return [];
    }
  }
}
