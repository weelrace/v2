import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { UserServiceV2 } from '@/services/v2/UserServiceV2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { DefaultStickerManager } from '@/utils/DefaultStickerManager';
import { StickerSaver } from '@/utils/StickerSaver';
import { proto } from '@whiskeysockets/baileys';
import { GroupStickerServiceV2 } from '@/services/v2/GroupStickerServiceV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { LidResolutionService } from '@/services/LidResolutionService';

/**
 * 🚫 COMANDO BANIR - VERSÃO REFATORADA
 * 
 * Remove participantes do grupo de forma permanente e os adiciona à blacklist.
 * Suporta banimento individual, múltiplo e em massa com confirmação.
 */
@injectable()
export class BanirCommandV2 extends BaseCommandV2 {
  // Propriedades obrigatórias da BaseCommandV2
  protected readonly name = 'banir';
  protected readonly description = 'Remove participantes do grupo permanentemente e os adiciona à blacklist automática';
  protected readonly usage = '!banir @pessoa1 @pessoa2 [motivo] | !banir (citando mensagem) [motivo] | !banir todos [confirmar]';
  protected readonly category = 'admin';
  protected readonly permissions = { 
    level: 'admin' as const, 
    requiresGroup: true, 
    requiresUserAdmin: true, 
    requiresBotAdmin: true, 
    cooldown: 0 
  };
  protected readonly aliases = ['ban', 'kick'];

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
      console.log(`🚫 [BanirCommand] Comando banir executado por ${context.senderJid} no grupo ${context.groupJid || context.chatId || '' || ''}`);
      
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'banir'
      });

      if (!validation.ok) {
        console.log(`❌ [BanirCommand] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [BanirCommand] Validação centralizada aprovada');

      // Analisar argumentos e determinar usuários a banir
      const banConfig = await this.parseBanArguments(context);
      if (!banConfig.success) {
        // Verificar se é erro de confirmação
        if (banConfig.error === 'CONFIRMACAO_REQUERIDA') {
          console.log('⚠️ [BanirCommand] Confirmação requerida para ação em massa');
          await this.sendConfirmationRequest(context);
          return;
        }
        console.log('❌ [BanirCommand] Erro na análise de argumentos:', banConfig.error);
        await this.handleError(context, banConfig.error!, 'Erro na análise de argumentos do comando banir');
        return;
      }

      const { usersToBan, reason, isMassAction } = banConfig;
      console.log(`📋 [BanirCommand] Configuração de banimento: ${usersToBan?.length || 0} usuários, motivo: ${reason}`);

      // Confirmar ação em massa
      if (isMassAction) {
        console.log('⚠️ [BanirCommand] Processando ação em massa');
        await this.handleMassBanConfirmation(context);
        return;
      }

      // Validar usuários
      const validUsers = await this.validateUsersForBan(context, usersToBan!);
      if (validUsers.length === 0) {
        console.log('❌ [BanirCommand] Nenhum usuário válido para banir');
        await this.handleError(context, null, 'Não há usuários válidos para banir.');
        return;
      }

      console.log(`✅ [BanirCommand] ${validUsers.length} usuários válidos para banimento`);

      // Executar banimentos
      const results = await this.executeBanishments(context, validUsers, reason!);
      
      // Enviar resultado
      await this.sendBanResults(context, results, reason!);

      console.log(`🚫 [BanirCommand] ${results.successCount} usuários banidos por ${context.senderJid}`);

    } catch (error) {
      console.error('❌ [BanirCommand] Erro ao executar banimento:', error);
      await this.handleError(context, null, 'Erro interno ao processar banimento. Tente novamente.');
    }
  }

  /**
   * 📝 Analisa argumentos e determina como proceder com o banimento
   */
  private async parseBanArguments(context: CommandContextV2): Promise<any> {
    const { args } = context;

    // Comando "todos" - banimento em massa (requer confirmação)
    if (context.args && context.args.length > 0 && (context.args && context.args[0]).toLowerCase() === 'todos') {
      // Verificar se já foi confirmado
      if (args && args.length > 1 && (args && args[1]).toLowerCase() === 'confirmar') {
        return {
          success: true,
          isMassAction: true,
          reason: 'Limpeza geral do grupo'
        };
      } else {
        // Solicitar confirmação
        return {
          success: false,
          error: 'CONFIRMACAO_REQUERIDA',
          isMassAction: true
        };
      }
    }

    // Comando "m" - múltiplas menções de mensagem citada
    if (context.args && context.args.length > 0 && (context.args && context.args[0]).toLowerCase() === 'm') {
      const quotedMentions = this.getQuotedMentions(context);
      if (!quotedMentions || quotedMentions.length === 0) {
        return {
          success: false,
          error: 'Use "!banir m" citando uma mensagem que contenha menções de usuários.'
        };
      }

      return {
        success: true,
        usersToBan: quotedMentions,
        reason: (args || []).slice(1).join(' ') || 'Banimento múltiplo'
      };
    }

    // Menções diretas no comando
    const directMentions = this.getDirectMentions(context);
    if (directMentions && directMentions.length > 0) {
      return {
        success: true,
        usersToBan: directMentions,
        reason: (args || []).join(' ') || 'Sem motivo especificado'
      };
    }

    // Mensagem citada (usuário único)
    const quotedUser = this.getQuotedUser(context);
    if (quotedUser) {
      return {
        success: true,
        usersToBan: [quotedUser],
        reason: (args || []).join(' ') || 'Sem motivo especificado'
      };
    }

    // Nenhum usuário especificado
    return {
      success: false,
      error: 'Especifique usuários para banir:\n' +
             '• !banir @pessoa1 @pessoa2 [motivo]\n' +
             '• !banir (citando mensagem) [motivo]\n' +
             '• !banir m (citando mensagem com menções)\n' +
             '• !banir todos'
    };
  }

  /**
   * 🏷️ Obtém menções diretas da mensagem
   */
  private getDirectMentions(context: CommandContextV2): string[] | null {
    return context.message.message?.extendedTextMessage?.contextInfo?.mentionedJid || null;
  }

  /**
   * 📝 Obtém menções de mensagem citada
   */
  private getQuotedMentions(context: CommandContextV2): string[] | null {
    const quotedMessage = context.quotedMessage;
    return quotedMessage?.extendedTextMessage?.contextInfo?.mentionedJid || null;
  }

  /**
   * 👤 Obtém usuário de mensagem citada
   */
  private getQuotedUser(context: CommandContextV2): string | null {
    return context.message.message?.extendedTextMessage?.contextInfo?.participant || null;
  }

  /**
   * ⚠️ Processa confirmação de banimento em massa
   */
  private async handleMassBanConfirmation(context: CommandContextV2): Promise<void> {
    const warningMessage = 
      '⚠️ **ATENÇÃO - BANIMENTO EM MASSA** ⚠️\n\n' +
      '🚨 Você está prestes a banir TODOS os participantes do grupo!\n\n' +
      '❓ **Tem certeza?**\n' +
      '• Responda "CONFIRMAR" para prosseguir\n' +
      '• Responda "CANCELAR" para abortar\n\n' +
      '⚠️ **Esta ação é IRREVERSÍVEL!**';

    await this.sendMessage(context, warningMessage);
  }

  /**
   * ✅ Valida usuários para banimento
   */
  private async validateUsersForBan(context: CommandContextV2, usersToBan: string[]): Promise<string[]> {
    // ✅ NORMALIZAR TODOS OS JIDs para formato padrão (@s.whatsapp.net)
    const normalizedUsers = usersToBan.map(jid => LidResolutionService.toStandardJid(jid));
    console.log('[BanirCommand] JIDs normalizados:', normalizedUsers);

    // Remover usuário que está executando o comando
    let validUsers = normalizedUsers.filter(userId => userId !== context.senderJid || '');
    if (validUsers.length !== usersToBan.length) {
      await this.sendMessage(context, '⚠️ Você não pode banir a si mesmo! Ignorando...');
    }

    // Remover o bot
    validUsers = validUsers.filter(userId => userId !== context.sock.user?.id);
    if (validUsers.length !== usersToBan.filter(u => u !== context.senderJid || '').length) {
      await this.sendMessage(context, '⚠️ Você não pode banir o bot! Ignorando...');
    }

    // Obter admins do grupo
    const groupMeta = await context.sock.groupMetadata(context.groupJid || context.chatId || '');
    if (!groupMeta) return [];

    const adminUsers = groupMeta.participants
      .filter((p: any) => p.admin === 'admin' || p.admin === 'superadmin')
      .map((p: any) => p.id);

    // Filtrar admins
    const bannableUsers = validUsers.filter(userId => !adminUsers.includes(userId || ''));
    const adminCount = validUsers.length - bannableUsers.length;

    if (adminCount > 0) {
      await this.sendMessage(context, `⚠️ Não posso banir ${adminCount} administrador(es)! Ignorando...`);
    }

    return bannableUsers;
  }

  /**
   * 🚫 Executa os banimentos
   */
  private async executeBanishments(
    context: CommandContextV2, 
    usersToBan: string[], 
    reason: string
  ): Promise<{
    successCount: number;
    alreadyBannedCount: number;
    errorCount: number;
    bannedUsers: string[];
  }> {
    let successCount = 0;
    let alreadyBannedCount = 0;
    let errorCount = 0;
    const bannedUsers: string[] = [];

    for (const targetJid of usersToBan) {
      try {
        // Verificar se já está banido
        const isBlacklisted = await this.groupService.isUserBlacklisted(context.groupJid || context.chatId || '' || '', targetJid);
        if (isBlacklisted) {
          alreadyBannedCount++;
          continue;
        }

        // ✅ ADICIONAR À BLACKLIST COM VALIDAÇÃO
        const blacklistSuccess = await this.groupService.addToBlacklist(context.groupJid || context.chatId || '', targetJid);
        if (!blacklistSuccess) {
          console.error(`❌ [BanirCommand] Falha ao adicionar ${targetJid} à blacklist`);
          errorCount++;
          continue;
        }

        // ✅ LOG DE AUDITORIA PARA BLACKLIST
        await this.commandLogService.logCommand({
          command: 'banir',
          action: 'blacklist',
          groupId: context.groupJid || context.chatId || '',
          userId: context.userId,
          success: true,
          metadata: { 
            targetUser: targetJid,
            reason,
            bannedBy: context.senderJid,
            bannedByName: context.userName || 'Desconhecido'
          }
        });

        // Tentar remover do grupo
        try {
          console.log(`🚫 [BanirCommand] Tentando remover ${targetJid} do grupo ${context.groupJid || context.chatId}`);
          const result = await context.sock.groupParticipantsUpdate(context.groupJid || context.chatId || '' || '', [targetJid], 'remove');
          console.log(`📊 [BanirCommand] Resultado da remoção para ${targetJid}:`, result);
          
          // ✅ LOG DE AUDITORIA PARA REMOÇÃO
          await this.commandLogService.logCommand({
            command: 'banir',
            action: 'remove',
            groupId: context.groupJid || context.chatId || '',
            userId: context.userId,
            success: true,
            metadata: { 
              targetUser: targetJid,
              reason,
              removedBy: context.senderJid,
              removedByName: context.userName || 'Desconhecido',
              removalResult: result
            }
          });
          
          successCount++;
          bannedUsers.push(targetJid);
          console.log(`🚫 [BanirCommand] Usuário ${targetJid} banido e removido com sucesso - LOGS SALVOS`);
        } catch (removeError) {
          const errorMessage = removeError instanceof Error ? removeError.message : String(removeError);
          console.error(`❌ [BanirCommand] Erro ao remover ${targetJid} do grupo:`, errorMessage);
          
          // ✅ LOG DE ERRO PARA REMOÇÃO
          await this.commandLogService.logCommand({
            command: 'banir',
            action: 'remove',
            groupId: context.groupJid || context.chatId || '',
            userId: context.userId,
            success: false,
            error: `Falha ao remover usuário do grupo: ${errorMessage}`,
            metadata: { 
              targetUser: targetJid,
              reason,
              removedBy: context.senderJid
            }
          });
          
          // Mesmo se não conseguir remover, foi adicionado à blacklist
          successCount++;
          bannedUsers.push(targetJid);
          console.log(`⚠️ [BanirCommand] Usuário ${targetJid} adicionado à blacklist, mas não removido do grupo - ERRO LOGADO`);
        }

      } catch (error) {
        console.error('[BanirCommandV2] Erro ao processar usuário:', error);
        errorCount++;
      }
    }

    return { successCount, alreadyBannedCount, errorCount, bannedUsers };
  }

  /**
   * 📊 Envia resultados do banimento com figurinhas
   */
  private async sendBanResults(
    context: CommandContextV2,
    results: { successCount: number; alreadyBannedCount: number; errorCount: number; bannedUsers: string[] },
    reason: string
  ): Promise<void> {
    const { successCount, alreadyBannedCount, errorCount, bannedUsers } = results;
    
    // Para cada usuário banido com sucesso, enviar mensagem + figurinha
    for (const userJid of bannedUsers) {
      try {
        // ✅ IMPLEMENTAÇÃO BASEADA NO SISTEMA DE BOAS-VINDAS
        // Usar a mesma lógica de marcação do WelcomeServiceV2
        
        // Normalizar JID (priorizar @s.whatsapp.net, fallback para @lid)
        const normalizedJid = userJid.includes('@s.whatsapp.net') ? userJid : userJid;
        
        // Extrair número para menção (igual ao sistema de boas-vindas)
        const numero = normalizedJid.split('@')[0];
        
        // Obter nome do participante
        let nome = numero;
        try {
          const groupMeta = await context.sock.groupMetadata(context.groupJid || context.chatId || '');
          const participant = groupMeta.participants.find((p: any) => p.id === userJid);
          if (participant?.name) {
            nome = participant.name;
          }
        } catch (error) {
          console.log('⚠️ [BanirCommandV2] Não foi possível obter nome do usuário, usando número');
        }
        
        // Construir mensagem com marcação igual ao sistema de boas-vindas
        const banMessage = `🚫 @${numero} foi banido com sucesso!`;
        
        // Enviar mensagem com menções usando a mesma lógica do sistema de boas-vindas
        await context.sock.sendMessage(context.groupJid || context.chatId || '', {
          text: banMessage,
          mentions: [normalizedJid]
        });
        
        // Enviar figurinha de banimento
        await this.sendBanSticker(context, userJid);
        
      } catch (error) {
        console.error('[BanirCommandV2] Erro ao enviar resultado do banimento:', error);
      }
    }
    
    // Enviar resumo final se houver múltiplos usuários
    if (bannedUsers.length > 1) {
      const totalProcessed = successCount + alreadyBannedCount + errorCount;
      let summaryMessage = '🚫 **BANIMENTO CONCLUÍDO**\n\n';
      summaryMessage += `👥 **Usuários processados:** ${totalProcessed}\n`;
      summaryMessage += `✅ **Banidos com sucesso:** ${successCount}\n`;

      if (alreadyBannedCount > 0) {
        summaryMessage += `⚠️ **Já estavam banidos:** ${alreadyBannedCount}\n`;
      }
      if (errorCount > 0) {
        summaryMessage += `❌ **Erros:** ${errorCount}\n`;
      }

      summaryMessage += `📝 **Motivo:** ${reason}\n`;
      summaryMessage += `⏰ **Data:** ${new Date().toLocaleString('pt-BR')}\n\n`;
      summaryMessage += `⚠️ **Usuários banidos serão removidos automaticamente se tentarem voltar**`;

      // Enviar mensagem com menções usando a mesma lógica do sistema de boas-vindas
      await context.sock.sendMessage(context.groupJid || context.chatId || '', {
        text: summaryMessage,
        mentions: bannedUsers
      });
    }
  }

  /**
   * ⚠️ Envia solicitação de confirmação para banimento em massa
   */
  private async sendConfirmationRequest(context: CommandContextV2): Promise<void> {
    const confirmationMessage = 
      '⚠️ **ATENÇÃO - BANIMENTO EM MASSA** ⚠️\n\n' +
      '🚨 Você está prestes a banir **TODOS** os membros do grupo!\n\n' +
      '📊 **Isso irá:**\n' +
      '• Banir todos os membros não-administradores\n' +
      '• Adicionar todos à blacklist permanente\n' +
      '• Remover todos do grupo\n\n' +
      '⚠️ **Esta ação é IRREVERSÍVEL!**\n\n' +
      '✅ **Para confirmar, digite:**\n' +
      '`!banir todos confirmar`\n\n' +
      '❌ **Para cancelar, ignore esta mensagem**';

    await context.sock.sendMessage(context.groupJid || context.chatId || '' || '', {
      text: confirmationMessage
    });
  }

  /**
   * 🎭 Envia figurinha de banimento
   */
  private async sendBanSticker(context: CommandContextV2, userJid: string): Promise<void> {
    try {
      const groupJid = context.groupJid || context.chatId || '';
      
      // Tentar obter figurinha personalizada do grupo
      const customSticker = await this.groupStickerService.getBanSticker(groupJid);
      
      if (customSticker) {
        // Enviar figurinha personalizada
        await context.sock.sendMessage(groupJid, {
          sticker: customSticker,
          mimetype: 'image/webp'
        });
        console.log(`🎭 [BanirCommand] Figurinha personalizada enviada para ${userJid}`);
      } else {
        // Usar figurinha padrão que já temos configurada
        const stickerSent = await DefaultStickerManager.sendDefaultSticker(
          context.sock,
          groupJid,
          'banir'
        );
        
        if (!stickerSent) {
          // Se não conseguir enviar figurinha, usar reação
          await this.reactMessage(context, '🚫');
        }
      }
    } catch (error) {
      console.error('[BanirCommandV2] Erro ao enviar figurinha:', error);
      // Fallback para reação
      await this.reactMessage(context, '🚫');
    }
  }
}
