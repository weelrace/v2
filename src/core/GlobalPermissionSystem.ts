/**
 * 🌍 SISTEMA GLOBAL DE PERMISSÕES
 * 
 * Sistema unificado para identificação de membros e administradores
 * em todos os comandos do bot Amanda.
 * 
 * @author Wellington
 * @version 2.0.0
 */

import { WASocket } from '@whiskeysockets/baileys';
import { JidNormalizer } from '@/utils/jid-normalizer';

/**
 * 🎯 Níveis de permissão do sistema
 */
export enum PermissionLevel {
  MEMBER = 'member',
  ADMIN = 'admin',
  OWNER = 'owner'
}

/**
 * 📊 Resultado da verificação de permissões
 */
export interface PermissionCheckResult {
  level: PermissionLevel;
  isOwner: boolean;
  isGlobalAdmin: boolean;
  isGroupAdmin: boolean;
  hasPermission: boolean;
  reason?: string;
}

/**
 * 🔧 Contexto para verificação de permissões
 */
export interface PermissionContext {
  userJid: string;
  groupJid?: string;
  sock?: WASocket;
  commandName?: string;
}

/**
 * 🌍 SISTEMA GLOBAL DE PERMISSÕES
 */
export class GlobalPermissionSystem {
  private static instance: GlobalPermissionSystem;
  private ownerNumbers: string[] = [];
  private adminNumbers: string[] = [];

  private constructor() {
    this.loadConfiguration();
  }

  /**
   * 🔄 Obtém instância singleton
   */
  public static getInstance(): GlobalPermissionSystem {
    if (!GlobalPermissionSystem.instance) {
      GlobalPermissionSystem.instance = new GlobalPermissionSystem();
    }
    return GlobalPermissionSystem.instance;
  }

  /**
   * ⚙️ Carrega configuração das variáveis de ambiente
   */
  private loadConfiguration(): void {
    this.ownerNumbers = (process.env.OWNER_NUMBERS || '').split(',').map(n => n.trim()).filter(n => n);
    this.adminNumbers = (process.env.ADMIN_NUMBERS || '').split(',').map(n => n.trim()).filter(n => n);
    
    console.log('🌍 [GlobalPermissionSystem] Configuração carregada:', {
      ownerNumbers: this.ownerNumbers,
      adminNumbers: this.adminNumbers
    });
  }

  /**
   * 🔍 Normaliza JID para comparação consistente
   */
  private normalizeJid(jid: string): string {
    return JidNormalizer.normalizeToStandard(jid) || jid;
  }

  /**
   * 📞 Obtém número do JID (sem sufixos)
   */
  private getJidNumber(jid: string): string {
    return jid.replace('@s.whatsapp.net', '').replace('@c.us', '').replace('@g.us', '');
  }

  /**
   * 👑 Verifica se é owner do bot
   */
  public isOwner(userJid: string): boolean {
    const userNumber = this.getJidNumber(userJid);
    const isOwner = this.ownerNumbers.includes(userNumber);
    
    console.log('👑 [GlobalPermissionSystem] Verificação de owner:', {
      userJid,
      userNumber,
      ownerNumbers: this.ownerNumbers,
      isOwner
    });
    
    return isOwner;
  }

  /**
   * 🛡️ Verifica se é admin global do bot
   */
  public isGlobalAdmin(userJid: string): boolean {
    const userNumber = this.getJidNumber(userJid);
    const isAdmin = this.adminNumbers.includes(userNumber);
    
    console.log('🛡️ [GlobalPermissionSystem] Verificação de admin global:', {
      userJid,
      userNumber,
      adminNumbers: this.adminNumbers,
      isAdmin
    });
    
    return isAdmin;
  }

  /**
   * 👥 Verifica se é admin do grupo (via WhatsApp API)
   */
  public async isGroupAdmin(context: PermissionContext): Promise<boolean> {
    try {
      if (!context.groupJid?.endsWith('@g.us') || !context.sock) {
        return false; // Não é grupo ou não tem socket
      }

      console.log('👥 [GlobalPermissionSystem] Verificando admin do grupo:', {
        userJid: context.userJid,
        groupJid: context.groupJid
      });

      const groupMeta = await context.sock.groupMetadata(context.groupJid);
      const normalizedUserJid = this.normalizeJid(context.userJid);
      
      const participant = groupMeta.participants.find((p: any) => {
        const normalizedParticipantJid = this.normalizeJid(p.id);
        return normalizedParticipantJid === normalizedUserJid;
      });

      if (!participant) {
        console.log('❌ [GlobalPermissionSystem] Participante não encontrado no grupo');
        return false;
      }

      const isAdmin = participant.admin === 'admin' || 
                     participant.admin === 'superadmin' ||
                     (participant.admin as any) === true;

      console.log('👥 [GlobalPermissionSystem] Resultado da verificação de admin do grupo:', {
        userJid: context.userJid,
        participantId: participant.id,
        adminValue: participant.admin,
        adminType: typeof participant.admin,
        isAdmin
      });

      return isAdmin;
    } catch (error) {
      console.error('❌ [GlobalPermissionSystem] Erro ao verificar admin do grupo:', error);
      return false;
    }
  }

