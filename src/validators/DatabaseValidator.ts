/**
 * 🔧 DATABASE VALIDATOR - VALIDADOR CENTRALIZADO
 * 
 * Sistema robusto de validações para o banco de dados.
 * Centraliza todas as verificações de integridade e consistência.
 */

import { injectable } from 'inversify';
import { MongoClient } from 'mongodb';

export interface ValidationResult {
  valid: boolean;
  reason?: string;
  data?: any;
}

export interface GroupValidationResult extends ValidationResult {
  group?: {
    id: string;
    name: string;
    participantCount: number;
    admins: number;
    members: number;
  };
}

export interface MemberValidationResult extends ValidationResult {
  member?: {
    userId: string;
    pushName: string;
    isAdmin: boolean;
    isOwner: boolean;
  };
}

@injectable()
export class DatabaseValidator {
  private client: MongoClient;
  private db: any;

  constructor() {
    this.client = new MongoClient(process.env.MONGODB_URI!);
  }

  private async ensureConnection(): Promise<void> {
    if (!this.db) {
      await this.client.connect();
      this.db = this.client.db('amandav2');
    }
  }

  /**
   * 🔍 Valida se grupo existe e tem dados completos
   */
  async validateGroup(groupId: string): Promise<GroupValidationResult> {
    try {
      await this.ensureConnection();
      
      const group = await this.db.collection('groups_v2').findOne({ groupId });
      
      if (!group) {
        return {
          valid: false,
          reason: 'Grupo não encontrado no banco de dados'
        };
      }

      // Verificar campos obrigatórios
      if (!group.name || !group.groupId || group.participantCount === undefined) {
        return {
          valid: false,
          reason: 'Dados do grupo incompletos',
          data: {
            hasName: !!group.name,
            hasGroupId: !!group.groupId,
            hasParticipantCount: group.participantCount !== undefined
          }
        };
      }

      return {
        valid: true,
        group: {
          id: group.groupId,
          name: group.name,
          participantCount: group.participantCount,
          admins: group.participants?.admins || 0,
          members: group.participants?.members || 0
        }
      };

    } catch (error) {
      return {
        valid: false,
        reason: `Erro ao validar grupo: ${error instanceof Error ? error.message : 'Erro desconhecido'}`
      };
    }
  }

  /**
   * 👤 Valida se membro existe e está no grupo
   */
  async validateMember(userId: string, groupId: string): Promise<MemberValidationResult> {
    try {
      await this.ensureConnection();
      
      // Verificar se membro existe globalmente
      const member = await this.db.collection('members_v2').findOne({ userId });
      if (!member) {
        return {
          valid: false,
          reason: 'Membro não encontrado no banco de dados'
        };
      }

      // Verificar se está no grupo
      const groupMember = await this.db.collection('groupmembers_v2').findOne({ 
        groupId, 
        userId 
      });
      
      if (!groupMember) {
        return {
          valid: false,
          reason: 'Membro não está no grupo'
        };
      }

      return {
        valid: true,
        member: {
          userId: member.userId,
          pushName: member.pushName,
          isAdmin: groupMember.isAdmin || false,
          isOwner: member.isOwner || false
        }
      };

    } catch (error) {
      return {
        valid: false,
        reason: `Erro ao validar membro: ${error instanceof Error ? error.message : 'Erro desconhecido'}`
      };
    }
  }

  /**
   * 👑 Valida se usuário é administrador do grupo
   */
  async validateAdmin(userId: string, groupId: string): Promise<ValidationResult> {
    try {
      await this.ensureConnection();
      
      // Primeiro, verificar no banco de dados
      const groupMember = await this.db.collection('groupmembers_v2').findOne({ 
        groupId, 
        userId,
        isAdmin: true 
      });
      
      if (groupMember) {
        return { valid: true };
      }

      // Se não encontrou no banco, verificar se é super admin ou owner
      const superAdminCheck = await this.db.collection('groupmembers_v2').findOne({ 
        groupId, 
        userId,
        isSuperAdmin: true 
      });

      if (superAdminCheck) {
        return { valid: true };
      }

      // Verificar se é owner global
      const globalOwnerCheck = await this.db.collection('members_v2').findOne({ 
        id: userId,
        isOwner: true 
      });

      if (globalOwnerCheck) {
        return { valid: true };
      }

      // Verificar se é admin global
      const globalAdminCheck = await this.db.collection('members_v2').findOne({ 
        id: userId,
        isGlobalAdmin: true 
      });

      if (globalAdminCheck) {
        return { valid: true };
      }
      
      return {
        valid: false,
        reason: 'Usuário não é administrador do grupo'
      };

    } catch (error) {
      console.error('❌ [DatabaseValidator] Erro ao validar admin:', error);
      return {
        valid: false,
        reason: `Erro ao validar admin: ${error instanceof Error ? error.message : 'Erro desconhecido'}`
      };
    }
  }

  /**
   * 🚫 Valida se usuário NÃO está na blacklist
   */
  async validateBlacklist(userId: string, groupId: string): Promise<ValidationResult> {
    try {
      await this.ensureConnection();
      
      const group = await this.db.collection('groups_v2').findOne({ 
        groupId,
        'settings.blacklist': userId 
      });
      
      if (group) {
        return {
          valid: false,
          reason: 'Usuário está na blacklist do grupo'
        };
      }

      return { valid: true };

    } catch (error) {
      return {
        valid: false,
        reason: `Erro ao validar blacklist: ${error instanceof Error ? error.message : 'Erro desconhecido'}`
      };
    }
  }

  /**
   * ⚙️ Valida se comando está habilitado no grupo
   */
  async validateCommandEnabled(commandName: string, groupId: string): Promise<ValidationResult> {
    try {
      await this.ensureConnection();
      
      const group = await this.db.collection('groups_v2').findOne({ groupId });
      
      if (!group?.settings?.disabledCommands) {
        return { valid: true };
      }

      if (group.settings.disabledCommands.includes(commandName)) {
        return {
          valid: false,
          reason: `Comando '${commandName}' está desabilitado neste grupo`
        };
      }

      return { valid: true };

    } catch (error) {
      return {
        valid: false,
        reason: `Erro ao validar comando: ${error instanceof Error ? error.message : 'Erro desconhecido'}`
      };
    }
  }

  /**
   * 🔍 Valida integridade geral do sistema
   */
  async validateSystemIntegrity(): Promise<ValidationResult> {
    try {
      await this.ensureConnection();
      
      // Verificar se as coleções principais existem
      const collections = await this.db.listCollections().toArray();
      const requiredCollections = ['groups_v2', 'members_v2', 'groupmembers_v2'];
      
      const missingCollections = requiredCollections.filter(
        (col: string) => !collections.some((c: any) => c.name === col)
      );

      if (missingCollections.length > 0) {
        return {
          valid: false,
          reason: `Coleções obrigatórias não encontradas: ${missingCollections.join(', ')}`
        };
      }

      return { valid: true };

    } catch (error) {
      return {
        valid: false,
        reason: `Erro ao validar integridade: ${error instanceof Error ? error.message : 'Erro desconhecido'}`
      };
    }
  }

  /**
   * 🔌 Fechar conexão
   */
  async close(): Promise<void> {
    if (this.client) {
      await this.client.close();
    }
  }
}
