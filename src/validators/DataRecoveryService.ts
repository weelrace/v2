/**
 * 🔄 DATA RECOVERY SERVICE - SERVIÇO DE RECUPERAÇÃO AUTOMÁTICA
 * 
 * Sincroniza dados do WhatsApp com o banco quando há inconsistências.
 */

import { injectable, inject } from 'inversify';
import { MongoClient } from 'mongodb';
import { DatabaseValidator } from './DatabaseValidator';
import { TYPES } from '@/config/container-v2';

export interface RecoveryResult {
  success: boolean;
  reason?: string;
  data?: any;
}

@injectable()
export class DataRecoveryService {
  private client: MongoClient;
  private db: any;
  private validator: DatabaseValidator;

  constructor(@inject(TYPES.DatabaseValidator) validator: DatabaseValidator) {
    this.client = new MongoClient(process.env.MONGODB_URI!);
    this.validator = validator;
  }

  private async ensureConnection(): Promise<void> {
    if (!this.db) {
      await this.client.connect();
      this.db = this.client.db('amandav2');
    }
  }

  /**
   * 🔄 Recuperar dados do grupo
   */
  async recoverGroupData(sock: any, groupId: string): Promise<RecoveryResult> {
    try {
      await this.ensureConnection();
      
      console.log(`🔄 [DataRecovery] Sincronizando dados do grupo ${groupId}`);
      
      // Buscar dados reais do WhatsApp
      const groupMeta = await sock.groupMetadata(groupId);
      
      // Atualizar banco com dados reais
      await this.db.collection('groups_v2').updateOne(
        { groupId },
        { $set: {
          groupId,
          name: groupMeta.subject,
          participantCount: groupMeta.participants.length,
          participants: {
            total: groupMeta.participants.length,
            admins: groupMeta.participants.filter((p: any) => p.admin).length,      
            members: groupMeta.participants.filter((p: any) => !p.admin).length
          },
          lastSync: new Date(),
          createdAt: new Date()
        }},
        { upsert: true }
      );

      // Sincronizar membros
      await this.syncGroupMembers(groupId, groupMeta.participants);
      
      console.log(`✅ [DataRecovery] Grupo ${groupId} sincronizado com sucesso`);
      
      return {
        success: true,
        data: {
          name: groupMeta.subject,
          participantCount: groupMeta.participants.length,
          admins: groupMeta.participants.filter((p: any) => p.admin).length
        }
      };

    } catch (error) {
      console.error(`❌ [DataRecovery] Erro ao sincronizar grupo ${groupId}:`, error);
      
      return {
        success: false,
        reason: `Erro ao sincronizar grupo: ${error instanceof Error ? error.message : 'Erro desconhecido'}`
      };
    }
  }

  /**
   * 👥 Sincronizar membros do grupo
   */
  private async syncGroupMembers(groupId: string, participants: any[]): Promise<void> {
    for (const participant of participants) {
      // Criar/atualizar membro global
      await this.db.collection('members_v2').updateOne(
        { userId: participant.id },
        { $set: {
          userId: participant.id,
          pushName: participant.name || participant.id.split('@')[0],
          isAdmin: participant.admin === 'admin' || participant.admin === 'superadmin',
          isOwner: false, // Será definido por configuração
          lastSeen: new Date(),
          createdAt: new Date()
        }},
        { upsert: true }
      );

      // Criar/atualizar relação grupo-membro
      await this.db.collection('groupmembers_v2').updateOne(
        { groupId, userId: participant.id },
        { $set: {
          groupId,
          userId: participant.id,
          isAdmin: participant.admin === 'admin' || participant.admin === 'superadmin',
          joinedAt: new Date(),
          lastActivity: new Date()
        }},
        { upsert: true }
      );
    }
  }

  /**
   * 🔍 Verificar e corrigir inconsistências
   */
  async checkAndFixInconsistencies(sock: any, groupId: string): Promise<RecoveryResult> {
    try {
      // Verificar se grupo existe e está válido
      const groupValidation = await this.validator.validateGroup(groupId);
      
      if (groupValidation.valid) {
        return {
          success: true,
          reason: 'Grupo já está consistente'
        };
      }

      // Tentar recuperar dados
      return await this.recoverGroupData(sock, groupId);

    } catch (error) {
      return {
        success: false,
        reason: `Erro ao verificar inconsistências: ${error instanceof Error ? error.message : 'Erro desconhecido'}`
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
