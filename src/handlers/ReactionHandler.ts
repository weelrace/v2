import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { EventServiceV2 } from '@/services/v2/EventServiceV2';

/**
 * 🎭 REACTION HANDLER - Sistema de Reações Automáticas
 * 
 * Sistema com dependência de EventServiceV2 para funcionalidade completa
 */

@injectable()
export class ReactionHandler {
  constructor(
    @inject(TYPES.EventServiceV2) private eventService: EventServiceV2
  ) {}

  /**
   * 🎭 Processar reação em mensagem
   */
  async handleReaction(context: {
    messageId: string;
    reactorId: string;
    emoji: string;
    groupJid: string;
    sock: any;
  }): Promise<void> {
    try {
      // Emojis que indicam confirmação de presença
      const confirmEmojis = ['👍', '✅', '🎉', '🔥', '💯', '👌', '🟢', '⭐'];
      const cancelEmojis = ['👎', '❌', '😞', '🔴', '💔', '🚫'];

      const { messageId, reactorId, emoji, groupJid, sock } = context;

      // Buscar evento pela messageId
      const event = await this.findEventByMessageId(messageId);
      if (!event) return;

      // Verificar se é emoji de confirmação
      if (confirmEmojis.includes(emoji)) {
        await this.handleConfirmationReaction(event, reactorId, sock, groupJid);
      }
      // Verificar se é emoji de cancelamento
      else if (cancelEmojis.includes(emoji)) {
        await this.handleCancellationReaction(event, reactorId, sock, groupJid);
      }

    } catch (error) {
      console.error('❌ [ReactionHandler] Erro ao processar reação:', error);
    }
  }

  /**
   * ✅ Processar reação de confirmação
   */
  private async handleConfirmationReaction(
    event: any,
    reactorId: string,
    sock: any,
    groupJid: string
  ): Promise<void> {
    try {
      // Verificar se já está confirmado
      if (event.confirmed.includes(reactorId)) {
        // Reagir com emoji de "já confirmado"
        await sock.sendMessage(groupJid, {
          react: {
            text: '✅',
            key: {
              remoteJid: groupJid,
              fromMe: false,
              id: event.messageId
            }
          }
        });
        return;
      }

      // Confirmar participação
      const success = await this.eventService.confirmParticipation(event.code, reactorId);
      if (success) {
        // Atualizar mensagem do evento
        await this.updateEventMessage(event, sock, groupJid);
        
        // Reagir com emoji de sucesso
        await sock.sendMessage(groupJid, {
          react: {
            text: '✅',
            key: {
              remoteJid: groupJid,
              fromMe: false,
              id: event.messageId
            }
          }
        });
      }

    } catch (error) {
      console.error('❌ [ReactionHandler] Erro ao processar confirmação:', error);
    }
  }

  /**
   * ❌ Processar reação de cancelamento
   */
  private async handleCancellationReaction(
    event: any,
    reactorId: string,
    sock: any,
    groupJid: string
  ): Promise<void> {
    try {
      // Verificar se está confirmado
      if (!event.confirmed.includes(reactorId)) {
        // Reagir com emoji de "não confirmado"
        await sock.sendMessage(groupJid, {
          react: {
            text: '❌',
            key: {
              remoteJid: groupJid,
              fromMe: false,
              id: event.messageId
            }
          }
        });
        return;
      }

      // Cancelar participação
      const success = await this.eventService.cancelParticipation(event.code, reactorId);
      if (success) {
        // Atualizar mensagem do evento
        await this.updateEventMessage(event, sock, groupJid);
        
        // Reagir com emoji de sucesso
        await sock.sendMessage(groupJid, {
          react: {
            text: '❌',
            key: {
              remoteJid: groupJid,
              fromMe: false,
              id: event.messageId
            }
          }
        });
      }

    } catch (error) {
      console.error('❌ [ReactionHandler] Erro ao processar cancelamento:', error);
    }
  }

  /**
   * 🔍 Buscar evento pela messageId
   */
  private async findEventByMessageId(messageId: string): Promise<any> {
    try {
      // Buscar no banco de dados por messageId
      const event = await this.eventService.getEventByMessageId(messageId);
      return event;
    } catch (error) {
      console.error('❌ [ReactionHandler] Erro ao buscar evento:', error);
      return null;
    }
  }

  /**
   * 📝 Atualizar mensagem do evento
   */
  private async updateEventMessage(event: any, sock: any, groupJid: string): Promise<void> {
    try {
      // Buscar evento atualizado do banco
      const updatedEvent = await this.eventService.getEventByCode(event.eventId);
      if (!updatedEvent) return;

      // Construir mensagem atualizada
      let message = `🎊 *ROLE #${updatedEvent.eventId}* 🎊\n\n`;
      message += `📋 *${updatedEvent.texto}*\n\n`;
      message += `👑 *Organizador:* ${updatedEvent.criador.nome.split('@')[0]}\n`;
      message += `📸 *Imagem:* ${updatedEvent.foto ? 'Sim' : 'Não'}\n\n`;
      message += `👥 *Confirmados (${updatedEvent.confirmados.length}):*\n`;
      
      if (updatedEvent.confirmados.length === 0) {
        message += `Nenhum participante confirmado ainda.\n`;
      } else {
        updatedEvent.confirmados.forEach((participant: any, index: any) => {
          const userName = participant?.nome?.split('@')[0] || 'Desconhecido';
          const emoji = participant.jid === updatedEvent.criador.jid ? '👑' : '👤';
          message += `${index + 1}. ${emoji} @${userName}\n`;
        });
      }

      message += `\n❌ *Desistentes (${updatedEvent.desistentes.length}):*\n`;
      if (updatedEvent.desistentes.length === 0) {
        message += `Nenhum desistente.\n`;
      } else {
        updatedEvent.desistentes.forEach((participant: any, index: any) => {
          const userName = participant?.nome?.split('@')[0] || 'Desconhecido';
          message += `${index + 1}. 👤 @${userName}\n`;
        });
      }

      message += `\n🎯 *COMO PARTICIPAR:*\n`;
      message += `✅ Reaja com 👍 para confirmar\n`;
      message += `❌ Reaja com 👎 para cancelar\n\n`;
      message += `📊 *Status:* Role ativo`;

      // Preparar array de menções
      const mentions = [
        ...updatedEvent.confirmados.map(p => p.jid),
        ...updatedEvent.desistentes.map(p => p.jid)
      ];

      // Tentar editar mensagem
      try {
        await sock.sendMessage(groupJid, {
          edit: updatedEvent.messageId,
          text: message,
          mentions: mentions
        });
      } catch (editError) {
        // Se não conseguir editar (tempo expirado), salvar no banco mesmo assim
        console.log('⏰ [ReactionHandler] Tempo de edição expirado, dados salvos no banco');
        
        // Atualizar o messageId para undefined para indicar que não pode mais editar
        await this.eventService.updateEvent(updatedEvent.eventId, updatedEvent.grupoId, { messageId: undefined });
      }

    } catch (error) {
      console.error('❌ [ReactionHandler] Erro ao atualizar mensagem:', error);
    }
  }
}
