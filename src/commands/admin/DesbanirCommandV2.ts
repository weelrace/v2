import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { UserServiceV2 } from '@/services/v2/UserServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { LidResolutionService } from '@/services/LidResolutionService';

/**
 * 🔓 COMANDO DESBANIR - VERSÃO REFATORADA
 * 
 * Remove usuários da blacklist, permitindo que voltem ao grupo.
 * Suporte para desbanimento individual e múltiplo.
 */
@injectable()
export class DesbanirCommandV2 extends BaseCommandV2 {
  // Propriedades obrigatórias da BaseCommandV2
  protected readonly name = 'desbanir';
  protected readonly description = 'Remove usuários da blacklist, permitindo que voltem ao grupo';
  protected readonly usage = '!desbanir @pessoa1 @pessoa2 | !desbanir (citando mensagem) | !desbanir m (citando mensagem com menções)';
  protected readonly category = 'admin';
  protected readonly permissions = { 
    level: 'admin' as const, 
    requiresGroup: true, 
    requiresUserAdmin: true, 
    requiresBotAdmin: true, 
    cooldown: 0 
  };
  protected readonly aliases = ['unban', 'desban', 'liberar'];

  private validationPipeline: ValidationPipeline;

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
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'desbanir'
      });

      if (!validation.ok) {
        console.log(`❌ [DesbanirCommand] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [DesbanirCommand] Validação centralizada aprovada');
      
      // Analisar usuários a desbanir
      const usersToUnban = this.parseUsersToUnban(context);
      if (!usersToUnban.success) {
        await this.handleError(context, usersToUnban.error!, 'Erro na análise de usuários para desbanir');
        return;
      }

      // Validar usuários
      const validUsers = await this.validateUsersForUnban(context, usersToUnban.users!);
      if (validUsers.length === 0) {
        await this.handleError(context, null, 'Não há usuários válidos para desbanir.');
        return;
      }

      // Executar desbanimentos
      const results = await this.executeUnbans(context, validUsers);
      
      // Enviar resultado
      await this.sendUnbanResults(context, results);

      console.log(`🔓 [DesbanirCommand] ${results.successCount} usuários desbanidos por ${context.senderJid}`);

    } catch (error) {
      console.error('❌ [DesbanirCommand] Erro ao executar desbanimento:', error);
      await this.handleError(context, null, 'Erro interno ao processar desbanimento. Tente novamente.');
    }
  }

  /**
   * 📝 Analisa argumentos para determinar usuários a desbanir
   */
  private parseUsersToUnban(context: CommandContextV2): {
    success: boolean;
    error?: string;
    users?: string[];
  } {
    const { args } = context;

    // Comando "m" - múltiplas menções de mensagem citada
    if (args && args.length > 0 && (args && args[0]).toLowerCase() === 'm') {
      const quotedMentions = this.getQuotedMentions(context);
      if (!quotedMentions || quotedMentions.length === 0) {
        return {
          success: false,
          error: 'Use "!desbanir m" citando uma mensagem que contenha menções de usuários.'
        };
      }

      return {
        success: true,
        users: quotedMentions
      };
    }

    // Menções diretas no comando
    const directMentions = this.getDirectMentions(context);
    if (directMentions && directMentions.length > 0) {
      return {
        success: true,
        users: directMentions
      };
    }

    // Mensagem citada (usuário único)
    const quotedUser = this.getQuotedUser(context);
    if (quotedUser) {
      return {
        success: true,
        users: [quotedUser]
      };
    }

    // Verificar se há números de telefone nos argumentos
    const phoneNumbers = this.extractPhoneNumbers(args || []);
    if (phoneNumbers.length > 0) {
      return {
        success: true,
        users: phoneNumbers
      };
    }

    // Nenhum usuário especificado
    return {
      success: false,
      error: 'Especifique usuários para desbanir:\n' +
             '• !desbanir @pessoa1 @pessoa2\n' +
             '• !desbanir (citando mensagem)\n' +
             '• !desbanir m (citando mensagem com menções)\n' +
             '• !desbanir +5511999999999 (por número de telefone)'
    };
  }

  /**
   * 📱 Extrai números de telefone dos argumentos
   */
  private extractPhoneNumbers(args: string[]): string[] {
    const phoneNumbers: string[] = [];
    
    for (const arg of args) {
      // Remover caracteres não numéricos exceto +
      const cleanNumber = arg.replace(/[^\d+]/g, '');
      
      // Verificar se é um número de telefone válido
      if (this.isValidPhoneNumber(cleanNumber)) {
        // Converter para formato JID do WhatsApp
        const jid = this.phoneToJid(cleanNumber);
        if (jid) {
          phoneNumbers.push(jid);
        }
      }
    }
    
    return phoneNumbers;
  }

  /**
   * ✅ Valida se é um número de telefone válido
   */
  private isValidPhoneNumber(phone: string): boolean {
    // Remover + se presente
    const cleanPhone = phone.replace('+', '');
    
    // Verificar se tem pelo menos 10 dígitos e no máximo 15
    if (cleanPhone.length < 10 || cleanPhone.length > 15) {
      return false;
    }
    
    // Verificar se contém apenas dígitos
    return /^\d+$/.test(cleanPhone);
  }

  /**
   * 🔄 Converte número de telefone para JID do WhatsApp
   */
  private phoneToJid(phone: string): string | null {
    try {
      // Remover + se presente
      let cleanPhone = phone.replace('+', '');
      
      // Adicionar código do país se não tiver (assumir Brasil)
      if (!cleanPhone.startsWith('55')) {
        cleanPhone = '55' + cleanPhone;
      }
      
      // Retornar JID formatado
      return `${cleanPhone}@s.whatsapp.net`;
    } catch (error) {
      console.error('[DesbanirCommandV2] Erro ao converter telefone para JID:', error);
      return null;
    }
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
    const quotedMessage = context.replyToMessageId;
    return context.message?.message?.extendedTextMessage?.contextInfo?.quotedMessage?.message?.extendedTextMessage?.contextInfo?.mentionedJid || null;
  }

  /**
   * 👤 Obtém usuário de mensagem citada
   */
  private getQuotedUser(context: CommandContextV2): string | null {
    return context.message.message?.extendedTextMessage?.contextInfo?.participant || null;
  }

  /**
   * ✅ Valida usuários para desbanimento
   */
  private async validateUsersForUnban(context: CommandContextV2, usersToUnban: string[]): Promise<string[]> {
    // ✅ NORMALIZAR TODOS OS JIDs para formato padrão (@s.whatsapp.net)
    const normalizedUsers = usersToUnban.map(jid => LidResolutionService.toStandardJid(jid));
    console.log('[DesbanirCommand] JIDs normalizados:', normalizedUsers);

    // Remover usuário que está executando o comando
    let validUsers = normalizedUsers.filter(userId => userId !== context.senderJid);
    if (validUsers.length !== usersToUnban.length) {
      await this.sendMessage(context, '⚠️ Você não pode desbanir a si mesmo! Ignorando...');
    }

    // Remover o bot
    validUsers = validUsers.filter(userId => userId !== context.sock.user?.id);
    if (validUsers.length !== usersToUnban.filter(u => u !== context.senderJid).length) {
      await this.sendMessage(context, '⚠️ Você não pode desbanir o bot! Ignorando...');
    }

    // Verificar se usuários estão realmente banidos
    const bannedUsers: string[] = [];
    for (const userId of validUsers) {
      try {
        const isBlacklisted = await this.groupService.isUserBlacklisted(context.groupJid || context.chatId || '' || '', userId || '');
        if (isBlacklisted) {
          bannedUsers.push(userId || '');
        }
      } catch (error) {
        console.error('[DesbanirCommandV2] Erro ao verificar blacklist:', error);
      }
    }

    const notBannedCount = validUsers.length - bannedUsers.length;
    if (notBannedCount > 0) {
      await this.sendMessage(context, `⚠️ ${notBannedCount} usuário(s) não estão banidos! Ignorando...`);
    }

    return bannedUsers;
  }

  /**
   * 🔓 Executa os desbanimentos
   */
  private async executeUnbans(
    context: CommandContextV2, 
    usersToUnban: string[]
  ): Promise<{
    successCount: number;
    errorCount: number;
    unbannedUsers: string[];
  }> {
    let successCount = 0;
    let errorCount = 0;
    const unbannedUsers: string[] = [];

    for (const targetJid of usersToUnban) {
      try {
        // Remover da blacklist
        const unbanSuccess = await this.groupService.removeFromBlacklist(context.groupJid || context.chatId || '' || '', targetJid);
        if (unbanSuccess) {
          successCount++;
          unbannedUsers.push(targetJid);
          console.log(`🔓 [DesbanirCommand] Usuário ${targetJid} desbanido com sucesso`);
        } else {
          errorCount++;
        }
      } catch (error) {
        console.error('[DesbanirCommandV2] Erro ao desbanir usuário:', error);
        errorCount++;
      }
    }

    return { successCount, errorCount, unbannedUsers };
  }

  /**
   * 📊 Envia resultados do desbanimento
   */
  private async sendUnbanResults(
    context: CommandContextV2,
    results: { successCount: number; errorCount: number; unbannedUsers: string[] }
  ): Promise<void> {
    const { successCount, errorCount, unbannedUsers } = results;
    const totalProcessed = successCount + errorCount;

    let message = '🔓 **DESBANIMENTO CONCLUÍDO**\n\n';
    message += `👥 **Usuários processados:** ${totalProcessed}\n`;
    message += `✅ **Desbanidos com sucesso:** ${successCount}\n`;

    if (errorCount > 0) {
      message += `❌ **Erros:** ${errorCount}\n`;
    }

    message += `⏰ **Data:** ${new Date().toLocaleString('pt-BR')}\n\n`;

    if (successCount > 0) {
      message += `🎉 **Usuários removidos da blacklist**\n`;
      message += `🔄 **Agora podem voltar ao grupo se forem adicionados**`;
    }

    await context.sock.sendMessage(context.groupJid || context.chatId || '' || '', {
      text: message,
      mentions: unbannedUsers
    });
  }
}