  /**
   * 🎯 Verifica permissões completas do usuário
   */
  public async checkPermissions(context: PermissionContext): Promise<PermissionCheckResult> {
    const isOwner = this.isOwner(context.userJid);
    const isGlobalAdmin = this.isGlobalAdmin(context.userJid);
    let isGroupAdmin = false;

    // Verificar admin do grupo apenas se for mensagem de grupo
    if (context.groupJid?.endsWith('@g.us')) {
      isGroupAdmin = await this.isGroupAdmin(context);
    }

    // Determinar nível final
    let level: PermissionLevel;
    if (isOwner) {
      level = PermissionLevel.OWNER;
    } else if (isGlobalAdmin || isGroupAdmin) {
      level = PermissionLevel.ADMIN;
    } else {
      level = PermissionLevel.MEMBER;
    }

    const result: PermissionCheckResult = {
      level,
      isOwner,
      isGlobalAdmin,
      isGroupAdmin,
      hasPermission: true // Será ajustado pelas verificações específicas
    };

    console.log('🎯 [GlobalPermissionSystem] Verificação completa de permissões:', {
      userJid: context.userJid,
      groupJid: context.groupJid,
      result
    });

    return result;
  }

  /**
   * ✅ Verifica se usuário tem permissão para comando específico
   */
  public async hasPermissionForCommand(
    context: PermissionContext,
    requiredLevel: PermissionLevel,
    requiresGroupAdmin: boolean = false
  ): Promise<PermissionCheckResult> {
    const permissions = await this.checkPermissions(context);
    
    // Verificar nível mínimo necessário
    const levelHierarchy = {
      [PermissionLevel.MEMBER]: 1,
      [PermissionLevel.ADMIN]: 2,
      [PermissionLevel.OWNER]: 3
    };

    const userLevelValue = levelHierarchy[permissions.level];
    const requiredLevelValue = levelHierarchy[requiredLevel];

    if (userLevelValue < requiredLevelValue) {
      return {
        ...permissions,
        hasPermission: false,
        reason: `Nível insuficiente. Necessário: ${requiredLevel}, Atual: ${permissions.level}`
      };
    }

    // Verificar se precisa ser admin do grupo específico
    if (requiresGroupAdmin && context.groupJid?.endsWith('@g.us')) {
      if (!permissions.isGroupAdmin && !permissions.isOwner && !permissions.isGlobalAdmin) {
        return {
          ...permissions,
          hasPermission: false,
          reason: 'Você precisa ser administrador do grupo para usar este comando'
        };
      }
    }

    return {
      ...permissions,
      hasPermission: true
    };
  }

  /**
   * 🔄 Recarrega configuração (útil para desenvolvimento)
   */
  public reloadConfiguration(): void {
    this.loadConfiguration();
    console.log('🔄 [GlobalPermissionSystem] Configuração recarregada');
  }

  /**
   * 📊 Obtém estatísticas do sistema
   */
  public getStats(): any {
    return {
      ownerCount: this.ownerNumbers.length,
      adminCount: this.adminNumbers.length,
      ownerNumbers: this.ownerNumbers,
      adminNumbers: this.adminNumbers
    };
  }
}

/**
 * 🚀 Função helper para uso fácil nos comandos
 */
export async function checkUserPermission(
  context: PermissionContext,
  requiredLevel: PermissionLevel = PermissionLevel.MEMBER,
  requiresGroupAdmin: boolean = false
): Promise<PermissionCheckResult> {
  const system = GlobalPermissionSystem.getInstance();
  return await system.hasPermissionForCommand(context, requiredLevel, requiresGroupAdmin);
}

/**
 * 🎯 Função helper para verificação rápida de owner
 */
export function isUserOwner(userJid: string): boolean {
  const system = GlobalPermissionSystem.getInstance();
  return system.isOwner(userJid);
}

/**
 * 🛡️ Função helper para verificação rápida de admin global
 */
export function isUserGlobalAdmin(userJid: string): boolean {
  const system = GlobalPermissionSystem.getInstance();
  return system.isGlobalAdmin(userJid);
}

/**
 * 👥 Função helper para verificação rápida de admin do grupo
 */
export async function isUserGroupAdmin(context: PermissionContext): Promise<boolean> {
  const system = GlobalPermissionSystem.getInstance();
  return await system.isGroupAdmin(context);
}
