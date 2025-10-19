/**
 * 🚀 VALIDATION PIPELINE - PIPELINE ÚNICO DE VALIDAÇÕES
 * 
 * Sistema centralizado que executa todas as validações necessárias
 * de forma organizada e eficiente.
 * 
 * ✅ NOVA FUNCIONALIDADE: Cria/atualiza dados automaticamente ao invés de retornar erros
 */

import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { DatabaseValidator } from './DatabaseValidator';
import { ValidationLogger } from './ValidationLogger';
import { DataRecoveryService } from './DataRecoveryService';
import { CommandContextV2 } from '@/core/BaseCommandV2';
import { MongoClient } from 'mongodb';

export interface ValidationRequirements {
  group?: boolean;
  member?: boolean;
  admin?: boolean;
  blacklist?: boolean;
  command?: string;
}

export interface ValidationResult {
  ok: boolean;
  reason?: string;
  details?: Record<string, unknown>;
  recovered?: boolean;
}

@injectable()
export class ValidationPipeline {
  private client: MongoClient;
  private db: any; // MongoDB database instance

  constructor(
    @inject(TYPES.DatabaseValidator) private validator: DatabaseValidator,
    @inject(TYPES.ValidationLogger) private logger: ValidationLogger,
    @inject(TYPES.DataRecoveryService) private recovery: DataRecoveryService
  ) {
    this.client = new MongoClient(process.env.MONGODB_URI!);
  }

  private async ensureConnection(): Promise<void> {
    if (!this.db) {
      await this.client.connect();
      this.db = this.client.db('amandav2');
    }
  }

  /**
   * 🔍 Executar pipeline de validação COM CRIAÇÃO AUTOMÁTICA
   * ✅ NOVA FUNCIONALIDADE: Cria/atualiza dados automaticamente ao invés de retornar erros
   */
  async validate(
    context: CommandContextV2,
    requirements: ValidationRequirements
  ): Promise<ValidationResult> {
    try {
      // 1. Garantir que grupo existe (criar se necessário)
      if (requirements.group) {
        const groupResult = await this.ensureGroupExists(context);
        if (!groupResult.ok) {
          return groupResult;
        }
      }

      // 2. Garantir que membro existe (criar se necessário)
      if (requirements.member) {
        const memberResult = await this.ensureMemberExists(context);
        if (!memberResult.ok) {
          return memberResult;
        }
      }

      // 3. Verificar admin (sem criar, apenas validar)
      if (requirements.admin) {
        const adminResult = await this.validateAdminOnly(context);
        if (!adminResult.ok) {
          return adminResult;
        }
      }

      // 4. Verificar blacklist (sem criar, apenas validar)
      if (requirements.blacklist) {
        const blacklistResult = await this.validateBlacklistOnly(context);
        if (!blacklistResult.ok) {
          return blacklistResult;
        }
      }

      // 5. Verificar comando habilitado (sem criar, apenas validar)
      if (requirements.command) {
        const commandResult = await this.validateCommandOnly(context, requirements.command);
        if (!commandResult.ok) {
          return commandResult;
        }
      }

      return { ok: true };

    } catch (error) {
      console.error('❌ [ValidationPipeline] Erro interno:', error);
      
      return {
        ok: false,
        reason: `Erro interno de validação: ${error instanceof Error ? error.message : 'Erro desconhecido'}`
      };
    }
  }

