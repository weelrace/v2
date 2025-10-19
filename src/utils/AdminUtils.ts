import { WASocket } from '@whiskeysockets/baileys';
import Logger from '@/utils/Logger';
import { JidNormalizer } from '@/utils/jid-normalizer';

/**
 * 🔧 UTILITÁRIOS PARA VERIFICAÇÃO DE ADMINISTRADOR
 * 
 * Sistema unificado e otimizado para verificação de permissões
 * de administrador no WhatsApp.
 */
export class AdminUtils {
  /**
   * Normaliza JID para comparação consistente
   */
  private static normalizeJid(jid: string): string {
    return JidNormalizer.normalizeToStandard(jid) || jid;
  }

  /**
   * Verifica se um usuário é administrador do grupo
   */
  public static async isUserAdmin(
    sock: WASocket,
    groupJid: string,
    userJid: string
  ): Promise<boolean> {
    try {
      if (!groupJid?.endsWith('@g.us')) {
        return false; // Em privado não há admins
      }

      const groupMeta = await sock.groupMetadata(groupJid);
      const normalizedUserJid = this.normalizeJid(userJid);
      
      const participant = groupMeta.participants.find(p => 
        this.normalizeJid(p.id) === normalizedUserJid
      );

      const isAdmin = participant?.admin === 'admin' || 
                     participant?.admin === 'superadmin';

      Logger.debug('Verificação de admin do usuário', {
        userJid: normalizedUserJid,
        isAdmin,
        context: 'admin_utils'
      });

      return isAdmin;
    } catch (error) {
      Logger.error('Erro ao verificar admin do usuário', { 
        error, 
        groupJid, 
        userJid,
        context: 'admin_utils' 
      });
      return false;
    }
  }

  /**
   * Verifica se o bot é administrador do grupo
   */
  public static async isBotAdmin(
    sock: WASocket,
    groupJid: string
  ): Promise<boolean> {
    try {
      if (!groupJid?.endsWith('@g.us')) {
        return false; // Em privado não há admins
      }

      const botJid = sock.user?.id;
      if (!botJid) {
        Logger.warn('JID do bot não encontrado', { context: 'admin_utils' });
        return false;
      }

      const groupMeta = await sock.groupMetadata(groupJid);
      const normalizedBotJid = this.normalizeJid(botJid);
      
      const participant = groupMeta.participants.find(p => 
        this.normalizeJid(p.id) === normalizedBotJid
      );

      const isAdmin = participant?.admin === 'admin' || 
                     participant?.admin === 'superadmin';

      Logger.debug('Verificação de admin do bot', {
        botJid: normalizedBotJid,
        isAdmin,
        context: 'admin_utils'
      });

      return isAdmin;
    } catch (error) {
      Logger.error('Erro ao verificar admin do bot', { 
        error, 
        groupJid,
        context: 'admin_utils' 
      });
      return false;
    }
  }

  /**
   * Verifica se um usuário é dono do bot
   */
  public static isBotOwner(userJid: string, ownerNumber: string): boolean {
    const normalizedUserJid = this.normalizeJid(userJid);
    const normalizedOwnerJid = this.normalizeJid(ownerNumber + '@s.whatsapp.net');
    
    return normalizedUserJid === normalizedOwnerJid;
  }

  /**
   * Verifica se um usuário é admin do bot (lista de admins)
   */
  public static isBotAdminUser(userJid: string, adminNumbers: string[]): boolean {
    const normalizedUserJid = this.normalizeJid(userJid);
    
    return adminNumbers.some(adminNumber => {
      const normalizedAdminJid = this.normalizeJid(adminNumber + '@s.whatsapp.net');
      return normalizedUserJid === normalizedAdminJid;
    });
  }

  /**
   * Obtém informações completas de permissão do usuário
   */
  public static async getUserPermissions(
    sock: WASocket,
    groupJid: string | undefined,
    userJid: string,
    ownerNumber: string,
    adminNumbers: string[] = []
  ): Promise<{
    isGroupAdmin: boolean;
    isBotAdmin: boolean;
    isBotOwner: boolean;
    userLevel: 'member' | 'admin' | 'owner';
  }> {
    const isBotOwner = this.isBotOwner(userJid, ownerNumber);
    const isBotAdmin = this.isBotAdminUser(userJid, adminNumbers);
    
    let isGroupAdmin = false;
    if (groupJid?.endsWith('@g.us')) {
      isGroupAdmin = await this.isUserAdmin(sock, groupJid, userJid);
    }

    let userLevel: 'member' | 'admin' | 'owner' = 'member';
    if (isBotOwner) {
      userLevel = 'owner';
    } else if (isBotAdmin || isGroupAdmin) {
      userLevel = 'admin';
    }

    return {
      isGroupAdmin,
      isBotAdmin,
      isBotOwner,
      userLevel
    };
  }
}
