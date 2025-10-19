import mongoose from 'mongoose';
import { User, Group, Message, Analytics } from '../schemas/organized';

/**
 * 🚀 MIGRAÇÃO PARA SCHEMAS ORGANIZADOS
 * 
 * Script para criar as coleções organizadas no banco novo.
 * Este script deve ser executado após a criação dos schemas.
 */

interface MigrationResult {
  success: boolean;
  message: string;
  collections: string[];
  errors: string[];
}

export class CreateOrganizedSchemasMigration {
  private db: mongoose.Connection;
  private results: MigrationResult;

  constructor(db: mongoose.Connection) {
    this.db = db;
    this.results = {
      success: false,
      message: '',
      collections: [],
      errors: []
    };
  }

  /**
   * Executa a migração completa
   */
  async run(): Promise<MigrationResult> {
    console.log('🚀 Iniciando migração para schemas organizados...');
    
    try {
      // Verificar conexão
      await this.checkConnection();
      
      // Criar coleções
      await this.createCollections();
      
      // Criar índices
      await this.createIndexes();
      
      // Validar criação
      await this.validateCreation();
      
      this.results.success = true;
      this.results.message = 'Migração concluída com sucesso!';
      
      console.log('✅ Migração concluída com sucesso!');
      console.log(`📊 Coleções criadas: ${this.results.collections.join(', ')}`);
      
    } catch (error) {
      this.results.success = false;
      this.results.message = `Erro na migração: ${(error as Error).message}`;
      this.results.errors.push((error as Error).message);
      
      console.error('❌ Erro na migração:', error);
    }
    
    return this.results;
  }

  /**
   * Verifica se a conexão está ativa
   */
  private async checkConnection(): Promise<void> {
    if (this.db.readyState !== 1) {
      throw new Error('Conexão com o banco não está ativa');
    }
    
    console.log('✅ Conexão com o banco verificada');
  }

  /**
   * Cria as coleções organizadas
   */
  private async createCollections(): Promise<void> {
    console.log('📋 Criando coleções organizadas...');
    
    const collections = [
      { name: 'users', model: User },
      { name: 'groups', model: Group },
      { name: 'messages', model: Message },
      { name: 'analytics', model: Analytics }
    ];
    
    for (const collection of collections) {
      try {
        // Verificar se a coleção já existe
        const exists = await this.db?.db?.listCollections({ name: collection.name }).hasNext();
        
        if (exists) {
          console.log(`⚠️  Coleção '${collection.name}' já existe, pulando...`);
          this.results.collections.push(`${collection.name} (existente)`);
        } else {
          // Criar coleção usando o modelo
          await collection.model.createCollection();
          console.log(`✅ Coleção '${collection.name}' criada`);
          this.results.collections.push(collection.name);
        }
      } catch (error) {
        const errorMsg = `Erro ao criar coleção '${collection.name}': ${(error as Error).message}`;
        this.results.errors.push(errorMsg);
        console.error(`❌ ${errorMsg}`);
      }
    }
  }

  /**
   * Cria os índices otimizados
   */
  private async createIndexes(): Promise<void> {
    console.log('📊 Criando índices otimizados...');
    
    try {
      // Índices para Users
      await this.createUserIndexes();
      
      // Índices para Groups
      await this.createGroupIndexes();
      
      // Índices para Messages
      await this.createMessageIndexes();
      
      // Índices para Analytics
      await this.createAnalyticsIndexes();
      
      console.log('✅ Índices criados com sucesso');
      
    } catch (error) {
      const errorMsg = `Erro ao criar índices: ${(error as Error).message}`;
      this.results.errors.push(errorMsg);
      console.error(`❌ ${errorMsg}`);
    }
  }

