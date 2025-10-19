/**
 * 🎊 COMANDO DE EVENTOS V2 - Amanda Bot V3.2
 * 
 * Sistema completo de eventos com subcomandos:
 * - !evento.criar - Criar evento interativo
 * - !evento.ver <id> - Ver evento específico
 * - !evento.todos - Listar todos os eventos
 * - !evento.vou <id> - Confirmar presença
 * - !evento.nvou <id> - Cancelar presença
 * - !evento.lista <id> - Listar confirmados
 * - !evento.del <id> - Deletar evento
 */

import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { EventServiceV2 } from '@/services/v2/EventServiceV2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { MediaDownloader } from '@/utils/MediaDownloader';

@injectable()
export class EventCommandV2 extends BaseCommandV2 {
  readonly name = 'evento';
  readonly description = '🎊 Sistema completo de eventos com confirmação por reações';
  readonly category = 'admin' as const;
  readonly usage = '!evento [subcomando] [parâmetros]';
  readonly aliases = ['event', 'events'];
  readonly examples = [
    '!evento.criar - Criar novo evento',
    '!evento.ver 3874 - Ver evento específico',
    '!evento.todos - Listar todos os eventos',
    '!evento.vou 3874 - Confirmar presença',
    '!evento.nvou 3874 - Cancelar presença',
    '!evento.lista 3874 - Listar confirmados',
    '!evento.del 3874 - Deletar evento'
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
    @inject(TYPES.EventServiceV2) private eventService: EventServiceV2,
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

  async execute(context: CommandContextV2): Promise<void> {
    try {
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'eventcommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [EventCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [EventCommandV2] Validação centralizada aprovada');
      
      const { args, isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, '❌ *Este comando só funciona em grupos!*');
        return;
      }

      if (!args || args.length === 0) {
        await this.showHelp(context);
        return;
      }

      const subcommand = args[0].toLowerCase();
      
      await this.reactMessage(context, '🎊');

      switch (subcommand) {
        case 'criar':
          await this.criarEvento(context);
          break;
        case 'ver':
          await this.verEvento(context, args[1]);
          break;
        case 'todos':
          await this.listarTodos(context);
          break;
        case 'vou':
          await this.confirmarPresenca(context, args[1]);
          break;
        case 'nvou':
          await this.cancelarPresenca(context, args[1]);
          break;
        case 'lista':
          await this.listarConfirmados(context, args[1]);
          break;
        case 'del':
          await this.deletarEvento(context, args[1]);
          break;
        default:
          await this.showHelp(context);
      }

    } catch (error) {
      await this.handleError(context, error, 'Erro ao executar comando de evento');
    }
  }

  /**
   * 📋 Mostrar ajuda do comando
   */
  private async showHelp(context: CommandContextV2): Promise<void> {
    await this.sendMessage(context, 
      '🎊 *SISTEMA DE EVENTOS - AMANDA BOT V3.2*\n\n' +
      '📝 *Comandos disponíveis:*\n\n' +
      '🎯 *Criar Evento:*\n' +
      '• `!evento.criar` - Criar novo evento interativo\n\n' +
      '👀 *Visualizar:*\n' +
      '• `!evento.ver <id>` - Ver evento específico\n' +
      '• `!evento.todos` - Listar todos os eventos\n' +
      '• `!evento.lista <id>` - Listar confirmados\n\n' +
      '✅ *Participar:*\n' +
      '• `!evento.vou <id>` - Confirmar presença\n' +
      '• `!evento.nvou <id>` - Cancelar presença\n' +
      '• Reaja com 🙋 para confirmar\n' +
      '• Reaja com 🤷 para desistir\n\n' +
      '🗑️ *Gerenciar:*\n' +
      '• `!evento.del <id>` - Deletar evento\n\n' +
      '💡 *Exemplos:*\n' +
      '• `!evento.criar`\n' +
      '• `!evento.ver 3874`\n' +
      '• `!evento.vou 3874`\n\n' +
      '🎯 *Funcionalidades:*\n' +
      '• Eventos isolados por grupo\n' +
      '• Confirmação por reações\n' +
      '• Edição automática de mensagens\n' +
      '• Suporte a imagens\n' +
      '• Estatísticas em tempo real'
    );
  }

  /**
   * 🎊 Criar novo evento
   */
  private async criarEvento(context: CommandContextV2): Promise<void> {
    try {
      await this.sendMessage(context, 
        '🎊 *CRIANDO NOVO EVENTO*\n\n' +
        '📝 *Envie o texto completo do evento:*\n' +
        '(Você pode incluir emojis, datas, horários, etc.)\n\n' +
        '⏳ *Aguardando seu texto...*'
      );

      // Aguardar resposta do usuário
      const textoEvento = await this.waitForUserResponse(context, 60000); // 60 segundos
      if (!textoEvento) {
        await this.sendMessage(context, '⏰ *Tempo esgotado! Evento não foi criado.*');
        return;
      }

      await this.sendMessage(context, 
        '📸 *Quer enviar uma imagem/banner para o evento?*\n' +
        '• Envie uma imagem agora\n' +
        '• Ou digite "pular" para continuar sem imagem\n\n' +
        '⏳ *Aguardando...*'
      );

      // Aguardar imagem ou "pular"
      const respostaImagem = await this.waitForUserResponse(context, 30000); // 30 segundos
      let fotoUrl: string | undefined;

      if (respostaImagem && respostaImagem.toLowerCase() !== 'pular') {
        // Verificar se é uma imagem
        if (context.hasMedia && context.mediaType === 'image') {
          try {
            const downloadResult = await MediaDownloader.downloadMedia(
              context.sock,
              context.message,
              context.senderJid || '',
              'general'
            );

            if (downloadResult.success && downloadResult.filePath) {
              fotoUrl = downloadResult.filePath;
              console.log(`📸 [EventCommandV2] Imagem baixada: ${fotoUrl}`);
            }
          } catch (error) {
            console.error('❌ [EventCommandV2] Erro ao baixar imagem:', error);
          }
        }
      }

      // Criar evento
      const evento = await this.eventService.createEvent({
        texto: textoEvento,
        foto: fotoUrl,
        grupoId: context.groupJid || context.chatId || '',
        criador: {
          nome: context.userName || context.senderJid?.split('@')[0] || 'Usuário',
          numero: context.senderJid?.split('@')[0] || '',
          jid: context.senderJid || ''
        }
      });

      if (!evento) {
        await this.sendMessage(context, '❌ *Erro ao criar evento! Tente novamente.*');
        return;
      }

      // Enviar evento criado
      const mensagemEvento = this.formatarEvento(evento);
      
      let sentMessage;
      if (fotoUrl) {
        sentMessage = await context.sock?.sendMessage(context.groupJid || context.chatId || '', {
          image: { url: fotoUrl },
          caption: mensagemEvento
        });
      } else {
        sentMessage = await context.sock?.sendMessage(context.groupJid || context.chatId || '', {
          text: mensagemEvento
        });
      }

      // Salvar messageId para edições futuras
      if (sentMessage?.key?.id) {
        await this.eventService.updateEventMessageId(
          evento.eventId,
          evento.grupoId,
          sentMessage.key.id
        );
      }

      await this.sendMessage(context, 
        `🎊 *Evento criado com sucesso!*\n\n` +
        `🆔 *ID:* ${evento.eventId}\n` +
        `📸 *Imagem:* ${fotoUrl ? '✅ Incluída' : '❌ Não incluída'}\n\n` +
        `💡 *Como usar:*\n` +
        `• Reaja com 🙋 para confirmar\n` +
        `• Reaja com 🤷 para desistir\n` +
        `• Use \`!evento.ver ${evento.eventId}\` para ver novamente`
      );

      await this.reactMessage(context, '✅');

    } catch (error) {
      console.error('❌ [EventCommandV2] Erro ao criar evento:', error);
      await this.sendMessage(context, '❌ *Erro interno ao criar evento!*');
    }
  }

  /**
   * 👀 Ver evento específico
   */
  private async verEvento(context: CommandContextV2, eventId?: string): Promise<void> {
    try {
      if (!eventId) {
        await this.sendMessage(context, '❌ *ID do evento não fornecido!*\n\nUse: `!evento.ver <id>`');
        return;
      }

      const evento = await this.eventService.getEventById(eventId, context.groupJid || context.chatId || '');
      if (!evento) {
        await this.sendMessage(context, `❌ *Evento ${eventId} não encontrado neste grupo!*`);
        return;
      }

      const mensagemEvento = this.formatarEvento(evento);
      
      if (evento.foto) {
        await context.sock?.sendMessage(context.groupJid || context.chatId || '', {
          image: { url: evento.foto },
          caption: mensagemEvento
        });
      } else {
        await this.sendMessage(context, mensagemEvento);
      }

      await this.reactMessage(context, '✅');

    } catch (error) {
      console.error('❌ [EventCommandV2] Erro ao ver evento:', error);
      await this.sendMessage(context, '❌ *Erro ao buscar evento!*');
    }
  }

  /**
   * 📋 Listar todos os eventos
   */
  private async listarTodos(context: CommandContextV2): Promise<void> {
    try {
      const eventos = await this.eventService.getActiveEventsByGroup(context.groupJid || context.chatId || '');

      if (eventos.length === 0) {
        await this.sendMessage(context, 
          '📋 *Nenhum evento ativo encontrado neste grupo!*\n\n' +
          '💡 *Dica:* Use `!evento.criar` para criar um novo evento.'
        );
        return;
      }

      let mensagem = '📅 *EVENTOS ATIVOS*\n\n';
      
      eventos.forEach((evento, index) => {
        const timeAgo = this.getTimeAgo(evento.criadoEm);
        mensagem += `${index + 1}️⃣ **#${evento.eventId}**\n`;
        mensagem += `   📝 ${evento.texto.substring(0, 50)}${evento.texto.length > 50 ? '...' : ''}\n`;
        mensagem += `   👑 Criado por: ${evento.criador.nome}\n`;
        mensagem += `   👥 Confirmados: ${evento.metadata.totalConfirmados}\n`;
        mensagem += `   📸 Imagem: ${evento.foto ? 'Sim' : 'Não'}\n`;
        mensagem += `   ⏰ ${timeAgo}\n\n`;
      });

      mensagem += `💡 *Para ver um evento específico:* \`!evento.ver <id>\`\n`;
      mensagem += `💡 *Para criar um novo evento:* \`!evento.criar\``;

      await this.sendMessage(context, mensagem);
      await this.reactMessage(context, '✅');

    } catch (error) {
      console.error('❌ [EventCommandV2] Erro ao listar eventos:', error);
      await this.sendMessage(context, '❌ *Erro ao listar eventos!*');
    }
  }

  /**
   * ✅ Confirmar presença
   */
  private async confirmarPresenca(context: CommandContextV2, eventId?: string): Promise<void> {
    try {
      if (!eventId) {
        await this.sendMessage(context, '❌ *ID do evento não fornecido!*\n\nUse: `!evento.vou <id>`');
        return;
      }

      const success = await this.eventService.confirmPresence(
        eventId,
        context.groupJid || context.chatId || '',
        {
          nome: context.userName || context.senderJid?.split('@')[0] || 'Usuário',
          numero: context.senderJid?.split('@')[0] || '',
          jid: context.senderJid || ''
        }
      );

      if (success) {
        await this.sendMessage(context, `🎟️ *Você confirmou presença no evento ${eventId}!*`);
        await this.reactMessage(context, '✅');
      } else {
        await this.sendMessage(context, `❌ *Evento ${eventId} não encontrado neste grupo!*`);
      }

    } catch (error) {
      console.error('❌ [EventCommandV2] Erro ao confirmar presença:', error);
      await this.sendMessage(context, '❌ *Erro ao confirmar presença!*');
    }
  }

  /**
   * ❌ Cancelar presença
   */
  private async cancelarPresenca(context: CommandContextV2, eventId?: string): Promise<void> {
    try {
      if (!eventId) {
        await this.sendMessage(context, '❌ *ID do evento não fornecido!*\n\nUse: `!evento.nvou <id>`');
        return;
      }

      const success = await this.eventService.cancelPresence(
        eventId,
        context.groupJid || context.chatId || '',
        {
          nome: context.userName || context.senderJid?.split('@')[0] || 'Usuário',
          numero: context.senderJid?.split('@')[0] || '',
          jid: context.senderJid || ''
        }
      );

      if (success) {
        await this.sendMessage(context, `🤷 *Você cancelou presença no evento ${eventId}!*`);
        await this.reactMessage(context, '✅');
      } else {
        await this.sendMessage(context, `❌ *Evento ${eventId} não encontrado neste grupo!*`);
      }

    } catch (error) {
      console.error('❌ [EventCommandV2] Erro ao cancelar presença:', error);
      await this.sendMessage(context, '❌ *Erro ao cancelar presença!*');
    }
  }

  /**
   * 👥 Listar confirmados
   */
  private async listarConfirmados(context: CommandContextV2, eventId?: string): Promise<void> {
    try {
      if (!eventId) {
        await this.sendMessage(context, '❌ *ID do evento não fornecido!*\n\nUse: `!evento.lista <id>`');
        return;
      }

      const evento = await this.eventService.getEventById(eventId, context.groupJid || context.chatId || '');
      if (!evento) {
        await this.sendMessage(context, `❌ *Evento ${eventId} não encontrado neste grupo!*`);
        return;
      }

      let mensagem = `🎟️ *INTERESSADOS NO EVENTO ${eventId}*\n\n`;
      
      if (evento.confirmados.length === 0) {
        mensagem += 'Nenhum participante confirmado ainda.\n';
      } else {
        evento.confirmados.forEach((participante, index) => {
          mensagem += `${index + 1}. @${participante.numero}\n`;
        });
      }

      mensagem += `\n❌ *Desistentes (${evento.desistentes.length}):*\n`;
      if (evento.desistentes.length === 0) {
        mensagem += 'Nenhum cancelamento ainda.\n';
      } else {
        evento.desistentes.forEach((participante, index) => {
          mensagem += `${index + 1}. @${participante.numero}\n`;
        });
      }

      mensagem += `\n📊 *Total:* ${evento.metadata.totalConfirmados} confirmados, ${evento.metadata.totalDesistentes} desistentes`;

      await this.sendMessage(context, mensagem);
      await this.reactMessage(context, '✅');

    } catch (error) {
      console.error('❌ [EventCommandV2] Erro ao listar confirmados:', error);
      await this.sendMessage(context, '❌ *Erro ao listar confirmados!*');
    }
  }

  /**
   * 🗑️ Deletar evento
   */
  private async deletarEvento(context: CommandContextV2, eventId?: string): Promise<void> {
    try {
      if (!eventId) {
        await this.sendMessage(context, '❌ *ID do evento não fornecido!*\n\nUse: `!evento.del <id>`');
        return;
      }

      const success = await this.eventService.deleteEvent(eventId, context.groupJid || context.chatId || '');
      
      if (success) {
        await this.sendMessage(context, `🗑️ *Evento ${eventId} deletado com sucesso!*`);
        await this.reactMessage(context, '✅');
      } else {
        await this.sendMessage(context, `❌ *Evento ${eventId} não encontrado neste grupo!*`);
      }

    } catch (error) {
      console.error('❌ [EventCommandV2] Erro ao deletar evento:', error);
      await this.sendMessage(context, '❌ *Erro ao deletar evento!*');
    }
  }

  /**
   * 📝 Formatar evento para exibição
   */
  private formatarEvento(evento: any): string {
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
   * ⏰ Obter tempo decorrido
   */
  private getTimeAgo(date: Date): string {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    
    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days > 0) {
      return `Criado há ${days} dia${days > 1 ? 's' : ''}`;
    } else if (hours > 0) {
      return `Criado há ${hours} hora${hours > 1 ? 's' : ''}`;
    } else if (minutes > 0) {
      return `Criado há ${minutes} minuto${minutes > 1 ? 's' : ''}`;
    } else {
      return 'Criado agora';
    }
  }

  /**
   * ⏳ Aguardar resposta do usuário
   */
  private async waitForUserResponse(context: CommandContextV2, timeout: number): Promise<string | null> {
    // Esta é uma implementação simplificada
    // Em um sistema real, você implementaria um sistema de sessões
    // Para este exemplo, vamos simular com um timeout
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(null);
      }, timeout);
    });
  }
}
