/**
 * 🔄 DATA RECOVERY SERVICE V2
 * 
 * Serviço para recuperação automática de dados do WhatsApp quando faltam no banco.
 * Sincroniza dados em tempo real com o WhatsApp.
 */

import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupV2, GroupUnified } from '@/database/models/v2';
// import { GroupMemberV2 } from '@/database/models/v2'; // TODO: Implementar modelo

export interface RecoveryResult {
  success: boolean;
  recovered: boolean;
  message: string;
  data?: any;
}

@injectable()
export class DataRecoveryService {
  constructor(
    @inject(TYPES.DatabaseService) private databaseService: any
  ) {}

  /**
   * 🔄 RECUPERA DADOS DE UM GRUPO DO WHATSAPP
   * @param groupJid JID do grupo
   * @param sock Socket do Baileys
   * @returns Resultado da recuperação
   */
  public async recoverGroupData(groupJid: string, sock?: any): Promise<RecoveryResult> {
    try {
      console.log(`🔄 [DataRecoveryService] Iniciando recuperação do grupo ${groupJid}...`);
      
      if (!sock) {
        return {
          success: false,
          recovered: false,
          message: 'Socket do WhatsApp não disponível para recuperação'
        };
      }

      // Buscar metadados do grupo no WhatsApp
      const groupMeta = await sock.groupMetadata(groupJid);
      const participants = groupMeta.participants || [];
      
      console.log(`📊 [DataRecoveryService] Grupo encontrado no WhatsApp: ${groupMeta.subject}`);
      console.log(`👥 [DataRecoveryService] Participantes: ${participants.length}`);

      // Preparar dados para salvar
      const groupData = {
        groupId: groupJid,
        name: groupMeta.subject || 'Grupo sem nome',
        subject: groupMeta.subject || 'Grupo sem nome',
        owner: groupMeta.owner || 'unknown@s.whatsapp.net',
        description: groupMeta.desc || '',
        inviteCode: groupMeta.inviteCode || '',
        participantCount: participants.length,
        participants: {
          total: participants.length,
          admins: participants.filter((p: any) => p.admin).length,
          members: participants.filter((p: any) => !p.admin).length,
          adminsList: participants.filter((p: any) => p.admin).map((p: any) => p.id),
          membersList: participants.map((p: any) => p.id)
        },
        settings: {
          prefix: '!',
          aiEnabled: true,
          welcomeEnabled: true,
          goodbyeEnabled: true,
          autostickerEnabled: false,
          stickerEnabled: true,
          musicEnabled: true,
          disabledCommands: [],
          blacklist: [],
          wordFilter: []
        },
        isActive: true,
        lastSync: new Date(),
        createdAt: new Date(),
        updatedAt: new Date()
      };

      // ✅ NOVO: Salvar ou atualizar em groups_unified (sistema principal)
      let result = await GroupUnified.findOneAndUpdate(
        { groupId: groupJid },
        { $set: groupData },
        { upsert: true, new: true }
      );
      
      if (!result) {
        // Fallback: tentar em groups_v2
        result = await GroupV2.findOneAndUpdate(
          { groupId: groupJid },
          { $set: groupData },
          { upsert: true, new: true }
        );
      }

      // Sincronizar membros do grupo
      await this.syncGroupMembers(groupJid, participants);

      console.log(`✅ [DataRecoveryService] Grupo ${groupJid} recuperado com sucesso`);
      
      return {
        success: true,
        recovered: true,
        message: `Grupo ${groupMeta.subject} recuperado com ${participants.length} participantes`,
        data: result
      };

    } catch (error) {
      console.error(`❌ [DataRecoveryService] Erro ao recuperar grupo ${groupJid}:`, error);
      return {
        success: false,
        recovered: false,
        message: `Erro ao recuperar grupo: ${(error as Error).message}`
      };
    }
  }

