import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { EventServiceV2 } from '@/services/v2/EventServiceV2';
import { WASocket } from '@whiskeysockets/baileys';

/**
 * 🎊 EVENT REACTION HANDLER V2
 * 
 * Handler especializado para processar reações em eventos.
 * Integrado com o sistema de eventos e edição de mensagens.
 */
@injectable()
export class EventReactionHandlerV2 {
  private editTimeouts = new Map<string, NodeJS.Timeout>();

  constructor(
    @inject(TYPES.EventServiceV2) private eventService: EventServiceV2
  ) {}

  /**
   * 🎭 Processar reação em mensagem de evento
   */
  async handleReaction(context: {
    messageId: string;
    reactorId: string;
    emoji: string;
    groupJid: string;
    sock: WASocket;
    reactorName?: string;
  }): Promise<void> {
    try {
      const { messageId, reactorId, emoji, groupJid, sock, reactorName } = context;

      console.log(`🎊 [EventReactionHandlerV2] Processando reação ${emoji} de ${reactorId} para mensagem ${messageId}`);

      // Buscar evento pela messageId
      const evento = await this.eventService.getEventByMessageId(messageId);
      if (!evento) {
        console.log(`⚠️ [EventReactionHandlerV2] Evento não encontrado para messageId ${messageId}`);
        return;
      }

      // Verificar se o evento pertence ao grupo correto
      if (evento.grupoId !== groupJid) {
        console.log(`⚠️ [EventReactionHandlerV2] Evento ${evento.eventId} não pertence ao grupo ${groupJid}`);
        return;
      }

      const usuario = {
        nome: reactorName || reactorId.split('@')[0] || 'Usuário',
        numero: reactorId.split('@')[0] || '',
        jid: reactorId
      };

      // Processar reação baseada no emoji
      if (emoji === '🙋') {
        await this.handleConfirmationReaction(evento, usuario, sock, groupJid);
      } else if (emoji === '🤷') {
        await this.handleCancellationReaction(evento, usuario, sock, groupJid);
      } else {
        console.log(`⚠️ [EventReactionHandlerV2] Emoji ${emoji} não reconhecido para eventos`);
      }

    } catch (error) {
      console.error('❌ [EventReactionHandlerV2] Erro ao processar reação:', error);
    }
  }

  /**
   * ✅ Processar reação de confirmação (🙋)
   */
  private async handleConfirmationReaction(
    evento: any,
    usuario: { nome: string; numero: string; jid: string },
    sock: WASocket,
    groupJid: string
  ): Promise<void> {
    try {
      console.log(`✅ [EventReactionHandlerV2] Processando confirmação de ${usuario.nome} para evento ${evento.eventId}`);

      // Confirmar presença
      const success = await this.eventService.confirmPresence(
        evento.eventId,
        evento.grupoId,
        usuario
      );

      if (success) {
        // Atualizar mensagem do evento com debounce
        await this.updateEventMessage(evento, sock, groupJid);
        
        // Enviar confirmação
        await sock.sendMessage(groupJid, {
          text: `🎟️ @${usuario.numero} confirmou presença no evento ${evento.eventId}!`,
          mentions: [usuario.jid]
        });

        console.log(`✅ [EventReactionHandlerV2] Presença confirmada para evento ${evento.eventId}`);
      }

    } catch (error) {
      console.error('❌ [EventReactionHandlerV2] Erro ao processar confirmação:', error);
    }
  }

  /**
   * ❌ Processar reação de cancelamento (🤷)
   */
  private async handleCancellationReaction(
    evento: any,
    usuario: { nome: string; numero: string; jid: string },
    sock: WASocket,
    groupJid: string
  ): Promise<void> {
    try {
      console.log(`❌ [EventReactionHandlerV2] Processando cancelamento de ${usuario.nome} para evento ${evento.eventId}`);

      // Cancelar presença
      const success = await this.eventService.cancelPresence(
        evento.eventId,
        evento.grupoId,
        usuario
      );

      if (success) {
        // Atualizar mensagem do evento com debounce
        await this.updateEventMessage(evento, sock, groupJid);
        
        // Enviar confirmação
        await sock.sendMessage(groupJid, {
          text: `🤷 @${usuario.numero} desistiu do evento ${evento.eventId}.`,
          mentions: [usuario.jid]
        });

        console.log(`❌ [EventReactionHandlerV2] Presença cancelada para evento ${evento.eventId}`);
      }

    } catch (error) {
      console.error('❌ [EventReactionHandlerV2] Erro ao processar cancelamento:', error);
    }
  }