  /**
   * 🏗️ GARANTIR QUE GRUPO EXISTE (criar se necessário)
   */
  private async ensureGroupExists(context: CommandContextV2): Promise<ValidationResult> {
    if (!context.groupId) {
      return {
        ok: false,
        reason: 'Comando requer grupo'
      };
    }

    try {
      await this.ensureConnection();
      
      console.log(`🏗️ [ValidationPipeline] Garantindo que grupo ${context.groupId} existe`);
      
      // Buscar dados reais do WhatsApp
      const groupMeta = await context.sock.groupMetadata(context.groupId);
      
      // Garantir que grupo existe (usando upsert para evitar duplicatas)
      const groupResult = await this.db.collection('groups_v2').updateOne(
        { groupId: context.groupId },
        {
          $set: {
            groupId: context.groupId,
            name: groupMeta.subject || 'Grupo',
            subject: groupMeta.subject || 'Grupo',
            participantCount: groupMeta.participants?.length || 0,
            participants: {
              total: groupMeta.participants?.length || 0,
              admins: groupMeta.participants?.filter((p: { admin?: string }) => p.admin === 'admin' || p.admin === 'superadmin').length || 0,
              members: groupMeta.participants?.filter((p: { admin?: string }) => !p.admin || p.admin === 'false').length || 0,
              adminsList: groupMeta.participants?.filter((p: { admin?: string }) => p.admin === 'admin' || p.admin === 'superadmin').map((p: { id: string }) => p.id) || [],
              membersList: groupMeta.participants?.filter((p: { admin?: string }) => !p.admin || p.admin === 'false').map((p: { id: string }) => p.id) || []
            },
            settings: {
              welcomeEnabled: false,
              farewellEnabled: false,
              antiSpam: true,
              autoSticker: false,
              disabledCommands: [],
              blacklist: []
            },
            updatedAt: new Date(),
            lastSync: new Date(),
            lastActivity: new Date()
          },
          $setOnInsert: {
            createdAt: new Date()
          }
        },
        { upsert: true }
      );
      
      if (groupResult.upsertedCount > 0) {
        console.log(`✅ [ValidationPipeline] Grupo ${context.groupId} criado`);
      } else {
        console.log(`✅ [ValidationPipeline] Grupo ${context.groupId} atualizado`);
      }

      return { ok: true, recovered: true };

    } catch (error) {
      console.error(`❌ [ValidationPipeline] Erro ao criar grupo ${context.groupId}:`, error);
      return {
        ok: false,
        reason: `Erro ao criar grupo: ${error instanceof Error ? error.message : 'Erro desconhecido'}`
      };
    }
  }

  /**
   * 👤 GARANTIR QUE MEMBRO EXISTE (criar se necessário)
   */
  private async ensureMemberExists(context: CommandContextV2): Promise<ValidationResult> {
    if (!context.senderJid || !context.groupId) {
      return {
        ok: false,
        reason: 'Usuário ou grupo não especificado'
      };
    }

    try {
      await this.ensureConnection();
      
      console.log(`👤 [ValidationPipeline] Garantindo que membro ${context.senderJid} existe`);
      
      // Buscar dados reais do WhatsApp
      const groupMeta = await context.sock.groupMetadata(context.groupId);
      const participant = groupMeta.participants?.find((p: { id: string; name?: string; admin?: string }) => p.id === context.senderJid);
      
      // Extrair informações do JID/LID
      const [userId, domain] = context.senderJid.split('@');
      const isLID = domain === 'lid.whatsapp.net';
      const isJID = domain === 's.whatsapp.net';
      
      // Gerar nome de exibição baseado no tipo de ID
      let displayName = participant?.name || userId;
      if (isLID) {
        displayName = participant?.name || `Usuário ${userId.substring(0, 8)}...`;
      }

      // Garantir que membro global existe (usando upsert para evitar duplicatas)
      const memberResult = await this.db.collection('members_v2').updateOne(
        { id: context.senderJid }, // Usar 'id' que é o campo único no schema
        {
          $set: {
            id: context.senderJid, // Campo 'id' obrigatório e único (JID ou LID)
            number: isJID ? userId : `lid_${userId}`, // Número ou LID formatado
            pushName: displayName,
            name: displayName,
            displayName: displayName,
            isBot: false,
            isOwner: false,
            isGlobalAdmin: false,
            isBlocked: false,
            isVerified: false,
            lastSeen: new Date(),
            updatedAt: new Date(),
            isActive: true,
            migrationSource: 'validation_pipeline',
            // Adicionar metadados para identificar tipo de ID
            raw: {
              ...(participant?.raw || {}),
              idType: isLID ? 'LID' : 'JID',
              domain: domain,
              originalUserId: userId
            }
          },
          $setOnInsert: {
            createdAt: new Date(),
            joinedAt: new Date(),
            lastActivity: new Date(),
            totalMessages: 0,
            totalCommands: 0,
            totalGroups: 1,
            stats: {
              totalMessages: 0,
              totalCommands: 0,
              totalGroups: 1,
              lastActivity: new Date()
            },
            preferences: {
              language: 'pt-BR',
              timezone: 'America/Sao_Paulo',
              notifications: true,
              privacy: {
                showLastSeen: true,
                showProfilePic: true,
                showStatus: true
              }
            },
            socialMedia: {
              instagram: '',
              twitter: '',
              facebook: ''
            }
          }
        },
        { upsert: true }
      );
      
      if (memberResult.upsertedCount > 0) {
        console.log(`✅ [ValidationPipeline] Membro global ${isLID ? 'LID' : 'JID'} ${context.senderJid} criado`);
      } else {
        console.log(`✅ [ValidationPipeline] Membro global ${isLID ? 'LID' : 'JID'} ${context.senderJid} atualizado`);
      }

      // Garantir que relação grupo-membro existe (usando upsert para evitar duplicatas)
      const groupMemberResult = await this.db.collection('groupmembers_v2').updateOne(
        { groupId: context.groupId, userId: context.senderJid },
        {
          $set: {
            groupId: context.groupId,
            userId: context.senderJid,
            isAdmin: participant?.admin === 'admin' || participant?.admin === 'superadmin' || false,
            isSuperAdmin: participant?.admin === 'superadmin' || false,
            lastActivity: new Date(),
            updatedAt: new Date(),
            // Metadados do tipo de ID
            idType: isLID ? 'LID' : 'JID',
            domain: domain
          },
          $setOnInsert: {
            joinedAt: new Date(),
            createdAt: new Date()
          }
        },
        { upsert: true }
      );
      
      if (groupMemberResult.upsertedCount > 0) {
        console.log(`✅ [ValidationPipeline] Relação grupo-membro ${isLID ? 'LID' : 'JID'} criada`);
      } else {
        console.log(`✅ [ValidationPipeline] Relação grupo-membro ${isLID ? 'LID' : 'JID'} atualizada`);
      }

      return { ok: true, recovered: true };

    } catch (error) {
      console.error(`❌ [ValidationPipeline] Erro ao criar membro ${context.senderJid}:`, error);
      return {
        ok: false,
        reason: `Erro ao criar membro: ${error instanceof Error ? error.message : 'Erro desconhecido'}`
      };
    }
  }