  /**
   * 👥 SINCRONIZA MEMBROS DO GRUPO
   * @param groupJid JID do grupo
   * @param participants Lista de participantes
   */
  private async syncGroupMembers(groupJid: string, participants: any[]): Promise<void> {
    try {
      console.log(`👥 [DataRecoveryService] Sincronizando ${participants.length} membros...`);

      // ✅ IMPLEMENTAÇÃO REAL - Sincronização de membros com dados reais do banco
      const { GroupMemberV2 } = await import('@/database/models/v2/GroupMemberV2Schema');
      
      let syncedCount = 0;
      let updatedCount = 0;
      let createdCount = 0;

      for (const participant of participants) {
        try {
          const userJid = participant.id || participant.userJid;
          const pushName = participant.pushName || participant.name || 'Usuário';
          const isAdmin = participant.isAdmin || participant.admin === 'admin' || participant.admin === 'superadmin';
          const isSuperAdmin = participant.admin === 'superadmin';

          // Verificar se membro já existe
          const existingMember = await GroupMemberV2.findOne({
            groupJid: groupJid,
            userJid: userJid
          });

          if (existingMember) {
            // Atualizar membro existente
            await GroupMemberV2.updateOne(
              { groupJid: groupJid, userJid: userJid },
              {
                $set: {
                  pushName: pushName,
                  isAdmin: isAdmin,
                  isSuperAdmin: isSuperAdmin,
                  isActive: true,
                  'stats.lastActivity': new Date(),
                  updatedAt: new Date()
                },
                $unset: {
                  leftAt: 1,
                  removedAt: 1,
                  removedBy: 1,
                  wasRemoved: 1
                }
              }
            );
            updatedCount++;
            console.log(`🔄 [DataRecoveryService] Membro atualizado: ${pushName}`);
          } else {
            // Criar novo membro
            const newMember = new GroupMemberV2({
              groupJid: groupJid,
              userJid: userJid,
              pushName: pushName,
              isAdmin: isAdmin,
              isSuperAdmin: isSuperAdmin,
              isActive: true,
              joinedAt: new Date(),
              actionType: 'admin',
              stats: {
                totalMessages: 0,
                totalCommands: 0,
                totalWarnings: 0,
                lastActivity: new Date(),
                firstMessageAt: null,
                lastMessageAt: null
              },
              permissions: {
                canSendMessages: true,
                canChangeInfo: isAdmin,
                canAddMembers: isAdmin,
                canRemoveMembers: isAdmin,
                canPromote: isSuperAdmin,
                canDemote: isSuperAdmin
              },
              moderation: {
                isMuted: false,
                muteExpires: null,
                isBlacklisted: false,
                blacklistReason: null
              },
              migrationSource: 'v2',
              isMigrated: true,
              totalEntries: 1
            });

            await newMember.save();
            createdCount++;
            console.log(`➕ [DataRecoveryService] Novo membro criado: ${pushName}`);
          }

          syncedCount++;
        } catch (memberError) {
          console.error(`❌ [DataRecoveryService] Erro ao sincronizar membro ${participant.id}:`, memberError);
        }
      }

      console.log(`✅ [DataRecoveryService] Sincronização concluída:`);
      console.log(`   📊 Total processados: ${syncedCount}/${participants.length}`);
      console.log(`   ➕ Novos membros: ${createdCount}`);
      console.log(`   🔄 Membros atualizados: ${updatedCount}`);
      
    } catch (error) {
      console.error(`❌ [DataRecoveryService] Erro ao sincronizar membros:`, error);
    }
  }