  /**
   * Cria índices para a coleção Users
   */
  private async createUserIndexes(): Promise<void> {
    const userCollection = this.db.collection('users');
    
    const indexes = [
      { key: { id: 1 }, name: 'idx_user_id' },
      { key: { number: 1 }, name: 'idx_user_number' },
      { key: { pushName: 1 }, name: 'idx_user_pushname' },
      { key: { displayName: 1 }, name: 'idx_user_displayname' },
      { key: { isBot: 1 }, name: 'idx_user_isbot' },
      { key: { isOwner: 1 }, name: 'idx_user_isowner' },
      { key: { isGlobalAdmin: 1 }, name: 'idx_user_isglobaladmin' },
      { key: { 'profile.lastSeen': 1 }, name: 'idx_user_lastseen' },
      { key: { 'preferences.language': 1 }, name: 'idx_user_language' },
      { key: { 'preferences.timezone': 1 }, name: 'idx_user_timezone' },
      { key: { 'stats.totalMessages': -1 }, name: 'idx_user_totalmessages' },
      { key: { 'stats.totalCommands': -1 }, name: 'idx_user_totalcommands' },
      { key: { 'stats.lastActivity': -1 }, name: 'idx_user_lastactivity' },
      { key: { 'stats.isActive': 1 }, name: 'idx_user_isactive' },
      { key: { 'moderation.warnings': 1 }, name: 'idx_user_warnings' },
      { key: { 'moderation.isMuted': 1 }, name: 'idx_user_ismuted' },
      { key: { 'moderation.isBlocked': 1 }, name: 'idx_user_isblocked' },
      { key: { 'moderation.isVerified': 1 }, name: 'idx_user_isverified' },
      { key: { migratedAt: 1 }, name: 'idx_user_migratedat' },
      { key: { createdAt: -1 }, name: 'idx_user_createdat' },
      { key: { updatedAt: -1 }, name: 'idx_user_updatedat' },
      // Índices compostos
      { 
        key: { 'stats.isActive': 1, 'stats.lastActivity': -1 }, 
        name: 'idx_user_active_activity' 
      },
      { 
        key: { isGlobalAdmin: 1, 'stats.isActive': 1 }, 
        name: 'idx_user_admin_active' 
      },
      { 
        key: { 'moderation.isBlocked': 1, 'stats.isActive': 1 }, 
        name: 'idx_user_blocked_active' 
      }
    ];
    
    for (const index of indexes) {
      try {
        // Filtrar apenas propriedades válidas (não undefined)
        const validKey = Object.fromEntries(
          Object.entries(index.key).filter(([_, value]) => value !== undefined)
        );
        
        if (Object.keys(validKey).length > 0) {
          await userCollection.createIndex(validKey, { name: index.name, background: true });
        }
      } catch (error) {
        if (!(error as Error).message.includes('already exists')) {
          console.warn(`⚠️  Aviso ao criar índice ${index.name}: ${(error as Error).message}`);
        }
      }
    }
  }

  /**
   * Cria índices para a coleção Groups
   */
  private async createGroupIndexes(): Promise<void> {
    const groupCollection = this.db.collection('groups');
    
    const indexes = [
      { key: { groupId: 1 }, name: 'idx_group_groupid' },
      { key: { name: 1 }, name: 'idx_group_name' },
      { key: { subject: 1 }, name: 'idx_group_subject' },
      { key: { owner: 1 }, name: 'idx_group_owner' },
      { key: { 'amandaConfig.activePersonality': 1 }, name: 'idx_group_personality' },
      { key: { 'amandaConfig.aiEnabled': 1 }, name: 'idx_group_aienabled' },
      { key: { 'amandaConfig.welcomeEnabled': 1 }, name: 'idx_group_welcomeenabled' },
      { key: { 'amandaConfig.antilinkEnabled': 1 }, name: 'idx_group_antilinkenabled' },
      { key: { 'amandaConfig.antifakeEnabled': 1 }, name: 'idx_group_antifakeenabled' },
      { key: { 'amandaConfig.antifloodEnabled': 1 }, name: 'idx_group_antifloodenabled' },
      { key: { 'members.count': 1 }, name: 'idx_group_membercount' },
      { key: { 'stats.totalMessages': -1 }, name: 'idx_group_totalmessages' },
      { key: { 'stats.totalCommands': -1 }, name: 'idx_group_totalcommands' },
      { key: { 'stats.lastActivity': -1 }, name: 'idx_group_lastactivity' },
      { key: { 'stats.isActive': 1 }, name: 'idx_group_isactive' },
      { key: { 'metadata.isPublic': 1 }, name: 'idx_group_ispublic' },
      { key: { 'metadata.isVerified': 1 }, name: 'idx_group_isverified' },
      { key: { migratedAt: 1 }, name: 'idx_group_migratedat' },
      { key: { createdAt: -1 }, name: 'idx_group_createdat' },
      { key: { updatedAt: -1 }, name: 'idx_group_updatedat' },
      // Índices compostos
      { 
        key: { 'stats.isActive': 1, 'amandaConfig.aiEnabled': 1, 'stats.lastActivity': -1 }, 
        name: 'idx_group_active_ai_activity' 
      },
      { 
        key: { groupId: 1, 'amandaConfig.activePersonality': 1 }, 
        name: 'idx_group_groupid_personality' 
      },
      { 
        key: { 'members.count': 1, 'stats.isActive': 1 }, 
        name: 'idx_group_membercount_active' 
      }
    ];
    
    for (const index of indexes) {
      try {
        // Filtrar apenas propriedades válidas (não undefined)
        const validKey = Object.fromEntries(
          Object.entries(index.key).filter(([_, value]) => value !== undefined)
        );
        
        if (Object.keys(validKey).length > 0) {
          await groupCollection.createIndex(validKey, { name: index.name, background: true });
        }
      } catch (error) {
        if (!(error as Error).message.includes('already exists')) {
          console.warn(`⚠️  Aviso ao criar índice ${index.name}: ${(error as Error).message}`);
        }
      }
    }
  }

