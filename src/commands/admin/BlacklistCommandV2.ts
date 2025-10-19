import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { UserServiceV2 } from '@/services/v2/UserServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { LidResolutionService } from '@/services/LidResolutionService';

/**
 * 🚫 COMANDO BLACKLIST - VERSÃO REFATORADA
 * 
 * Sistema de blacklist - gerencia usuários banidos.
 * Suporte para listar, adicionar e remover usuários da blacklist.
 */
@injectable()
export class BlacklistCommandV2 extends BaseCommandV2 {
  // Propriedades obrigatórias da BaseCommandV2
  protected readonly name = 'blacklist';
  protected readonly description = 'Gerencia lista de usuários banidos';
  protected readonly usage = '!blacklist add @usuario | !blacklist list';
  protected readonly category = 'admin';
  protected readonly permissions = { 
    level: 'admin' as const, 
    requiresGroup: true, 
    requiresUserAdmin: true, 
    requiresBotAdmin: true, 
    cooldown: 0 
  };
  protected readonly aliases = ['blacklist', 'bl'];

  private validationPipeline!: ValidationPipeline;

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

  async execute(context: CommandContextV2): Promise<void> {
    try {
      console.log('[BlacklistCommand] Iniciando comando blacklist');
      
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'blacklist'
      });

