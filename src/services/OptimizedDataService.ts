/**
 * 🚀 SERVIÇO DE DADOS OTIMIZADO
 * 
 * Este serviço usa a estrutura separada por contexto para máxima performance:
 * - Grupos: dados específicos de grupos
 * - Membros: participantes de grupos  
 * - Privado: conversas privadas
 * - Analytics: dados agregados para consultas rápidas
 */

import { 
  IMessageData, 
  IGroupMemberData, 
  IMessageSaveData, 
  IGroupMemberUpdate,
  IOptimizedDataService,
  IMemberRanking
} from '@/types/complete.types';

// Interfaces para substituir 'any'
interface GroupStats {
  total_messages: number;
  total_commands: number;
  total_participants: number;
  total_admins: number;
  last_activity: Date;
  last_message_at?: Date;
  last_command_at?: Date;
}

interface MemberStats {
  totalMessages: number;
  totalCommands: number;
  totalWarnings: number;
  lastActivity: Date;
}

interface QuickStatsResult {
  group: IGroupV2 | null;
  stats: {
    total_participants: number;
    total_messages: number;
    total_commands: number;
    total_admins: number;
    last_activity: Date;
  };
}

interface MemberRankingResult {
  position: number;
  userJid: string;
  messages: number;
  commands: number;
  activityScore: number;
  isAdmin: boolean;
  joinedAt: Date;
  lastActivity: Date;
}

interface CommandStatsResult {
  commandName: string;
  totalUses: number;
  totalMessages: number;
  successRate: number;
  lastUsed: Date;
}

interface RecentMessage {
  id: string;
  from: string;
  content: string;
  type: string;
  timestamp: Date;
}

import { injectable, inject } from 'inversify';
import { WASocket } from '@whiskeysockets/baileys';
import { TYPES } from '@/config/container-v2';
// import OptimizedDataService from './OptimizedDataService'; // Removido - não usado
import {
  GroupV2,
  MemberV2,
  MessageV2,
  StatsDailyV2,
  IGroupV2,
  IMemberV2,
  IMessageV2,
  IStatsDailyV2
} from '@/database/models';

@injectable()
export class OptimizedDataService implements IOptimizedDataService {
  constructor() {}

  // ============================================================================
  // 🏢 OPERAÇÕES DE GRUPOS
  // ============================================================================

  /**
   * 📊 Salva/atualiza dados do grupo
   */
  async saveGroup(groupData: {
    groupJid: string;
    name: string;
    description?: string;
    owner?: string;
    activePersonality?: string;
    settings?: Record<string, unknown>;
  }): Promise<IGroupV2 | null> {
    try {
      const group = await GroupV2.findOneAndUpdate(
        { groupJid: groupData.groupJid },
        {
          $set: {
            name: groupData.name,
            description: groupData.description,
            owner: groupData.owner,
            activePersonality: groupData.activePersonality || 'padrao',
            ...groupData.settings
          }
        },
        { upsert: true, new: true }
      );

      return group;
    } catch (error) {
      console.error('OptimizedDataService saveGroup error:', error);
      return null;
    }
  }