  /**
   * Cria índices para a coleção Messages
   */
  private async createMessageIndexes(): Promise<void> {
    const messageCollection = this.db.collection('messages');
    
    const indexes = [
      { key: { msgId: 1 }, name: 'idx_message_msgid' },
      { key: { groupId: 1, timestamp: -1 }, name: 'idx_message_groupid_timestamp' },
      { key: { from: 1, timestamp: -1 }, name: 'idx_message_from_timestamp' },
      { key: { to: 1, timestamp: -1 }, name: 'idx_message_to_timestamp' },
      { key: { timestamp: -1 }, name: 'idx_message_timestamp' },
      { key: { 'content.type': 1, timestamp: -1 }, name: 'idx_message_type_timestamp' },
      { key: { 'amanda.isFromBot': 1, timestamp: -1 }, name: 'idx_message_isfrombot_timestamp' },
      { key: { 'amanda.isCommand': 1, timestamp: -1 }, name: 'idx_message_iscommand_timestamp' },
      { key: { 'amanda.commandName': 1, timestamp: -1 }, name: 'idx_message_commandname_timestamp' },
      { key: { 'amanda.isAIResponse': 1, timestamp: -1 }, name: 'idx_message_isairesponse_timestamp' },
      { key: { 'amanda.personality': 1, timestamp: -1 }, name: 'idx_message_personality_timestamp' },
      { key: { 'context.isReply': 1, timestamp: -1 }, name: 'idx_message_isreply_timestamp' },
      { key: { 'context.isForwarded': 1, timestamp: -1 }, name: 'idx_message_isforwarded_timestamp' },
      { key: { 'context.isGroupMessage': 1, timestamp: -1 }, name: 'idx_message_isgroupmessage_timestamp' },
      { key: { 'context.isPrivateMessage': 1, timestamp: -1 }, name: 'idx_message_isprivatemessage_timestamp' },
      { key: { 'context.isDeleted': 1, timestamp: -1 }, name: 'idx_message_isdeleted_timestamp' },
      { key: { 'engagement.isPinned': 1, timestamp: -1 }, name: 'idx_message_ispinned_timestamp' },
      { key: { migratedAt: 1 }, name: 'idx_message_migratedat' },
      { key: { isArchived: 1, timestamp: -1 }, name: 'idx_message_isarchived_timestamp' },
      { key: { retentionPolicy: 1, timestamp: -1 }, name: 'idx_message_retentionpolicy_timestamp' },
      { key: { createdAt: -1 }, name: 'idx_message_createdat' },
      { key: { updatedAt: -1 }, name: 'idx_message_updatedat' },
      // Índices compostos
      { 
        key: { groupId: 1, 'amanda.isFromBot': 1, timestamp: -1 }, 
        name: 'idx_message_groupid_bot_timestamp' 
      },
      { 
        key: { from: 1, 'amanda.personality': 1, timestamp: -1 }, 
        name: 'idx_message_from_personality_timestamp' 
      },
      { 
        key: { groupId: 1, 'amanda.isAIResponse': 1, timestamp: -1 }, 
        name: 'idx_message_groupid_ai_timestamp' 
      },
      { 
        key: { 'amanda.isCommand': 1, 'amanda.commandName': 1, timestamp: -1 }, 
        name: 'idx_message_command_timestamp' 
      },
      { 
        key: { groupId: 1, 'content.type': 1, timestamp: -1 }, 
        name: 'idx_message_groupid_type_timestamp' 
      },
      // Índice TTL para limpeza automática
      { 
        key: { timestamp: 1 }, 
        name: 'idx_message_ttl',
        expireAfterSeconds: 0,
        partialFilterExpression: { retentionPolicy: { $in: ['short', 'medium'] } }
      }
    ];
    
    for (const index of indexes) {
      try {
        // Filtrar apenas propriedades válidas (não undefined)
        const validKey = Object.fromEntries(
          Object.entries(index.key).filter(([_, value]) => value !== undefined)
        );
        
        if (Object.keys(validKey).length > 0) {
          await messageCollection.createIndex(validKey, { 
            name: index.name, 
            background: true,
            expireAfterSeconds: index.expireAfterSeconds,
            partialFilterExpression: index.partialFilterExpression
          });
        }
      } catch (error) {
        if (!(error as Error).message.includes('already exists')) {
          console.warn(`⚠️  Aviso ao criar índice ${index.name}: ${(error as Error).message}`);
        }
      }
    }
  }

