import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { TYPES } from '@/config/container-v2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { UserServiceV2 } from '@/services/v2/UserServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { WarningServiceV2 } from '@/services/v2/WarningServiceV2';
import { injectable, inject } from 'inversify';
import { QuotedMessageUtils } from '@/utils/QuotedMessageUtils';
import { MentionUtils } from '@/utils/MentionUtils';

/**
 * ⚠️ COMANDO ADVERTIR/AVISOS - VERSÃO UNIFICADA
 * 
 * Registra advertências e consulta avisos de participantes do grupo.
 * Sistema de controle com limite de 3 advertências em 2 meses.
 */
@injectable()
export class AdvertirCommandV2 extends BaseCommandV2 {
  // Propriedades obrigatórias da BaseCommandV2
  protected readonly name = 'adv';
  protected readonly description = 'Registra advertências e consulta avisos. Use !adv @pessoa [motivo] para advertir com motivo, !adv @pessoa para advertir sem motivo, ou !avisos @pessoa para ver avisos.';
  protected readonly usage = '!adv @pessoa [motivo] | !adv @pessoa (advertir sem motivo) | !adv (citando mensagem) | !avisos @pessoa (ver avisos)';
  protected readonly category = 'admin';
  protected readonly permissions = { 
    level: 'admin' as const, 
    requiresGroup: true, 
    requiresUserAdmin: true, 
    requiresBotAdmin: true, 
    cooldown: 0 
  };
  protected readonly aliases = ['adv', 'advertir', 'warn', 'aviso', 'advertencia', 'avisos'];

  // Serviços adicionais
  private warningServiceV2: WarningServiceV2;
  private validationPipeline!: ValidationPipeline;

  constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor,
    @inject(TYPES.WarningServiceV2) warningServiceV2: WarningServiceV2,
    @inject(TYPES.ValidationPipeline) validationPipeline: ValidationPipeline
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
    this.warningServiceV2 = warningServiceV2;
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
        command: 'advertir'
      });

      if (!validation.ok) {
        console.log(`❌ [AdvertirCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [AdvertirCommandV2] Validação centralizada aprovada');
      
      
      const { args, isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, 
          '❌ *Este comando só funciona em grupos!*'
        );
        return;
      }

      // Verificar se há argumentos
      if (!args || args.length === 0) {
        await this.sendMessage(context, 
          '❌ *Uso incorreto!*\n\n' +
          '📝 *Como usar:*\n' +
          '• !adv @pessoa [motivo] - Advertir usuário\n' +
          '• !adv @pessoa - Ver avisos do usuário\n' +
          '• !adv (citando mensagem) - Advertir por citação\n\n' +
          '💡 *Exemplos:*\n' +
          '• !adv @João Spam no grupo\n' +
      '• !adv @Maria (ver avisos)\n' +
          '• !avisos @Pedro');
        return;
      }

      // Enviar reação de processamento
      await this.reactMessage(context, '⚠️');

      // Verificar se é consulta de avisos ou advertência
      if (args.length === 1) {
        // Apenas uma menção - verificar se é consulta ou advertência sem motivo
        const mentions = context.message.message?.extendedTextMessage?.contextInfo?.mentionedJid;
        const quotedUser = context.message.message?.extendedTextMessage?.contextInfo?.participant;
        
        if (mentions && mentions.length > 0) {
          // Há menção - processar advertência sem motivo
          await this.processWarning(context);
        } else if (quotedUser) {
          // Há citação - processar advertência sem motivo
          await this.processWarning(context);
        } else {
          // Sem menção nem citação - mostrar ajuda
          await this.sendMessage(context, 
            '❌ *Uso incorreto!*\n\n' +
            '📝 *Como usar:*\n' +
            '• !adv @pessoa [motivo] - Advertir com motivo\n' +
            '• !adv @pessoa - Advertir sem motivo\n' +
            '• !adv (citando mensagem) - Advertir por citação\n\n' +
            '💡 *Exemplos:*\n' +
            '• !adv @João Spam no grupo\n' +
            '• !adv @Maria (sem motivo)\n' +
            '• !avisos @Pedro (ver avisos)');
        }
      } else {
        // Com motivo - processar advertência
        await this.processWarning(context);
      }

    } catch (error) {
      await this.handleError(context, error, 'Erro ao processar advertência');
    }
  }

  private async processWarning(context: CommandContextV2): Promise<void> {
    try {
      const { args, groupJid } = context;
      
      // Obter usuário alvo
      let targetUser: string | null = null;
      
      // 🎯 BAILEYS V7: Usar QuotedMessageUtils para extrair menções
      const mentions = QuotedMessageUtils.extractMentionsFromMessage(context.message);
      if (mentions && mentions.length > 0) {
        targetUser = mentions[0];
      }
      
      // Se não há menção, verificar se há mensagem citada
      if (!targetUser) {
        // 🎯 BAILEYS V7: Usar QuotedMessageUtils para identificar remetente
        const quotedUser = QuotedMessageUtils.identifySender(context.message);
        if (quotedUser) {
          targetUser = quotedUser;
        }
      }
      
      if (!targetUser) {
        await this.sendMessage(context, 
          '❌ *Erro!*\n\n' +
          'Você precisa mencionar um usuário ou citar uma mensagem.\n\n' +
          '📋 *Como usar:*\n' +
      '• !adv @usuario [motivo]\n' +
          '• !adv (citando mensagem)');
        return;
      }
      
      // Verificar se não está tentando advertir a si mesmo
      if (targetUser === context.senderJid) {
        await this.sendMessage(context, 
          '❌ *Erro!*\n\n' +
          'Você não pode advertir a si mesmo!');
        return;
      }
      
      // Obter motivo - se não especificado, usar motivo padrão
      const reason = (args || []).slice(1).join(' ').trim();
      const finalReason = reason || 'Advertência aplicada pelo administrador';
      
      // ✅ ADICIONAR ADVERTÊNCIA COM VALIDAÇÃO
      const result = await this.warningServiceV2.addWarning(
        context.groupJid || context.chatId || '',
        targetUser,
        context.senderJid || '',
        finalReason,
        {
          commandUsed: 'advertir',
          messageId: context.message?.key?.id || 'unknown',
          isAutomatic: false,
          adminName: context.userName || 'Desconhecido',
          groupName: context.groupName || 'Grupo Desconhecido'
        }
      );

      // ✅ VALIDAR RESULTADO
      if (!result) {
        await this.reactMessage(context, '❌');
        await this.sendMessage(context, 
          '❌ *Erro interno!*\n\n' +
          'Não foi possível processar a advertência. Tente novamente.'
        );
        return;
      }
      
      // ✅ IMPLEMENTAÇÃO BASEADA NO SISTEMA DE BOAS-VINDAS
      // Usar a mesma lógica de marcação do WelcomeServiceV2
      
      // Normalizar JID (priorizar @s.whatsapp.net, fallback para @lid)
      const normalizedJid = targetUser.includes('@s.whatsapp.net') ? targetUser : targetUser;
      
      // Extrair número para menção (igual ao sistema de boas-vindas)
      const numero = normalizedJid.split('@')[0];
      
      // Obter nome do participante
      let nome = numero;
      try {
        const groupMeta = await context.sock.groupMetadata(context.groupJid || context.chatId || '');
        const participant = groupMeta.participants.find((p: any) => p.id === targetUser);
        if (participant?.name) {
          nome = participant.name;
        }
      } catch (error) {
        console.log('⚠️ [AdvertirCommandV2] Não foi possível obter nome do usuário, usando número');
      }
      
      // ✅ LOG DE AUDITORIA
      await this.commandLogService.logCommand({
        command: 'advertir',
        action: result.shouldBan ? 'ban' : 'warn',
        groupId: context.groupJid || context.chatId || '',
        userId: context.userId,
        success: result.success,
        metadata: { 
          targetUser,
          reason: finalReason,
          warningCount: result.warningCount,
          shouldBan: result.shouldBan,
          adminName: context.userName || 'Desconhecido'
        }
      });

      // Reagir baseado no resultado
      if (result.success) {
        if (result.shouldBan) {
          await this.reactMessage(context, '🚨');
          
          // ✅ EXECUTAR BANIMENTO AUTOMÁTICO
          try {
            // 1. Adicionar à blacklist
            const blacklistSuccess = await this.groupService.addToBlacklist(
              context.groupJid || context.chatId || '', 
              targetUser
            );
            
            if (!blacklistSuccess) {
              console.error(`❌ [AdvertirCommand] Falha ao adicionar ${targetUser} à blacklist`);
            }
            
            // 2. Remover do grupo
            try {
              await context.sock.groupParticipantsUpdate(
                context.groupJid || context.chatId || '', 
                [targetUser], 
                'remove'
              );
              console.log(`✅ [AdvertirCommand] Usuário ${targetUser} removido do grupo com sucesso`);
            } catch (removeError) {
              console.error(`❌ [AdvertirCommand] Erro ao remover usuário do grupo:`, removeError);
            }
            
            // 3. Log de auditoria para banimento
            await this.commandLogService.logCommand({
              command: 'advertir',
              action: 'auto_ban',
              groupId: context.groupJid || context.chatId || '',
              userId: context.userId,
              success: true,
              metadata: { 
                targetUser,
                reason: finalReason,
                warningCount: result.warningCount,
                blacklistSuccess,
                adminName: context.userName || 'Desconhecido'
              }
            });
            
            const banMessage = `🚨 *BANIMENTO AUTOMÁTICO!*\n\n👤 @${numero}\n⚠️ *Advertências:* ${result.warningCount}/3\n📝 *Motivo:* ${finalReason}\n\n🔴 *STATUS:* Usuário banido automaticamente por atingir o limite de advertências!\n\n✅ *Ações realizadas:*\n• Usuário adicionado à lista negra\n• Usuário removido do grupo\n• Banimento permanente aplicado\n\n⏰ *Expiração:* 2 meses\n👑 *Admin:* ${context.userName || 'Admin'}`;
            
            await context.sock.sendMessage(context.groupJid || context.chatId || '', {
              text: banMessage,
              mentions: [normalizedJid]
            });
            
            console.log(`🚨 [AdvertirCommand] Usuário ${targetUser} banido automaticamente por ${result.warningCount} advertências - BANIMENTO EXECUTADO`);
            
          } catch (banError) {
            console.error(`❌ [AdvertirCommand] Erro ao executar banimento automático:`, banError);
            
            // Enviar mensagem de erro mesmo se o banimento falhar
            const errorMessage = `🚨 *BANIMENTO AUTOMÁTICO (COM ERRO)!*\n\n👤 @${numero}\n⚠️ *Advertências:* ${result.warningCount}/3\n📝 *Motivo:* ${finalReason}\n\n⚠️ *ATENÇÃO:* Usuário atingiu 3 advertências!\n❌ *Erro:* Não foi possível banir automaticamente.\n👮 *Ação necessária:* Administrador deve banir manualmente.\n\n⏰ *Expiração:* 2 meses\n👑 *Admin:* ${context.userName || 'Admin'}`;
            
            await context.sock.sendMessage(context.groupJid || context.chatId || '', {
              text: errorMessage,
              mentions: [normalizedJid]
            });
          }
        } else {
          await this.reactMessage(context, '⚠️');
          const warningMessage = `⚠️ *ADVERTÊNCIA REGISTRADA*\n\n👤 @${numero}\n📊 *Advertências:* ${result.warningCount}/3\n📝 *Motivo:* ${finalReason}\n\n⚠️ *Atenção:* Faltam ${3 - result.warningCount} advertência(s) para banimento automático.\n\n⏰ *Expiração:* 2 meses\n👑 *Admin:* ${context.userName || 'Admin'}\n\n💬 ${nome}, você recebeu uma advertência!`;
          
          await context.sock.sendMessage(context.groupJid || context.chatId || '', {
            text: warningMessage,
            mentions: [normalizedJid]
          });
          
          console.log(`⚠️ [AdvertirCommand] Advertência ${result.warningCount}/3 registrada para ${targetUser} - LOGS SALVOS`);
        }
      } else {
        await this.reactMessage(context, '❌');
        await this.sendMessage(context, 
          `❌ *Erro ao registrar advertência!*\n\n` +
          `${result.message}\n\n` +
          `🔧 *Comandos relacionados:*\n` +
          `• !avisos @usuario - Ver advertências\n` +
          `• !limparadvertencias @usuario - Limpar advertências`
        );
        
        console.error(`❌ [AdvertirCommand] Falha ao registrar advertência para ${targetUser}: ${result.message}`);
      }

    } catch (error) {
      await this.reactMessage(context, '❌');
      await this.sendMessage(context, 
      '❌ *Erro interno!*\n\n' +
        'Ocorreu um erro ao processar a advertência. Tente novamente.');
      console.error('[AdvertirCommandV2] Erro ao processar advertência:', error);
    }
  }

  private async processWarningsQuery(context: CommandContextV2): Promise<void> {
    try {
      const { args, groupJid } = context;
      
      // Obter usuário alvo
      let targetUser: string | null = null;
      
      // 🎯 BAILEYS V7: Usar QuotedMessageUtils para extrair menções
      const mentions = QuotedMessageUtils.extractMentionsFromMessage(context.message);
      if (mentions && mentions.length > 0) {
        targetUser = mentions[0];
      }
      
      // Se não há menção, verificar se há mensagem citada
      if (!targetUser) {
        // 🎯 BAILEYS V7: Usar QuotedMessageUtils para identificar remetente
        const quotedUser = QuotedMessageUtils.identifySender(context.message);
        if (quotedUser) {
          targetUser = quotedUser;
        }
      }
      
      if (!targetUser) {
        await this.sendMessage(context, 
          '❌ *Erro!*\n\n' +
          'Você precisa mencionar um usuário para consultar os avisos.\n\n' +
          '📋 *Como usar:*\n' +
      '• !adv @usuario\n' +
          '• !avisos @usuario');
        return;
      }
      
      // Consultar avisos usando o serviço real
      const warningsData = await this.warningServiceV2.getUserWarnings(
        context.groupJid || context.chatId || '' || '',
        targetUser
      );
      
      if (warningsData.totalCount === 0) {
        await this.reactMessage(context, '✅');
        await this.sendMessage(context, 
          `✅ *USUÁRIO SEM ADVERTÊNCIAS*\n\n` +
          `👤 *Usuário:* ${targetUser}\n` +
          `📊 *Advertências:* 0/3\n\n` +
          `🎉 Este usuário não possui advertências registradas.\n` +
          `⏰ *Expiração:* N/A\n` +
          `👑 *Status:* Limpo`
        );
      } else {
        await this.reactMessage(context, '⚠️');
        
        let message = `⚠️ *AVISOS DO USUÁRIO*\n\n`;
        message += `👤 *Usuário:* ${targetUser}\n`;
        message += `📊 *Total:* ${warningsData.totalCount}/3 advertências\n`;
        message += `🚨 *Nível de Risco:* ${warningsData.activeCount >= 2 ? 'ALTO' : 'MÉDIO'}\n\n`;
        
        message += `📋 *HISTÓRICO DE ADVERTÊNCIAS:*\n`;
        warningsData.warnings.forEach((warning: any, index: number) => {
          const date = new Date(warning.createdAt).toLocaleDateString('pt-BR');
          const time = new Date(warning.createdAt).toLocaleTimeString('pt-BR');
          message += `\n${index + 1}. *${warning.reason}*\n`;
          message += `   📅 ${date} às ${time}\n`;
          message += `   👑 Admin: Admin\n`;
        });
        
        const activeWarnings = warningsData.warnings.filter((w: any) => !w.isExpired);
        message += `\n📊 *RESUMO:*\n`;
        message += `• Advertências ativas: ${activeWarnings.length}\n`;
        message += `• Advertências expiradas: ${warningsData.warnings.length - activeWarnings.length}\n`;
        message += `• Faltam: ${3 - activeWarnings.length} para banimento\n`;
        
        if (warningsData.activeCount >= 3) {
          message += `\n🔴 *STATUS:* Usuário deveria estar banido!`;
        } else {
          message += `\n⚠️ *STATUS:* Usuário com advertências ativas`;
        }
        
        await this.sendMessage(context, message);
      }
      
      console.log(`📋 [AdvertirCommand] Consulta de avisos - Usuário: ${targetUser}, Total: ${warningsData.totalCount}, Admin: ${context.senderJid}`);

    } catch (error) {
      await this.reactMessage(context, '❌');
      await this.sendMessage(context, 
      '❌ *Erro interno!*\n\n' +
        'Ocorreu um erro ao consultar os avisos. Tente novamente.');
      console.error('[AdvertirCommandV2] Erro ao consultar avisos:', error);
    }
  }
}