  /**
   * 🔄 Atualizar mensagem do evento com debounce
   */
  private async updateEventMessage(
    evento: any,
    sock: WASocket,
    groupJid: string
  ): Promise<void> {
    try {
      // Limpar timeout anterior se existir
      const timeoutKey = evento.eventId;
      if (this.editTimeouts.has(timeoutKey)) {
        clearTimeout(this.editTimeouts.get(timeoutKey)!);
      }

      // Criar novo timeout com debounce de 3 segundos
      const timeout = setTimeout(async () => {
        try {
          // Buscar evento atualizado
          const eventoAtualizado = await this.eventService.getEventById(evento.eventId, evento.grupoId);
          if (!eventoAtualizado) return;

          // Formatar nova mensagem
          const novaMensagem = this.formatarEventoAtualizado(eventoAtualizado);

          // Editar mensagem original
          if (eventoAtualizado.messageId) {
            await sock.sendMessage(groupJid, {
              edit: { 
                remoteJid: groupJid, 
                id: eventoAtualizado.messageId! 
              },
              text: novaMensagem,
              mentions: this.getMentions(eventoAtualizado)
            });

            console.log(`🔄 [EventReactionHandlerV2] Mensagem do evento ${evento.eventId} atualizada`);
          }

          // Limpar timeout
          this.editTimeouts.delete(timeoutKey);

        } catch (error) {
          console.error('❌ [EventReactionHandlerV2] Erro ao atualizar mensagem:', error);
          this.editTimeouts.delete(timeoutKey);
        }
      }, 3000); // 3 segundos de debounce

      this.editTimeouts.set(timeoutKey, timeout);

    } catch (error) {
      console.error('❌ [EventReactionHandlerV2] Erro ao configurar atualização:', error);
    }
  }

  /**
   * 📝 Formatar evento atualizado para exibição
   */
  private formatarEventoAtualizado(evento: any): string {
    let mensagem = `${evento.texto}\n\n`;
    
    mensagem += `🎟️ *Interessados (${evento.metadata.totalConfirmados}):*\n`;
    if (evento.confirmados.length === 0) {
      mensagem += 'Nenhum participante confirmado ainda.\n';
    } else {
      evento.confirmados.forEach((participante: any, index: number) => {
        mensagem += `${index + 1}. @${participante.numero}\n`;
      });
    }

    mensagem += `\n❌ *Desistentes (${evento.metadata.totalDesistentes}):*\n`;
    if (evento.desistentes.length === 0) {
      mensagem += 'Nenhum cancelamento ainda.\n';
    } else {
      evento.desistentes.forEach((participante: any, index: number) => {
        mensagem += `${index + 1}. @${participante.numero}\n`;
      });
    }

    mensagem += `\n🎯 *COMO PARTICIPAR:*\n`;
    mensagem += `✅ Reaja com 🙋 para confirmar\n`;
    mensagem += `❌ Reaja com 🤷 para desistir\n\n`;
    mensagem += `🆔 *ID:* ${evento.eventId} | 👑 *Criado por:* ${evento.criador.nome}`;

    return mensagem;
  }

  /**
   * 👥 Obter lista de menções para a mensagem
   */
  private getMentions(evento: any): string[] {
    const mentions: string[] = [];
    
    // Adicionar confirmados
    evento.confirmados.forEach((participante: any) => {
      mentions.push(participante.jid);
    });
    
    // Adicionar desistentes
    evento.desistentes.forEach((participante: any) => {
      mentions.push(participante.jid);
    });

    return mentions;
  }

  /**
   * 🧹 Limpar timeouts pendentes
   */
  public cleanup(): void {
    this.editTimeouts.forEach((timeout) => {
      clearTimeout(timeout);
    });
    this.editTimeouts.clear();
    console.log('🧹 [EventReactionHandlerV2] Timeouts limpos');
  }

  /**
   * 📊 Obter estatísticas do handler
   */
  public getStats(): { pendingUpdates: number } {
    return {
      pendingUpdates: this.editTimeouts.size
    };
  }
}