      if (!validation.ok) {
        console.log(`❌ [BlacklistCommand] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [BlacklistCommand] Validação centralizada aprovada');
      
      // Verificar se há argumentos para ação específica
      if (context.args && context.args && context.args.length > 0) {
        const action = (context.args && context.args && context.args[0])?.toLowerCase();
        
        switch (action) {
          case 'adicionar':
          case 'add':
            await this.handleAddUser(context);
            return;
            
          case 'remover':
          case 'remove':
            await this.handleRemoveUser(context);
            return;
            
          case 'listar':
          case 'lista':
          case 'list':
            // Continuar com a listagem normal
            break;
            
          default:
            await this.sendMessage(context, 
              `❌ *Ação inválida!*\n\n` +
              `• !blacklist adicionar @usuario\n` +
              `• !blacklist remover @usuario\n` +
              `• !blacklist - Listar`
            );
            return;
        }
      }
      
      // Obter lista de usuários na blacklist
      const blacklist = await this.groupService.getBlacklist(context.chatId || context.groupJid || context.chatId || '' || '' || '');
      
      if (!blacklist || blacklist.length === 0) {
        await this.sendMessage(context, 
          '✅ *Blacklist Vazia*\n\n🎉 Nenhum usuário está banido neste grupo!'
        );
        return;
      }

      // Formatar lista de usuários
      let blacklistText = `🚫 *LISTA NEGRA DO GRUPO*\n\n`;
      const groupMetadata = await context.sock.groupMetadata(context.chatId);
      blacklistText += `📋 *Grupo:* ${groupMetadata.subject}\n`;
      blacklistText += `👥 *Total de usuários banidos:* ${blacklist.length}\n`;
      blacklistText += `📅 *Data da consulta:* ${new Date().toLocaleString('pt-BR')}\n\n`;
      
      if (blacklist.length > 0) {
        blacklistText += `📋 *USUÁRIOS BANIDOS:*\n\n`;
        
        for (let i = 0; i < blacklist.length; i++) {
          const userId = blacklist[i];
          const userNumber = userId?.split('@')[0] || 'Desconhecido';
          
          // Formatar número para exibição
          let displayNumber = userNumber;
          if (userNumber.length === 13 && userNumber.startsWith('55')) {
            displayNumber = `+55 ${userNumber.substring(2, 4)} ${userNumber.substring(4, 9)}-${userNumber.substring(9)}`;
          } else if (userNumber.length === 12 && userNumber.startsWith('55')) {
            displayNumber = `+55 ${userNumber.substring(2, 4)} ${userNumber.substring(4, 8)}-${userNumber.substring(8)}`;
          } else {
            displayNumber = `+${userNumber}`;
          }
          
          blacklistText += `${i + 1}. ${displayNumber}\n`;
        }
        
        blacklistText += `\n🔧 *COMANDOS DISPONÍVEIS:*\n`;
        blacklistText += `• \`!blacklist adicionar @usuario\` - Adiciona à blacklist\n`;
        blacklistText += `• \`!blacklist remover @usuario\` - Remove da blacklist\n`;
        blacklistText += `• \`!desbanir @usuario\` - Remove da lista negra\n`;
        blacklistText += `• \`!limparblacklist\` - Limpa toda a lista negra\n`;
        blacklistText += `• \`!blacklist\` - Ver esta lista novamente\n\n`;
        blacklistText += `⚠️ *Apenas administradores podem gerenciar a lista negra*`;
      } else {
        blacklistText += `🎉 *Nenhum usuário banido!*\n\n`;
        blacklistText += `✅ O grupo está limpo e sem usuários na lista negra.\n\n`;
        blacklistText += `💡 *Use !avisar @usuario para dar avisos*`;
      }
      
      await this.sendMessage(context, blacklistText);

      console.log(`🚫 [BlacklistCommand] Lista exibida com ${blacklist.length} usuário(s)`);

    } catch (error) {
      console.error('❌ [BlacklistCommand] Erro:', error);
      await this.handleError(context, null, 'Erro ao processar blacklist. Tente novamente mais tarde.');
    }
  }

  /**
   * ➕ Adiciona usuário à blacklist
   */
  private async handleAddUser(context: CommandContextV2): Promise<void> {
    try {
      console.log('[BlacklistCommand] Iniciando adição à blacklist');
      
      let targetUser: string;
      
      // Verificar se é resposta a uma mensagem
      const quotedMessage = context.message?.message?.extendedTextMessage?.contextInfo?.quotedMessage;
      const quotedParticipant = context.message?.message?.extendedTextMessage?.contextInfo?.participant;
      
      if (quotedMessage && quotedParticipant) {
        // Usar o participante da mensagem citada
        targetUser = quotedParticipant;
        console.log('[BlacklistCommand] Adicionando por resposta à mensagem:', targetUser);
      } else {
        // Verificar se foi mencionado um usuário ou se foi fornecido um número
        const mentions = context.message?.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
        
        if (mentions.length > 0) {
          // Usar menção se disponível
          targetUser = mentions[0];
        } else if (context.args && context.args && context.args.length >= 3) {
          // Tentar usar o terceiro argumento como número
          const number = context.args![2].replace(/\D/g, ''); // Remove caracteres não numéricos
          
          if (number.length >= 10) {
            // Formatar número para JID
            targetUser = number + '@s.whatsapp.net';
          } else {
            await this.handleError(context, null, 
              'Número inválido!\n\n💡 *Uso:* !blacklist adicionar @usuario\n💡 *Ou:* !blacklist adicionar 5521999999999\n💡 *Ou:* Responda uma mensagem com !blacklist adicionar'
            );
            return;
          }
        } else {
          await this.handleError(context, null, 
            'Usuário não especificado!\n\n💡 *Uso:* !blacklist adicionar @usuario\n💡 *Ou:* !blacklist adicionar 5521999999999\n💡 *Ou:* Responda uma mensagem com !blacklist adicionar'
          );
          return;
        }
      }
      
      const reason = (context.args || []).slice(3).join(' ') || 'Adicionado manualmente à blacklist';

      // ✅ NORMALIZAR JID para formato padrão (@s.whatsapp.net)
      targetUser = LidResolutionService.toStandardJid(targetUser);
      console.log('[BlacklistCommand] Target user normalizado:', targetUser, 'Reason:', reason);

      // Garantir que o grupo existe no banco
      console.log('[BlacklistCommand] Garantindo que o grupo existe no banco...');
      const group = await this.groupService.getOrCreateGroup(context.chatId || context.groupJid || '');
      if (!group) {
        console.error('[BlacklistCommand] Erro: Grupo não encontrado no banco');
        await this.handleError(context, null, 'Erro: Grupo não encontrado no banco de dados!');
        return;
      }

      console.log('[BlacklistCommand] Grupo encontrado no banco:', group.id);

      // Verificar se já está na blacklist
      console.log('[BlacklistCommand] Verificando se usuário já está na blacklist...');
      const isBlacklisted = await this.groupService.isUserBlacklisted(context.chatId || context.groupJid || context.chatId || '' || '' || '', targetUser);
      if (isBlacklisted) {
        console.log('[BlacklistCommand] Usuário já está na blacklist');
        await this.sendMessage(context, 
          `⚠️ @${targetUser.split('@')[0]} já está na blacklist!`
        );
        return;
      }

      // ✅ ADICIONAR À BLACKLIST COM VALIDAÇÃO
      console.log('[BlacklistCommand] Adicionando usuário à blacklist...');
      const success = await this.groupService.addToBlacklist(context.chatId || context.groupJid || '', targetUser);
      
      if (success) {
        console.log('[BlacklistCommand] ✅ Usuário adicionado à blacklist com sucesso');
        
        // ✅ LOG DE AUDITORIA
        await this.commandLogService.logCommand({
          command: 'blacklist',
          action: 'add',
          groupId: context.chatId || context.groupJid || '',
          userId: context.userId,
          success: true,
          metadata: { 
            targetUser,
            reason,
            addedBy: context.senderJid,
            addedByName: context.userName || 'Desconhecido'
          }
        });

        await this.sendMessage(context, 
          `✅ *Usuário Adicionado à Blacklist!*\n\n` +
          `👤 *Usuário:* @${targetUser.split('@')[0]}\n` +
          `👮‍♀️ *Por:* @${context.senderJid?.split('@')[0] || 'Desconhecido'}\n` +
          `📝 *Motivo:* ${reason}\n` +
          `⏰ *Data:* ${new Date().toLocaleString('pt-BR')}\n\n` +
          `⚠️ *Mensagens deste usuário serão apagadas automaticamente*\n` +
          `📊 *Status:* Adicionado com sucesso à blacklist`
        );
        
        console.log(`🚫 [BlacklistCommand] Usuário ${targetUser} adicionado à blacklist por ${context.senderJid} - LOGS SALVOS`);
      } else {
        console.error('[BlacklistCommand] ❌ Falha ao adicionar usuário à blacklist');
        
        // ✅ LOG DE ERRO
        await this.commandLogService.logCommand({
          command: 'blacklist',
          action: 'add',
          groupId: context.chatId || context.groupJid || '',
          userId: context.userId,
          success: false,
          error: 'Falha ao adicionar usuário à blacklist no banco de dados',
          metadata: { targetUser, reason }
        });
        
        await this.handleError(context, null, 'Erro ao adicionar usuário à blacklist! Verifique se o grupo está registrado no banco.');
      }
    } catch (error) {
      console.error('❌ [BlacklistCommand] Erro ao adicionar usuário:', error);
      await this.handleError(context, null, `Erro ao adicionar usuário à blacklist: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * ➖ Remove usuário da blacklist
   */
  private async handleRemoveUser(context: CommandContextV2): Promise<void> {
    try {
      let targetUser: string;
      
      // Verificar se é resposta a uma mensagem
      const quotedMessage = context.message?.message?.extendedTextMessage?.contextInfo?.quotedMessage;
      const quotedParticipant = context.message?.message?.extendedTextMessage?.contextInfo?.participant;
      
      if (quotedMessage && quotedParticipant) {
        // Usar o participante da mensagem citada
        targetUser = quotedParticipant;
        console.log('[BlacklistCommand] Removendo por resposta à mensagem:', targetUser);
      } else {
        // Verificar se foi mencionado um usuário ou se foi fornecido um número
        const mentions = context.message?.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
        
        if (mentions.length > 0) {
          // Usar menção se disponível
          targetUser = mentions[0];
        } else if (context.args && context.args && context.args.length >= 3) {
          // Tentar usar o terceiro argumento como número
          const number = context.args![2].replace(/\D/g, ''); // Remove caracteres não numéricos
          
          if (number.length >= 10) {
            // Formatar número para JID
            targetUser = number + '@s.whatsapp.net';
          } else {
            await this.handleError(context, null, 
              'Número inválido!\n\n💡 *Uso:* !blacklist remover @usuario\n💡 *Ou:* !blacklist remover 5521999999999\n💡 *Ou:* Responda uma mensagem com !blacklist remover'
            );
            return;
          }
        } else {
          await this.handleError(context, null, 
            'Usuário não especificado!\n\n💡 *Uso:* !blacklist remover @usuario\n💡 *Ou:* !blacklist remover 5521999999999\n💡 *Ou:* Responda uma mensagem com !blacklist remover'
          );
          return;
        }
      }

      // ✅ NORMALIZAR JID para formato padrão (@s.whatsapp.net)
      targetUser = LidResolutionService.toStandardJid(targetUser);
      console.log('[BlacklistCommand] Target user normalizado para remover:', targetUser);

      // Verificar se está na blacklist
      const isBlacklisted = await this.groupService.isUserBlacklisted(context.chatId || context.groupJid || context.chatId || '' || '' || '', targetUser);
      if (!isBlacklisted) {
        await this.sendMessage(context, 
          `⚠️ @${targetUser.split('@')[0]} não está na blacklist!`
        );
        return;
      }

      // ✅ REMOVER DA BLACKLIST COM VALIDAÇÃO
      const success = await this.groupService.removeFromBlacklist(context.chatId || context.groupJid || context.chatId || '' || '' || '', targetUser);
      
      if (success) {
        // ✅ LOG DE AUDITORIA
        await this.commandLogService.logCommand({
          command: 'blacklist',
          action: 'remove',
          groupId: context.chatId || context.groupJid || '',
          userId: context.userId,
          success: true,
          metadata: { 
            targetUser,
            removedBy: context.senderJid,
            removedByName: context.userName || 'Desconhecido'
          }
        });

        await this.sendMessage(context, 
          `✅ *Usuário Removido da Blacklist!*\n\n` +
          `👤 *Usuário:* @${targetUser.split('@')[0]}\n` +
          `👮‍♀️ *Por:* @${context.senderJid?.split('@')[0] || 'Desconhecido'}\n` +
          `⏰ *Data:* ${new Date().toLocaleString('pt-BR')}\n\n` +
          `✅ *Usuário pode enviar mensagens normalmente*\n` +
          `📊 *Status:* Removido com sucesso da blacklist`
        );
        
        console.log(`🔓 [BlacklistCommand] Usuário ${targetUser} removido da blacklist por ${context.senderJid} - LOGS SALVOS`);
      } else {
        // ✅ LOG DE ERRO
        await this.commandLogService.logCommand({
          command: 'blacklist',
          action: 'remove',
          groupId: context.chatId || context.groupJid || '',
          userId: context.userId,
          success: false,
          error: 'Falha ao remover usuário da blacklist no banco de dados',
          metadata: { targetUser }
        });
        
        await this.handleError(context, null, 'Erro ao remover usuário da blacklist!');
      }
    } catch (error) {
      console.error('❌ [BlacklistCommand] Erro ao remover usuário:', error);
      await this.handleError(context, null, 'Erro ao remover usuário da blacklist!');
    }
  }
}