  /**
   * 👑 VALIDAR ADMIN (apenas validar, não criar)
   */
  private async validateAdminOnly(context: CommandContextV2): Promise<ValidationResult> {
    if (!context.senderJid || !context.groupId) {
      return {
        ok: false,
        reason: 'Usuário ou grupo não especificado'
      };
    }

    try {
      // Primeiro, verificar no banco de dados
      const validation = await this.validator.validateAdmin(context.senderJid, context.groupId);
      
      if (validation.valid) {
        return { ok: true };
      }

      // Se falhou no banco, verificar metadados do WhatsApp em tempo real
      try {
        const groupMeta = await context.sock.groupMetadata(context.groupId);
        const participant = groupMeta.participants?.find((p: any) => p.id === context.senderJid);
        
        if (participant && (participant.admin === 'admin' || participant.admin === 'superadmin')) {
          // Usuário é admin no WhatsApp, atualizar banco de dados
          await this.updateAdminStatus(context.senderJid, context.groupId, participant.admin === 'superadmin');
          return { ok: true };
        }
      } catch (whatsappError) {
        console.log('⚠️ [ValidationPipeline] Erro ao verificar metadados do WhatsApp:', whatsappError);
      }

      return {
        ok: false,
        reason: validation.reason || 'Usuário não é administrador'
      };

    } catch (error) {
      console.error('❌ [ValidationPipeline] Erro ao validar admin:', error);
      return {
        ok: false,
        reason: 'Erro interno ao validar administrador'
      };
    }
  }

  /**
   * 🔄 Atualizar status de admin no banco de dados
   */
  private async updateAdminStatus(userId: string, groupId: string, isSuperAdmin: boolean): Promise<void> {
    try {
      await this.ensureConnection();
      
      await this.db.collection('groupmembers_v2').updateOne(
        { groupId, userId },
        {
          $set: {
            isAdmin: true,
            isSuperAdmin: isSuperAdmin,
            updatedAt: new Date()
          }
        },
        { upsert: true }
      );
      
      console.log(`✅ [ValidationPipeline] Status de admin atualizado para ${userId} no grupo ${groupId}`);
    } catch (error) {
      console.error('❌ [ValidationPipeline] Erro ao atualizar status de admin:', error);
    }
  }

  /**
   * 🚫 VALIDAR BLACKLIST (apenas validar, não criar)
   */
  private async validateBlacklistOnly(context: CommandContextV2): Promise<ValidationResult> {
    if (!context.senderJid || !context.groupId) {
      return {
        ok: false,
        reason: 'Usuário ou grupo não especificado'
      };
    }

    const validation = await this.validator.validateBlacklist(context.senderJid, context.groupId);
    
    if (validation.valid) {
      return { ok: true };
    }

    return {
      ok: false,
      reason: validation.reason || 'Usuário está na blacklist'
    };
  }

  /**
   * ⚙️ VALIDAR COMANDO (apenas validar, não criar)
   */
  private async validateCommandOnly(context: CommandContextV2, commandName: string): Promise<ValidationResult> {
    if (!context.groupId) {
      return {
        ok: false,
        reason: 'Grupo não especificado'
      };
    }

    const validation = await this.validator.validateCommandEnabled(commandName, context.groupId);
    
    if (validation.valid) {
      return { ok: true };
    }

    return {
      ok: false,
      reason: validation.reason || 'Comando desabilitado'
    };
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
