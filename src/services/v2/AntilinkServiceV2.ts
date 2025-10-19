import { injectable, inject } from 'inversify';
import { MessageUtils } from '@/utils/MessageUtils';
import { GroupServiceV2 } from './GroupServiceV2';
import { UserServiceV2 } from './UserServiceV2';
import { TYPES } from '@/config/container-v2';

/**
 * 🔗 SERVIÇO DE ANTILINK V2
 * 
 * Sistema de detecção e proteção automática contra links
 */
@injectable()
export class AntilinkServiceV2 {
  constructor(
    @inject(TYPES.GroupServiceV2) private groupHandler: GroupServiceV2,
    @inject(TYPES.UserServiceV2) private userHandler: UserServiceV2
  ) {}

  /**
   * 🔍 Verifica se mensagem contém links
   */
  public containsLinks(text: string): boolean {
    if (!text) return false;
    
    const links = MessageUtils.extractLinks(text);
    return links.length > 0;
  }

  /**
   * 🛡️ Verifica se antilink está ativo no grupo
   */
  public async isAntilinkEnabled(groupId: string): Promise<boolean> {
    try {
      const group = await this.groupHandler.getGroup(groupId);
      return group?.protection?.antilink?.enabled || false;
    } catch (error) {
      console.error('[AntilinkServiceV2] Erro ao verificar antilink:', error);
      return false;
    }
  }

  /**
   * 👤 Verifica se usuário é admin (pode enviar links)
   */
  public async isUserAdmin(groupId: string, userId: string): Promise<boolean> {
    try {
      const user = await this.userHandler.getUserByJid(userId);
      return user?.permissions?.level === 'admin' || user?.permissions?.level === 'owner';
    } catch (error) {
      console.error('[AntilinkServiceV2] Erro ao verificar admin:', error);
      return false;
    }
  }

  /**
   * 🔗 Verifica se link é exceção permitida
   */
  public isLinkException(text: string, groupId: string): boolean {
    // Links de mídia do WhatsApp são permitidos
    const mediaPatterns = [
      /wa\.me\/\d+/,
      /whatsapp\.com\/\w+/,
      /instagram\.com\/p\//,
      /youtube\.com\/watch/,
      /youtu\.be\//
    ];

    const links = MessageUtils.extractLinks(text);
    return links.some(link => 
      mediaPatterns.some(pattern => pattern.test(link))
    );
  }

  /**
   * 🚫 Processa mensagem com antilink
   */
  public async processAntilink(
    sock: any, 
    message: any, 
    groupId: string, 
    userId: string, 
    messageText: string
  ): Promise<boolean> {
    try {
      // 1. Verificar se antilink está ativo
      const antilinkEnabled = await this.isAntilinkEnabled(groupId);
      if (!antilinkEnabled) {
        return false; // Antilink não está ativo
      }

      // 2. Verificar se usuário é admin
      const isAdmin = await this.isUserAdmin(groupId, userId);
      if (isAdmin) {
        return false; // Admin pode enviar links
      }

      // 3. Verificar se mensagem contém links
      if (!this.containsLinks(messageText)) {
        return false; // Não contém links
      }

      // 4. Verificar se é exceção permitida
      if (this.isLinkException(messageText, groupId)) {
        return false; // Link é exceção permitida
      }

      // 5. APAGAR MENSAGEM COM LINK
      await this.deleteMessage(sock, message);
      
      // 6. Enviar aviso
      await this.sendWarning(sock, groupId, userId, messageText);

      console.log(`🔗 [AntilinkServiceV2] Link detectado e mensagem apagada: ${messageText}`);
      return true;

    } catch (error) {
      console.error('[AntilinkServiceV2] Erro ao processar antilink:', error);
      return false;
    }
  }

  /**
   * 🗑️ Apaga mensagem com link
   */
  private async deleteMessage(sock: any, message: any): Promise<void> {
    try {
      const messageId = message.key.id;
      const chatId = message.key.remoteJid;
      const participant = message.key.participant;

      await sock.sendMessage(chatId, {
        delete: {
          remoteJid: chatId,
          fromMe: false,
          id: messageId,
          participant: participant
        }
      });

      console.log(`🗑️ [AntilinkServiceV2] Mensagem com link apagada: ${messageId}`);
    } catch (error) {
      console.error('[AntilinkServiceV2] Erro ao apagar mensagem:', error);
    }
  }

  /**
   * ⚠️ Envia aviso sobre link removido
   */
  private async sendWarning(sock: any, groupId: string, userId: string, messageText: string): Promise<void> {
    try {
      const links = MessageUtils.extractLinks(messageText);
      const linkCount = links.length;

      const warningMessage = 
        `🔗 *ANTILINK ATIVO*\n\n` +
        `⚠️ *Mensagem removida por conter ${linkCount} link(s)*\n\n` +
        `📝 *Links detectados:*\n` +
        `${links.map(link => `• ${link}`).join('\n')}\n\n` +
        `🛡️ *Proteção ativa:* Links não são permitidos neste grupo\n` +
        `💡 *Dica:* Use texto simples ou envie mídia diretamente`;

      await sock.sendMessage(groupId, { text: warningMessage });

      console.log(`⚠️ [AntilinkServiceV2] Aviso enviado para ${groupId}`);
    } catch (error) {
      console.error('[AntilinkServiceV2] Erro ao enviar aviso:', error);
    }
  }

  /**
   * 📊 Estatísticas do antilink
   */
  public async getAntilinkStats(groupId: string): Promise<any> {
    try {
      const group = await this.groupHandler.getGroup(groupId);
      const isEnabled = group?.protection?.antilink?.enabled || false;
      const exceptions = group?.protection?.antilink?.exceptions || [];

      return {
        enabled: isEnabled,
        exceptions: exceptions,
        totalExceptions: exceptions.length
      };
    } catch (error) {
      console.error('[AntilinkServiceV2] Erro ao obter estatísticas:', error);
      return { enabled: false, exceptions: [], totalExceptions: 0 };
    }
  }
}
