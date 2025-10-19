import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { DefaultStickerManager } from '@/utils/DefaultStickerManager';
import { StickerSaver } from '@/utils/StickerSaver';
import { proto } from '@whiskeysockets/baileys';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupStickerServiceV2 } from '@/services/v2/GroupStickerServiceV2';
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
 * 🚪 COMANDO REMOVER - VERSÃO REFATORADA
 * 
 * Remove participantes do grupo sem adicionar à blacklist.
 * Suporte para remoção individual, múltipla e em massa com confirmação.
 */
@injectable()
export class RemoverCommandV2 extends BaseCommandV2 {
  // Propriedades obrigatórias da BaseCommandV2
  protected readonly name = 'remover';
  protected readonly description = 'Remove participantes do grupo sem adicionar à blacklist';
  protected readonly usage = '!remover @pessoa1 @pessoa2 [motivo] | !remover (citando mensagem) [motivo] | !remover m (citando mensagem com menções) | !remover todos | !remover @pessoa fig [motivo]';
  protected readonly category = 'admin';
  protected readonly permissions = { 
    level: 'admin' as const, 
    requiresGroup: true, 
    requiresUserAdmin: true, 
    requiresBotAdmin: true, 
    cooldown: 0 
  };
  protected readonly aliases = ['remove', 'kick'];

  // Serviços adicionais
  private groupStickerService: GroupStickerServiceV2;
  private validationPipeline: ValidationPipeline;

  constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor,
    @inject(TYPES.GroupStickerServiceV2) groupStickerService: GroupStickerServiceV2,
    @inject(TYPES.ValidationPipeline) validationPipeline: ValidationPipeline
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
    this.groupStickerService = groupStickerService;
    this.validationPipeline = validationPipeline;
  }

  async execute(context: CommandContextV2): Promise<void> {
    try {
      console.log(`🚪 [RemoverCommand] Iniciando comando remover por ${context.senderJid}`);

      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'remover'
      });

      if (!validation.ok) {
        console.log(`❌ [RemoverCommand] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [RemoverCommand] Validação centralizada aprovada');
      
      // Analisar argumentos e determinar usuários a remover
      const removeConfig = await this.parseRemoveArguments(context);
      if (!removeConfig.success) {
        await this.sendMessage(context, `❌ ${removeConfig.error!}`);
        return;
      }

      const { usersToRemove, reason, isMassAction } = removeConfig;

      // Confirmar ação em massa
      if (isMassAction) {
        await this.handleMassRemoveConfirmation(context);
        return;
      }

      // Validar usuários
      const validUsers = await this.validateUsersForRemoval(context, usersToRemove!);
      if (validUsers.length === 0) {
        await this.sendMessage(context, '❌ Não há usuários válidos para remover.');
        return;
      }

      // Executar remoções
      const results = await this.executeRemovals(context, validUsers, reason!);
      
      // Enviar resultado
      await this.sendRemoveResults(context, results, reason!);

      console.log(`🚪 [RemoverCommand] ${results.successCount} usuários removidos por ${context.senderJid}`);

    } catch (error) {
      console.error('❌ [RemoverCommand] Erro ao executar remoção:', error);
      await this.sendMessage(context, '❌ Erro interno ao processar remoção. Tente novamente.');
    }
  }

  /**
   * 📝 Analisa argumentos e determina como proceder com a remoção
   * Seguindo a documentação oficial do comando
   */
  private async parseRemoveArguments(context: CommandContextV2): Promise<{
    success: boolean;
    error?: string;
    usersToRemove?: string[];
    reason?: string;
    isMassAction?: boolean;
  }> {
    const { args } = context;
    console.log(`🔍 [RemoverCommand] Analisando argumentos:`, args);

    // 1. REMOÇÃO EM MASSA - !remover todos
    if (args && args.length > 0 && args[0].toLowerCase() === 'todos') {
      console.log(`🔍 [RemoverCommand] Comando 'todos' detectado - remoção em massa`);
      return {
        success: true,
        isMassAction: true,
        reason: 'Limpeza geral do grupo'
      };
    }

    // 2. REMOÇÃO MÚLTIPLA POR MENÇÕES - !remover m (citando mensagem)
    if (args && args.length > 0 && args[0].toLowerCase() === 'm') {
      console.log(`🔍 [RemoverCommand] Comando 'm' detectado - remoção múltipla por menções`);
      const quotedMentions = this.getQuotedMentions(context);
      if (!quotedMentions || quotedMentions.length === 0) {
        return {
          success: false,
          error: 'Use "!remover m" citando uma mensagem que contenha menções de usuários.'
        };
      }
      return {
        success: true,
        usersToRemove: quotedMentions,
        reason: args.slice(1).join(' ') || 'Remoção múltipla'
      };
    }

    // 3. REMOÇÃO INDIVIDUAL/MÚLTIPLA - !remover @pessoa1 @pessoa2 [motivo]
    // 🎯 BAILEYS V7: Usar QuotedMessageUtils para extrair menções
    const mentions = QuotedMessageUtils.extractMentionsFromMessage(context.message);
    if (mentions && mentions.length > 0) {
      console.log(`🔍 [RemoverCommand] Menções diretas detectadas:`, mentions);
      return {
        success: true,
        usersToRemove: mentions,
        reason: args.join(' ') || 'Sem motivo especificado'
      };
    }
    
    // 4. REMOÇÃO POR MENSAGEM CITADA - !remover (citando mensagem) [motivo]
    // 🎯 BAILEYS V7: Usar QuotedMessageUtils para identificar remetente
    const quotedUser = QuotedMessageUtils.identifySender(context.message);
    if (quotedUser) {
      console.log(`🔍 [RemoverCommand] Usuário citado detectado:`, quotedUser);
      return {
        success: true,
        usersToRemove: [quotedUser],
        reason: args.join(' ') || 'Sem motivo especificado'
      };
    }

    // 5. FALLBACK: Detecção por regex no texto
    const textMentions = this.getMentionsFromText(context);
    if (textMentions && textMentions.length > 0) {
      console.log(`🔍 [RemoverCommand] Menções por regex detectadas:`, textMentions);
      return {
        success: true,
        usersToRemove: textMentions,
        reason: args.join(' ') || 'Sem motivo especificado'
      };
    }

    // 6. NENHUM USUÁRIO ESPECIFICADO
    console.log(`❌ [RemoverCommand] Nenhum usuário identificado`);
    return {
      success: false,
      error: '❌ *Erro!*\n\n' +
             'Você precisa especificar usuários para remover.\n\n' +
             '📋 *Como usar:*\n' +
             '• `!remover @pessoa1 @pessoa2 [motivo]`\n' +
             '• `!remover` (citando mensagem) [motivo]\n' +
             '• `!remover m` (citando mensagem com menções)\n' +
             '• `!remover todos`'
    };
  }

  /**
   * 🏷️ Obtém menções diretas da mensagem - VERSÃO ROBUSTA
   */
  private getDirectMentions(context: CommandContextV2): string[] | null {
    try {
      console.log(`🔍 [getDirectMentions] Analisando estrutura da mensagem...`);
      console.log(`🔍 [getDirectMentions] Message object:`, JSON.stringify(context.message, null, 2));
      
      // Tentar diferentes caminhos para encontrar menções
      const message = context.message.message;
      
      if (message?.extendedTextMessage?.contextInfo?.mentionedJid) {
        console.log(`✅ [getDirectMentions] Menções encontradas em extendedTextMessage:`, message.extendedTextMessage.contextInfo.mentionedJid);
        return message.extendedTextMessage.contextInfo.mentionedJid;
      }
      
      if (message?.conversation) {
        console.log(`🔍 [getDirectMentions] Mensagem simples detectada:`, message.conversation);
        return null;
      }
      
      console.log(`❌ [getDirectMentions] Nenhuma menção encontrada`);
      return null;
    } catch (error) {
      console.error(`❌ [getDirectMentions] Erro ao obter menções:`, error);
      return null;
    }
  }

  /**
   * 📝 Obtém menções de mensagem citada - VERSÃO ROBUSTA
   */
  private getQuotedMentions(context: CommandContextV2): string[] | null {
    try {
      console.log(`🔍 [getQuotedMentions] Analisando mensagem citada...`);
      
      const message = context.message.message;
      if (message?.extendedTextMessage?.contextInfo?.quotedMessage?.message?.extendedTextMessage?.contextInfo?.mentionedJid) {
        const mentions = message.extendedTextMessage.contextInfo.quotedMessage.message.extendedTextMessage.contextInfo.mentionedJid;
        console.log(`✅ [getQuotedMentions] Menções citadas encontradas:`, mentions);
        return mentions;
      }
      
      console.log(`❌ [getQuotedMentions] Nenhuma menção citada encontrada`);
      return null;
    } catch (error) {
      console.error(`❌ [getQuotedMentions] Erro ao obter menções citadas:`, error);
      return null;
    }
  }

  /**
   * 👤 Obtém usuário de mensagem citada - VERSÃO ROBUSTA
   */
  private getQuotedUser(context: CommandContextV2): string | null {
    try {
      console.log(`🔍 [getQuotedUser] Analisando usuário citado...`);
      
      const message = context.message.message;
      if (message?.extendedTextMessage?.contextInfo?.participant) {
        const participant = message.extendedTextMessage.contextInfo.participant;
        console.log(`✅ [getQuotedUser] Participante citado encontrado:`, participant);
        return participant;
      }
      
      console.log(`❌ [getQuotedUser] Nenhum participante citado encontrado`);
      return null;
    } catch (error) {
      console.error(`❌ [getQuotedUser] Erro ao obter usuário citado:`, error);
      return null;
    }
  }

  /**
   * 🔍 Detecta menções por regex no texto - FALLBACK
   */
  private getMentionsFromText(context: CommandContextV2): string[] | null {
    try {
      console.log(`🔍 [getMentionsFromText] Analisando texto para menções...`);
      
      // Obter texto da mensagem
      let messageText = '';
      if (context.message.message?.extendedTextMessage?.text) {
        messageText = context.message.message.extendedTextMessage.text;
      } else if (context.message.message?.conversation) {
        messageText = context.message.message.conversation;
      }
      
      console.log(`🔍 [getMentionsFromText] Texto da mensagem:`, messageText);
      
      if (!messageText) {
        console.log(`❌ [getMentionsFromText] Nenhum texto encontrado`);
        return null;
      }
      
      // Procurar por padrões de menção no texto
      // Padrão: @número ou @número@whatsapp.net
      const mentionRegex = /@(\d+)(?:@[a-z.]+)?/g;
      const matches = messageText.match(mentionRegex);
      
      if (matches && matches.length > 0) {
        console.log(`✅ [getMentionsFromText] Menções encontradas por regex:`, matches);
        
        // Converter para JIDs completos
        const jids = matches.map(match => {
          const number = match.replace('@', '').split('@')[0];
          return `${number}@s.whatsapp.net`;
        });
        
        console.log(`✅ [getMentionsFromText] JIDs convertidos:`, jids);
        return jids;
      }
      
      console.log(`❌ [getMentionsFromText] Nenhuma menção encontrada no texto`);
      return null;
    } catch (error) {
      console.error(`❌ [getMentionsFromText] Erro ao detectar menções por regex:`, error);
      return null;
    }
  }

  /**
   * ⚠️ Processa confirmação de remoção em massa
   * Seguindo a documentação oficial
   */
  private async handleMassRemoveConfirmation(context: CommandContextV2): Promise<void> {
    const warningMessage = 
      '⚠️ **ATENÇÃO - REMOÇÃO EM MASSA** ⚠️\n\n' +
      '🚨 Você está prestes a remover TODOS os participantes do grupo!\n\n' +
      '❓ **Tem certeza?**\n' +
      '• Responda "CONFIRMAR" para prosseguir\n' +
      '• Responda "CANCELAR" para abortar\n\n' +
      '⚠️ **Esta ação é IRREVERSÍVEL!**\n\n' +
      '💡 *Dica: Use com moderação e apenas quando necessário.*';

    await this.sendMessage(context, warningMessage);
    console.log(`⚠️ [RemoverCommand] Confirmação de remoção em massa solicitada por ${context.senderJid}`);
  }

  /**
   * ✅ Valida usuários para remoção
   */
  private async validateUsersForRemoval(context: CommandContextV2, usersToRemove: string[]): Promise<string[]> {
    console.log(`🔍 [RemoverCommand] Validando ${usersToRemove.length} usuários para remoção`);
    console.log(`🔍 [RemoverCommand] Usuários recebidos:`, usersToRemove);
    console.log(`🔍 [RemoverCommand] Sender JID:`, context.senderJid);
    console.log(`🔍 [RemoverCommand] Bot JID:`, context.sock.user?.id);

    // Remover usuário que está executando o comando
    let validUsers = usersToRemove.filter(userId => userId !== context.senderJid);
    console.log(`🔍 [RemoverCommand] Após filtrar sender: ${validUsers.length} usuários`);
    if (validUsers.length !== usersToRemove.length) {
      await this.sendMessage(context, '⚠️ Você não pode remover a si mesmo! Ignorando...');
    }

    // Remover o bot
    validUsers = validUsers.filter(userId => userId !== context.sock.user?.id);
    console.log(`🔍 [RemoverCommand] Após filtrar bot: ${validUsers.length} usuários`);
    if (validUsers.length !== usersToRemove.filter(u => u !== context.senderJid).length) {
      await this.sendMessage(context, '⚠️ Você não pode remover o bot! Ignorando...');
    }

    // Obter metadados do grupo
    const groupMeta = await context.sock.groupMetadata(context.groupJid || context.chatId);
    if (!groupMeta) {
      console.log(`❌ [RemoverCommand] Não foi possível obter metadados do grupo`);
      return [];
    }

    const participants = groupMeta.participants;
    console.log(`🔍 [RemoverCommand] Total de participantes no grupo: ${participants.length}`);
    
    const adminUsers = participants
      .filter((p: any) => p.admin === 'admin' || p.admin === 'superadmin')
      .map((p: any) => p.id);
    console.log(`🔍 [RemoverCommand] Admins no grupo:`, adminUsers);

    // Filtrar usuários que não são admins
    const removableUsers = validUsers.filter(userId => !adminUsers.includes(userId || ''));
    const adminCount = validUsers.length - removableUsers.length;
    console.log(`🔍 [RemoverCommand] Usuários removíveis (não admins): ${removableUsers.length}`);

    if (adminCount > 0) {
      await this.sendMessage(context, `⚠️ Não posso remover ${adminCount} administrador(es)! Ignorando...`);
    }

    // Verificar se usuários estão no grupo
    const groupMemberIds = participants.map((p: any) => p.id);
    console.log(`🔍 [RemoverCommand] IDs dos membros do grupo:`, groupMemberIds);
    
    const membersToRemove = removableUsers.filter(userId => groupMemberIds.includes(userId || ''));
    const nonMemberCount = removableUsers.length - membersToRemove.length;
    console.log(`🔍 [RemoverCommand] Usuários que estão no grupo: ${membersToRemove.length}`);

    if (nonMemberCount > 0) {
      await this.sendMessage(context, `⚠️ ${nonMemberCount} usuário(s) não estão no grupo! Ignorando...`);
    }

    console.log(`✅ [RemoverCommand] Usuários finais para remoção:`, membersToRemove);
    return membersToRemove;
  }

  /**
   * 🚪 Executa as remoções
   */
  private async executeRemovals(
    context: CommandContextV2, 
    usersToRemove: string[], 
    reason: string
  ): Promise<{
    successCount: number;
    errorCount: number;
    removedUsers: string[];
  }> {
    let successCount = 0;
    let errorCount = 0;
    const removedUsers: string[] = [];

    for (const targetJid of usersToRemove) {
      try {
        console.log(`🚪 [RemoverCommand] Tentando remover ${targetJid} do grupo ${context.groupJid || context.chatId}`);
        
        // ✅ REAGIR NA MENSAGEM ORIGINAL
        await this.reactMessage(context, '🚪');
        
        const result = await context.sock.groupParticipantsUpdate(context.groupJid || context.chatId || '' || '', [targetJid], 'remove');
        console.log(`📊 [RemoverCommand] Resultado da remoção para ${targetJid}:`, result);
        
        successCount++;
        removedUsers.push(targetJid);
        console.log(`🚪 [RemoverCommand] Usuário ${targetJid} removido com sucesso`);
        
        // ✅ PAUSA ENTRE REMOÇÕES PARA EVITAR SPAM
        if (usersToRemove.length > 1) {
          await new Promise(resolve => setTimeout(resolve, 1000)); // 1 segundo de pausa
        }
        
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error(`❌ [RemoverCommand] Erro ao remover ${targetJid}:`, errorMessage);
        errorCount++;
      }
    }

    return { successCount, errorCount, removedUsers };
  }

  /**
   * 📊 Envia resultados da remoção
   * Seguindo a documentação oficial com mensagens individuais
   */
  private async sendRemoveResults(
    context: CommandContextV2,
    results: { successCount: number; errorCount: number; removedUsers: string[] },
    reason: string
  ): Promise<void> {
    const { successCount, removedUsers } = results;

    if (removedUsers.length === 0) {
      await this.sendMessage(context, '❌ Nenhum usuário foi removido.');
      return;
    }

    try {
      // ✅ MENSAGENS INDIVIDUAIS PARA CADA USUÁRIO REMOVIDO (seguindo documentação)
      for (const userJid of removedUsers) {
        try {
          // Obter nome do usuário
          const userName = await this.getUserName(context, userJid);
          
          // Construir mensagem individual com menção
          const individualMessage = `✅ @usr foi removido com sucesso!\n\n` +
                                   `📝 *Motivo:* ${reason}\n\n` +
                                   `💬 ${userName}, você foi removido do grupo!`;
          
          // 🎯 BAILEYS V7: Usar MentionUtils com fallback para LIDs
          await MentionUtils.sendMentionMessage(
            context.sock,
            context.groupJid || context.chatId || '',
            individualMessage,
            userJid,
            userName
          );

          // Enviar figurinha de remoção para cada usuário
          await this.sendRemoveSticker(context, userJid);
          
          console.log(`✅ [RemoverCommand] Mensagem individual enviada para ${userJid}`);
          
          // Pausa entre mensagens para evitar spam
          if (removedUsers.length > 1) {
            await new Promise(resolve => setTimeout(resolve, 1000));
          }
          
        } catch (error) {
          console.error(`❌ [RemoverCommand] Erro ao enviar mensagem para ${userJid}:`, error);
        }
      }

      console.log(`✅ [RemoverCommand] ${removedUsers.length} mensagens individuais enviadas`);

    } catch (error) {
      console.error('[RemoverCommandV2] Erro ao enviar resultados:', error);
      
      // Fallback: mensagem simples
      try {
        await this.sendMessage(context, `✅ ${removedUsers.length} usuário(s) removido(s) com sucesso!`);
      } catch (fallbackError) {
        console.error('[RemoverCommandV2] Fallback falhou:', fallbackError);
      }
    }
  }

  /**
   * 🎭 Envia figurinha de remoção
   */
  private async sendRemoveSticker(context: CommandContextV2, userJid: string): Promise<void> {
    try {
      const groupJid = context.groupJid || context.chatId || '';
      
      // Tentar obter figurinha personalizada do grupo
      const customSticker = await this.groupStickerService.getRemoveSticker(groupJid);
      
      if (customSticker) {
        // Enviar figurinha personalizada
        await context.sock.sendMessage(groupJid, {
          sticker: customSticker,
          mimetype: 'image/webp'
        });
        console.log(`🎭 [RemoverCommand] Figurinha personalizada enviada para ${userJid}`);
      } else {
        // Usar figurinha padrão que já temos configurada
        const stickerSent = await DefaultStickerManager.sendDefaultSticker(
          context.sock,
          groupJid,
          'remover'
        );
        
        if (!stickerSent) {
          // Se não conseguir enviar figurinha, usar reação
          await this.reactMessage(context, '👋');
        }
      }
    } catch (error) {
      console.error('[RemoverCommandV2] Erro ao enviar figurinha:', error);
      // Fallback para reação
      await this.reactMessage(context, '👋');
    }
  }

  /**
   * 👤 Obtém o nome do usuário
   */
  private async getUserName(context: CommandContextV2, userJid: string): Promise<string> {
    try {
      // Tentar obter metadados do grupo para pegar o nome
      const groupMeta = await context.sock.groupMetadata(context.groupJid || context.chatId);
      if (groupMeta) {
        const participant = groupMeta.participants.find((p: any) => p.id === userJid);
        if (participant && participant.name) {
          return participant.name;
        }
      }

      // Fallback: usar o número do telefone
      return userJid.split('@')[0];
    } catch (error) {
      console.error('[RemoverCommandV2] Erro ao obter nome do usuário:', error);
      // Fallback: usar o número do telefone
      return userJid.split('@')[0];
    }
  }
}