  /**
   * 📈 Atualiza estatísticas do grupo
   */
  async updateGroupStats(groupJid: string, stats: {
    total_messages?: number;
    total_commands?: number;
    total_participants?: number;
    total_admins?: number;
    last_message_at?: Date;
    last_command_at?: Date;
  }): Promise<void> {
    try {
      // Separar campos de incremento, set e datas
      const incrementFields: Record<string, number> = {};
      const setFields: Record<string, unknown> = {
        'stats.last_activity': new Date()
      };

      // Campos numéricos devem ser incrementados
      if (stats.total_messages !== undefined) {
        incrementFields['stats.total_messages'] = stats.total_messages;
      }
      if (stats.total_commands !== undefined) {
        incrementFields['stats.total_commands'] = stats.total_commands;
      }

      // Campos que devem ser substituídos (contagens totais, não incrementais)
      if (stats.total_participants !== undefined) {
        setFields['stats.total_participants'] = stats.total_participants;
      }
      if (stats.total_admins !== undefined) {
        setFields['stats.total_admins'] = stats.total_admins;
      }

      // Datas devem ser substituídas
      if (stats.last_message_at !== undefined) {
        setFields['stats.last_message_at'] = stats.last_message_at;
      }
      if (stats.last_command_at !== undefined) {
        setFields['stats.last_command_at'] = stats.last_command_at;
      }

      const updateQuery: Record<string, unknown> = {};
      if (Object.keys(setFields).length > 0) {
        updateQuery.$set = setFields;
      }
      if (Object.keys(incrementFields).length > 0) {
        updateQuery.$inc = incrementFields;
      }

      await GroupV2.findOneAndUpdate(
        { groupJid },
        updateQuery,
        { upsert: false, new: true }
      );

      console.log(`✅ [OptimizedDataService] Estatísticas do grupo atualizadas - Mensagens: +${stats.total_messages || 0}, Comandos: +${stats.total_commands || 0}`);
    } catch (error) {
      console.error('OptimizedDataService updateGroupStats error:', error);
    }
  }

  /**
   * 🔍 Obtém dados do grupo
   */
  async getGroup(groupJid: string): Promise<IGroupV2 | null> {
    try {
      return await GroupV2.findOne({ groupJid });
    } catch (error) {
      console.error('OptimizedDataService getGroup error:', error);
      return null;
    }
  }

  // ============================================================================
  // 👥 OPERAÇÕES DE MEMBROS
  // ============================================================================