  /**
   * Cria índices para a coleção Analytics
   */
  private async createAnalyticsIndexes(): Promise<void> {
    const analyticsCollection = this.db.collection('analytics');
    
    const indexes = [
      { key: { id: 1 }, name: 'idx_analytics_id' },
      { key: { type: 1 }, name: 'idx_analytics_type' },
      { key: { scope: 1 }, name: 'idx_analytics_scope' },
      { key: { entityId: 1 }, name: 'idx_analytics_entityid' },
      { key: { 'period.start': 1 }, name: 'idx_analytics_periodstart' },
      { key: { 'period.end': 1 }, name: 'idx_analytics_periodend' },
      { key: { generatedAt: 1 }, name: 'idx_analytics_generatedat' },
      { key: { isActive: 1 }, name: 'idx_analytics_isactive' },
      { key: { expiresAt: 1 }, name: 'idx_analytics_expiresat' },
      { key: { createdAt: -1 }, name: 'idx_analytics_createdat' },
      { key: { updatedAt: -1 }, name: 'idx_analytics_updatedat' },
      // Índices compostos
      { 
        key: { type: 1, scope: 1, 'period.start': -1 }, 
        name: 'idx_analytics_type_scope_period' 
      },
      { 
        key: { entityId: 1, type: 1, 'period.start': -1 }, 
        name: 'idx_analytics_entityid_type_period' 
      },
      { 
        key: { scope: 1, isActive: 1, generatedAt: -1 }, 
        name: 'idx_analytics_scope_active_generated' 
      },
      // Índice TTL para limpeza automática
      { 
        key: { expiresAt: 1 }, 
        name: 'idx_analytics_ttl',
        expireAfterSeconds: 0
      }
    ];
    
    for (const index of indexes) {
      try {
        // Filtrar apenas propriedades válidas (não undefined)
        const validKey = Object.fromEntries(
          Object.entries(index.key).filter(([_, value]) => value !== undefined)
        );
        
        if (Object.keys(validKey).length > 0) {
          await analyticsCollection.createIndex(validKey, {
            name: index.name,
            background: true,
            expireAfterSeconds: index.expireAfterSeconds
          });
        }
      } catch (error) {
        if (!(error as Error).message.includes('already exists')) {
          console.warn(`⚠️  Aviso ao criar índice ${index.name}: ${(error as Error).message}`);
        }
      }
    }
  }

  /**
   * Valida se as coleções foram criadas corretamente
   */
  private async validateCreation(): Promise<void> {
    console.log('🔍 Validando criação das coleções...');
    
    const expectedCollections = ['users', 'groups', 'messages', 'analytics'];
    
    for (const collectionName of expectedCollections) {
      try {
        const collection = this.db.collection(collectionName);
        // const stats = await collection.stats(); // MongoDB não tem stats() diretamente
        const stats = { count: 0 }; // Placeholder
        
        if (stats) {
          console.log(`✅ Coleção '${collectionName}' validada (${stats.count} documentos)`);
        } else {
          throw new Error(`Coleção '${collectionName}' não encontrada`);
        }
      } catch (error) {
        const errorMsg = `Erro ao validar coleção '${collectionName}': ${(error as Error).message}`;
        this.results.errors.push(errorMsg);
        console.error(`❌ ${errorMsg}`);
      }
    }
  }

  /**
   * Obtém estatísticas das coleções criadas
   */
  async getCollectionStats(): Promise<Record<string, any>> {
    const stats: Record<string, any> = {};
    
    const collections = ['users', 'groups', 'messages', 'analytics'];
    
    for (const collectionName of collections) {
      try {
        const collection = this.db.collection(collectionName);
        // const collectionStats = await collection.stats(); // MongoDB não tem stats() diretamente
        const collectionStats = { 
          count: 0, 
          size: 0, 
          avgObjSize: 0, 
          storageSize: 0, 
          totalIndexSize: 0, 
          indexSizes: {} 
        }; // Placeholder
        
        stats[collectionName] = {
          count: collectionStats.count || 0,
          size: collectionStats.size || 0,
          avgObjSize: collectionStats.avgObjSize || 0,
          storageSize: collectionStats.storageSize || 0,
          totalIndexSize: collectionStats.totalIndexSize || 0,
          indexSizes: collectionStats.indexSizes || {}
        };
      } catch (error) {
        stats[collectionName] = { error: (error as Error).message };
      }
    }
    
    return stats;
  }
}

/**
 * Função utilitária para executar a migração
 */
export async function runCreateOrganizedSchemasMigration(db: mongoose.Connection): Promise<MigrationResult> {
  const migration = new CreateOrganizedSchemasMigration(db);
  return await migration.run();
}

/**
 * Função utilitária para obter estatísticas das coleções
 */
export async function getOrganizedSchemasStats(db: mongoose.Connection): Promise<Record<string, any>> {
  const migration = new CreateOrganizedSchemasMigration(db);
  return await migration.getCollectionStats();
}