  /**
   * 🔄 RECUPERA DADOS DE MÚLTIPLOS GRUPOS
   * @param groupJids Lista de JIDs dos grupos
   * @param sock Socket do Baileys
   * @returns Resultado da recuperação em lote
   */
  public async recoverMultipleGroups(groupJids: string[], sock?: any): Promise<{
    success: boolean;
    total: number;
    recovered: number;
    failed: number;
    results: RecoveryResult[];
  }> {
    try {
      console.log(`🔄 [DataRecoveryService] Iniciando recuperação em lote de ${groupJids.length} grupos...`);
      
      const results: RecoveryResult[] = [];
      let recovered = 0;
      let failed = 0;

      for (const groupJid of groupJids) {
        try {
          const result = await this.recoverGroupData(groupJid, sock);
          results.push(result);
          
          if (result.success && result.recovered) {
            recovered++;
          } else {
            failed++;
          }
        } catch (error) {
          console.error(`❌ [DataRecoveryService] Erro ao recuperar grupo ${groupJid}:`, error);
          results.push({
            success: false,
            recovered: false,
            message: `Erro: ${(error as Error).message}`
          });
          failed++;
        }
      }

      console.log(`✅ [DataRecoveryService] Recuperação em lote concluída: ${recovered}/${groupJids.length} grupos`);
      
      return {
        success: true,
        total: groupJids.length,
        recovered,
        failed,
        results
      };

    } catch (error) {
      console.error(`❌ [DataRecoveryService] Erro na recuperação em lote:`, error);
      return {
        success: false,
        total: groupJids.length,
        recovered: 0,
        failed: groupJids.length,
        results: []
      };
    }
  }

  /**
   * 🔍 VERIFICA INTEGRIDADE DOS DADOS
   * @param groupJid JID do grupo
   * @param sock Socket do Baileys
   * @returns Status da integridade
   */
  public async checkDataIntegrity(groupJid: string, sock?: any): Promise<{
    isHealthy: boolean;
    issues: string[];
    recommendations: string[];
  }> {
    try {
      console.log(`🔍 [DataRecoveryService] Verificando integridade do grupo ${groupJid}...`);
      
      const issues: string[] = [];
      const recommendations: string[] = [];

      // ✅ NOVO: Verificar se grupo existe em groups_unified (sistema principal)
      let group = await GroupUnified.findOne({ groupId: groupJid });
      
      if (!group) {
        // Fallback: verificar em groups_v2
        group = await GroupV2.findOne({ groupId: groupJid });
      }
      
      if (!group) {
        issues.push('Grupo não encontrado no banco de dados');
        recommendations.push('Execute recuperação de dados do grupo');
      }

      // Verificar se tem dados de participantes
      if (group && (!group.participants || group.participants.length === 0)) {
        issues.push('Dados de participantes ausentes ou vazios');
        recommendations.push('Sincronize dados de participantes');
      }

      // Verificar se tem configurações
      if (group && !group.settings) {
        issues.push('Configurações do grupo ausentes');
        recommendations.push('Aplique configurações padrão');
      }

      // Verificar consistência com WhatsApp (se sock disponível)
      if (sock) {
        try {
          const whatsappMeta = await sock.groupMetadata(groupJid);
          const whatsappParticipants = whatsappMeta.participants || [];
          
          if (group && group.participantCount !== whatsappParticipants.length) {
            issues.push(`Contagem de participantes inconsistente: DB=${group.participantCount}, WhatsApp=${whatsappParticipants.length}`);
            recommendations.push('Sincronize dados de participantes');
          }
        } catch (error) {
          issues.push('Não foi possível verificar dados do WhatsApp');
          recommendations.push('Verifique conexão com WhatsApp');
        }
      }

      const isHealthy = issues.length === 0;
      
      console.log(`🔍 [DataRecoveryService] Integridade verificada: ${isHealthy ? 'SAUDÁVEL' : 'PROBLEMAS ENCONTRADOS'}`);
      
      return {
        isHealthy,
        issues,
        recommendations
      };

    } catch (error) {
      console.error(`❌ [DataRecoveryService] Erro ao verificar integridade:`, error);
      return {
        isHealthy: false,
        issues: [`Erro na verificação: ${(error as Error).message}`],
        recommendations: ['Execute verificação manual']
      };
    }
  }
}