  /**
   * 👤 Salva/atualiza membro do grupo
   */
  async saveGroupMember(memberData: IGroupMemberData): Promise<IMemberV2 | null> {
    try {
      // Primeiro, garantir que o membro global existe
      const member = await MemberV2.findOneAndUpdate(
        { id: memberData.userJid },
        {
          $set: {
            id: memberData.userJid,
            number: memberData.userJid.replace('@s.whatsapp.net', '').replace('@lid', ''),
            pushName: 'Usuário',
            lastSeen: new Date(),
            isActive: true
          },
          $setOnInsert: {
            createdAt: new Date(),
            joinedAt: new Date(),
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
        { upsert: true, new: true }
      );

      // Agora salvar/atualizar no GroupMemberV2
      const { GroupMemberV2 } = await import('@/database/models/v2/GroupMemberV2Schema');
      await GroupMemberV2.findOneAndUpdate(
        { groupJid: memberData.groupJid, userJid: memberData.userJid },
        {
          $set: {
            groupJid: memberData.groupJid,
            userJid: memberData.userJid,
            pushName: 'Usuário',
            isAdmin: memberData.is_admin || false,
            isSuperAdmin: false,
            isActive: true,
            stats: {
              totalMessages: 0,
              totalCommands: 0,
              totalWarnings: 0,
              lastActivity: new Date(),
              firstMessageAt: new Date(),
              lastMessageAt: new Date()
            },
            permissions: {
              canSendMessages: true,
              canChangeInfo: false,
              canAddMembers: false,
              canRemoveMembers: false,
              canPromote: false,
              canDemote: false
            },
            moderation: {
              isMuted: false,
              isBlacklisted: false,
              blacklistReason: ''
            }
          },
          $setOnInsert: {
            joinedAt: new Date(),
            createdAt: new Date(),
            actionType: 'self',
            totalEntries: 1,
            wasRemoved: false
          }
        },
        { upsert: true, new: true }
      );

      return member;
    } catch (error) {
      console.error('OptimizedDataService saveGroupMember error:', error);
      return null;
    }
  }

  /**
   * 📈 Atualiza estatísticas do membro
   */
  async updateMemberStats(groupJid: string, userJid: string, stats: {
    total_commands?: number;
    total_messages?: number;
    total_warnings?: number;
  }): Promise<void> {
    try {
      // Separar campos de incremento e de set
      const incrementFields: Record<string, number> = {};
      const setFields: Record<string, unknown> = {
        'stats.last_activity': new Date()
      };

      // Campos de estatísticas devem ser incrementados, não substituídos
      if (stats.total_messages !== undefined) {
        incrementFields['stats.total_messages'] = stats.total_messages;
      }
      if (stats.total_commands !== undefined) {
        incrementFields['stats.total_commands'] = stats.total_commands;
      }
      if (stats.total_warnings !== undefined) {
        incrementFields['stats.total_warnings'] = stats.total_warnings;
      }

      const updateQuery: any = {};
      if (Object.keys(setFields).length > 0) {
        updateQuery.$set = setFields;
      }
      if (Object.keys(incrementFields).length > 0) {
        updateQuery.$inc = incrementFields;
      }

      await MemberV2.findOneAndUpdate(
        { id: userJid },
        updateQuery,
        { upsert: true, new: true }
      );

      console.log(`✅ [OptimizedDataService] Estatísticas atualizadas para ${userJid.substring(0, 15)}... - Mensagens: +${stats.total_messages || 0}`);
    } catch (error) {
      console.error('OptimizedDataService updateMemberStats error:', error);
    }
  }

  /**
   * 🔍 Obtém membros do grupo
   */
  async getGroupMembers(groupJid: string, activeOnly: boolean = true): Promise<IMemberV2[]> {
    try {
      const { GroupMemberV2 } = await import('@/database/models/v2/GroupMemberV2Schema');
      
      const filter: Record<string, unknown> = { groupJid };
      if (activeOnly) filter.isActive = true;

      const groupMembers = await GroupMemberV2.find(filter).sort({ 'stats.lastActivity': -1 });
      
      // Buscar dados dos membros globais
      const userIds = groupMembers.map(member => member.userJid);
      const members = await MemberV2.find({ id: { $in: userIds } });
      
      return members;
    } catch (error) {
      console.error('OptimizedDataService getGroupMembers error:', error);
      return [];
    }
  }

  /**
   * 🔍 Obtém membros mais ativos
   */
  async getMostActiveMembers(groupJid: string, limit: number = 10): Promise<IMemberV2[]> {
    try {
      return await MemberV2.find({ groupJid, is_active: true })
        .sort({ 'stats.total_messages': -1, 'stats.total_commands': -1 })
        .limit(limit);
    } catch (error) {
      console.error('OptimizedDataService getMostActiveMembers error:', error);
      return [];
    }
  }

  // ============================================================================
  // 💬 OPERAÇÕES DE CONVERSAS PRIVADAS
  // ============================================================================

  /**
   * 💬 Salva/atualiza conversa privada
   */
  async savePrivateChat(chatData: {
    userJid: string;
    botJid: string;
    personality?: string;
    ai_enabled?: boolean;
  }): Promise<IMemberV2 | null> {
    try {
      const chat = await MemberV2.findOneAndUpdate(
        { id: chatData.userJid },
        {
          $set: {
            id: chatData.userJid,
            number: chatData.userJid.replace('@s.whatsapp.net', '').replace('@lid', ''),
            pushName: 'Usuário',
            lastSeen: new Date(),
            isActive: true
          },
          $setOnInsert: {
            createdAt: new Date(),
            joinedAt: new Date(),
            stats: {
              totalMessages: 0,
              totalCommands: 0,
              totalGroups: 0,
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
        { upsert: true, new: true }
      );

      return chat;
    } catch (error) {
      console.error('OptimizedDataService savePrivateChat error:', error);
      return null;
    }
  }

  /**
   * 📈 Atualiza estatísticas da conversa privada
   */
  async updatePrivateChatStats(userJid: string, botJid: string, stats: {
    total_messages?: number;
    total_commands?: number;
    last_message_at?: Date;
    last_command_at?: Date;
  }): Promise<void> {
    try {
      // Separar campos de incremento e set
      const incrementFields: any = {};
      const setFields: any = {
        'stats.lastActivity': new Date()
      };

      // Campos numéricos devem ser incrementados
      if (stats.total_messages !== undefined) {
        incrementFields['stats.totalMessages'] = stats.total_messages;
      }
      if (stats.total_commands !== undefined) {
        incrementFields['stats.totalCommands'] = stats.total_commands;
      }

      // Datas devem ser substituídas
      if (stats.last_message_at !== undefined) {
        setFields['stats.lastActivity'] = stats.last_message_at;
      }
      if (stats.last_command_at !== undefined) {
        setFields['stats.lastActivity'] = stats.last_command_at;
      }

      const updateQuery: any = {};
      if (Object.keys(setFields).length > 0) {
        updateQuery.$set = setFields;
      }
      if (Object.keys(incrementFields).length > 0) {
        updateQuery.$inc = incrementFields;
      }

      await MemberV2.findOneAndUpdate(
        { id: userJid },
        updateQuery,
        { upsert: false, new: true }
      );

      console.log(`✅ [OptimizedDataService] Estatísticas de chat privado atualizadas para ${userJid.substring(0, 15)}...`);
    } catch (error) {
      console.error('OptimizedDataService updatePrivateChatStats error:', error);
    }
  }

  // ============================================================================
  // 📨 OPERAÇÕES DE MENSAGENS
  // ============================================================================

  /**
   * 📨 Salva mensagem
   */
  async saveMessage(messageData: IMessageSaveData): Promise<IMessageV2 | null> {
    try {
      // Mapear dados para o schema correto do MessageV2
      const message = new MessageV2({
        msgId: messageData.messageId,
        from: messageData.senderJid,
        to: messageData.context.jid,
        type: messageData.type as any,
        text: messageData.content,
        timestamp: new Date(),
        isFromMe: messageData.isFromMe,
        isCommand: messageData.commandUsed ? true : false,
        commandName: messageData.commandUsed?.name,
        personality: 'default',
        processingTime: 0,
        context: {
          isReply: messageData.quotedMessage ? true : false,
          replyToMsgId: messageData.quotedMessage?.messageId,
          isForwarded: false,
          forwardedFrom: '',
          isBroadcast: false,
          broadcastId: '',
          isPrivateMessage: messageData.context.type === 'private',
          hasMedia: messageData.media ? true : false,
          mediaType: messageData.media?.type,
          isLocation: false,
          isContact: false,
          isSystemMessage: false
        },
        migratedAt: new Date(),
        migrationSource: 'v2',
        isMigrated: false,
        retentionPolicy: 'medium',
        raw: messageData.media || {}
      });

      const savedMessage = await message.save();

      // Atualizar estatísticas baseadas no contexto
      if (messageData.context.type === 'group') {
        await this.updateGroupStats(messageData.context.jid, {
          last_message_at: new Date()
        });
        
        if (!messageData.isFromMe) {
          await this.updateMemberStats(messageData.context.jid, messageData.senderJid, {
            total_messages: 1 // Será incrementado pelo método específico
          });
        }
      } else {
        await this.updatePrivateChatStats(messageData.senderJid, 'bot', {
          last_message_at: new Date()
        });
      }

      return savedMessage;
    } catch (error) {
      console.error('OptimizedDataService saveMessage error:', error);
      return null;
    }
  }

  /**
   * 🔍 Obtém mensagens por contexto
   */
  async getMessages(context: { type: 'group' | 'private'; jid: string }, limit: number = 50): Promise<IMessageV2[]> {
    try {
      return await MessageV2.find({ context })
        .sort({ timestamp: -1 })
        .limit(limit);
    } catch (error) {
      console.error('OptimizedDataService getMessages error:', error);
      return [];
    }
  }

  // ============================================================================
  // 📊 OPERAÇÕES DE ANALYTICS
  // ============================================================================

  /**
   * 📊 Salva analytics
   */
  async saveAnalytics(analyticsData: {
    entityType: 'group' | 'user' | 'command';
    entityId: string;
    period: { type: 'daily' | 'weekly' | 'monthly' | 'yearly'; date: Date };
    metrics: Record<string, unknown>;
    aggregated: Record<string, unknown>;
  }): Promise<unknown | null> {
    try {
      const analytics = await (StatsDailyV2 as any).findOneAndUpdate(
        {
          date: analyticsData.period.date.toISOString().split('T')[0],
          groupId: analyticsData.entityType === 'group' ? analyticsData.entityId : undefined,
          userId: analyticsData.entityType === 'user' ? analyticsData.entityId : undefined
        },
        {
          $set: {
            messagesSent: (analyticsData.metrics.messagesSent as number) || 0,
            commandsExecuted: (analyticsData.metrics.commandsExecuted as number) || 0,
            aiResponses: (analyticsData.metrics.aiResponses as number) || 0
          }
        },
        { upsert: true, new: true }
      );

      return analytics;
    } catch (error) {
      console.error('OptimizedDataService saveAnalytics error:', error);
      return null;
    }
  }

  /**
   * 📈 Obtém analytics por período
   */
  async getAnalytics(
    entityType: 'group' | 'user' | 'command',
    entityId: string,
    periodType: 'daily' | 'weekly' | 'monthly' | 'yearly',
    startDate: Date,
    endDate: Date
  ): Promise<unknown[]> {
    try {
      return await (StatsDailyV2 as any).find({
        date: { $gte: startDate.toISOString().split('T')[0], $lte: endDate.toISOString().split('T')[0] },
        ...(entityType === 'group' ? { groupId: entityId } : {}),
        ...(entityType === 'user' ? { userId: entityId } : {})
      }).sort({ date: -1 });
    } catch (error) {
      console.error('OptimizedDataService getAnalytics error:', error);
      return [];
    }
  }

  // ============================================================================
  // 🚀 MÉTODOS DE PERFORMANCE
  // ============================================================================

  /**
   * ⚡ Obtém estatísticas rápidas do grupo
   */
  async getGroupQuickStats(groupJid: string): Promise<QuickStatsResult | null> {
    try {
      const [group, memberCount, messageCount] = await Promise.all([
        GroupV2.findOne({ groupJid }),
        MemberV2.countDocuments({ groupJid, is_active: true }),
        MessageV2.countDocuments({ 'context.type': 'group', 'context.jid': groupJid })
      ]);

      return {
        group,
        stats: {
          total_participants: memberCount,
          total_messages: messageCount,
          total_commands: group?.stats.totalCommands || 0,
          total_admins: group?.stats.totalAdmins || 0,
          last_activity: group?.stats.lastActivity || new Date()
        }
      };
    } catch (error) {
      console.error('OptimizedDataService getGroupQuickStats error:', error);
      return null;
    }
  }

  /**
   * ⚡ Obtém ranking rápido de membros
   */
  async getQuickMemberRanking(groupJid: string, limit: number = 10): Promise<MemberRankingResult[]> {
    try {
      const members = await MemberV2.find({ groupJid, isActive: true })
        .sort({ 'stats.totalMessages': -1, 'stats.totalCommands': -1 })
        .limit(limit)
        .select('id stats joinedAt isAdmin');

      return members.map((member, index) => ({
        position: index + 1,
        userJid: member.id,
        messages: member.stats.totalMessages,
        commands: member.stats.totalCommands,
        activityScore: member.stats.totalMessages + (member.stats.totalCommands * 2),
        isAdmin: (member as IMemberV2).isGlobalAdmin || false,
        joinedAt: member.joinedAt,
        lastActivity: member.stats.lastActivity
      }));
    } catch (error) {
      console.error('OptimizedDataService getQuickMemberRanking error:', error);
      return [];
    }
  }

  /**
   * ⚡ Obtém estatísticas rápidas de comandos
   */
  async getQuickCommandStats(groupJid?: string): Promise<CommandStatsResult[]> {
    try {
      const filter: Record<string, unknown> = {};
      if (groupJid) {
        filter.groupId = groupJid;
      }

      const analytics = await (StatsDailyV2 as any).find(filter)
        .sort({ commandsExecuted: -1 })
        .limit(10);

      return analytics.map(analytic => ({
        commandName: analytic.groupId || analytic.userId || 'unknown',
        totalUses: analytic.commandsExecuted,
        totalMessages: analytic.messagesSent,
        successRate: 100, // Placeholder - não temos este campo no schema
        lastUsed: analytic.updatedAt
      }));
    } catch (error) {
      console.error('OptimizedDataService getQuickCommandStats error:', error);
      return [];
    }
  }

  /**
   * 🗑️ Remove membro do grupo
   */
  async removeGroupMember(groupJid: string, userJid: string): Promise<void> {
    try {
      const { GroupMemberV2 } = await import('@/database/models/v2/GroupMemberV2Schema');
      await GroupMemberV2.findOneAndUpdate(
        { groupJid, userJid },
        { 
          $set: { 
            isActive: false,
            leftAt: new Date(),
            wasRemoved: true
          }
        }
      );
      console.log(`✅ [OptimizedDataService] Membro ${userJid} removido de ${groupJid}`);
    } catch (error) {
      console.error('❌ [OptimizedDataService] Erro ao remover membro:', error);
      throw error;
    }
  }

  /**
   * 🔄 Atualiza membro do grupo
   */
  async updateGroupMember(groupJid: string, userJid: string, updateData: IGroupMemberUpdate): Promise<void> {
    try {
      const { GroupMemberV2 } = await import('@/database/models/v2/GroupMemberV2Schema');
      await GroupMemberV2.findOneAndUpdate(
        { groupJid, userJid },
        { $set: updateData }
      );
      console.log(`✅ [OptimizedDataService] Membro ${userJid} atualizado em ${groupJid}`);
    } catch (error) {
      console.error('❌ [OptimizedDataService] Erro ao atualizar membro:', error);
      throw error;
    }
  }

  /**
   * 📜 Obtém mensagens recentes
   */
  async getRecentMessages(chatId: string, limit: number = 10): Promise<IMessageData[]> {
    try {
      const messages = await MessageV2.find({ to: chatId })
        .sort({ timestamp: -1 })
        .limit(limit)
        .select('msgId from content type timestamp');
      
      return messages.map((msg: IMessageData) => ({
        msgId: msg.msgId,
        from: msg.from,
        content: msg.content || msg.text || '',
        text: msg.text || '',
        type: msg.type,
        timestamp: msg.timestamp
      }));
    } catch (error) {
      console.error('❌ [OptimizedDataService] Erro ao buscar mensagens recentes:', error);
      return [];
    }
  }

  /**
   * 📝 Salvar log de comando
   */
  async saveCommandLog(logData: any): Promise<void> {
    try {
      const { MongoClient } = require('mongodb');
      const client = new MongoClient(process.env.MONGODB_URI);
      await client.connect();
      
      const db = client.db(process.env.MONGODB_DB_NAME || 'amandav2');
      const collection = db.collection('commandlogs_v2');
      
      await collection.insertOne({
        ...logData,
        createdAt: new Date()
      });
      
      await client.close();
      console.log(`✅ [OptimizedDataService] Log de comando salvo: ${logData.commandName}`);
    } catch (error) {
      console.error('❌ [OptimizedDataService] Erro ao salvar log de comando:', error);
      throw error;
    }
  }

  /**
   * 🔍 Buscar logs de comandos
   */
  async getCommandLogs(filters: any = {}): Promise<any[]> {
    try {
      const { MongoClient } = require('mongodb');
      const client = new MongoClient(process.env.MONGODB_URI);
      await client.connect();
      
      const db = client.db(process.env.MONGODB_DB_NAME || 'amandav2');
      const collection = db.collection('commandlogs_v2');
      
      const logs = await collection.find(filters).sort({ timestamp: -1 }).toArray();
      
      await client.close();
      return logs;
    } catch (error) {
      console.error('❌ [OptimizedDataService] Erro ao buscar logs de comandos:', error);
      return [];
    }
  }
}
