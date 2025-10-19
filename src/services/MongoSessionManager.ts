/**
 * 🗄️ GERENCIADOR DE SESSÕES MONGODB
 * 
 * Gerencia persistência de sessões WhatsApp no MongoDB Atlas
 * com backup automático e recuperação de falhas
 */

import { MongoClient, Db, Collection, MongoClientOptions } from 'mongodb';
import { injectable } from 'inversify';
import { AuthenticationState } from '@whiskeysockets/baileys';

export interface SessionData {
  _id: string;
  creds: any;
  keys: any;
  timestamp: Date;
  version: string;
  metadata?: {
    deviceInfo?: any;
    lastActivity?: Date;
    connectionCount?: number;
    totalUptime?: number;
  };
}

export interface BackupData {
  _id: string;
  sessionId: string;
  data: SessionData;
  timestamp: Date;
  type: 'manual' | 'automatic' | 'scheduled';
}

export interface MongoSessionConfig {
  uri: string;
  dbName: string;
  sessionCollection: string;
  backupCollection: string;
  options?: MongoClientOptions;
  enableBackup: boolean;
  backupInterval: number; // em ms
  maxBackups: number;
}

@injectable()
export class MongoSessionManager {
  private client: MongoClient | null = null;
  private db: Db | null = null;
  private sessionCollection: Collection<SessionData> | null = null;
  private backupCollection: Collection<BackupData> | null = null;
  private config: MongoSessionConfig;
  private backupInterval: NodeJS.Timeout | null = null;
  private isConnected = false;

  constructor(config: MongoSessionConfig) {
    this.config = {
      ...config,
      enableBackup: config.enableBackup ?? true,
      backupInterval: config.backupInterval ?? 300000,
      maxBackups: config.maxBackups ?? 10
    };
  }

  /**
   * 🚀 Inicializa conexão com MongoDB
   */
  public async initialize(): Promise<void> {
    try {
      console.log('🗄️ [MongoSessionManager] Conectando ao MongoDB Atlas...');
      
      this.client = new MongoClient(this.config.uri, {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
        ...this.config.options
      });

      await this.client.connect();
      
      // Testar conexão
      await this.client.db('admin').command({ ping: 1 });
      
      this.db = this.client.db(this.config.dbName);
      this.sessionCollection = this.db.collection<SessionData>(this.config.sessionCollection);
      this.backupCollection = this.db.collection<BackupData>(this.config.backupCollection);
      
      // Criar índices para performance
      await this.createIndexes();
      
      this.isConnected = true;
      console.log('✅ [MongoSessionManager] MongoDB Atlas conectado com sucesso!');
      
      // Iniciar backup automático se habilitado
      if (this.config.enableBackup) {
        this.startBackupProcess();
      }
      
    } catch (error) {
      console.error('❌ [MongoSessionManager] Erro ao conectar MongoDB Atlas:', error);
      throw error;
    }
  }

  /**
   * 📊 Cria índices para performance
   */
  private async createIndexes(): Promise<void> {
    try {
      if (!this.sessionCollection || !this.backupCollection) return;

      // Índices para sessões
      await this.sessionCollection.createIndex({ _id: 1 });
      await this.sessionCollection.createIndex({ timestamp: -1 });
      await this.sessionCollection.createIndex({ 'metadata.lastActivity': -1 });

      // Índices para backups
      await this.backupCollection.createIndex({ _id: 1 });
      await this.backupCollection.createIndex({ sessionId: 1 });
      await this.backupCollection.createIndex({ timestamp: -1 });
      await this.backupCollection.createIndex({ type: 1 });

      console.log('📊 [MongoSessionManager] Índices criados com sucesso');
      
    } catch (error) {
      console.error('❌ [MongoSessionManager] Erro ao criar índices:', error);
    }
  }

  /**
   * 💾 Salva sessão no MongoDB
   */
  public async saveSession(sessionId: string, authState: AuthenticationState): Promise<void> {
    try {
      if (!this.isConnected || !this.sessionCollection) {
        throw new Error('MongoDB não conectado');
      }

      const sessionData: SessionData = {
        _id: sessionId,
        creds: authState.creds,
        keys: authState.keys,
        timestamp: new Date(),
        version: '1.0.0',
        metadata: {
          lastActivity: new Date(),
          connectionCount: 1,
          totalUptime: 0
        }
      };

      await this.sessionCollection.replaceOne(
        { _id: sessionId },
        sessionData,
        { upsert: true }
      );

      console.log(`💾 [MongoSessionManager] Sessão ${sessionId} salva com sucesso`);
      
    } catch (error) {
      console.error('❌ [MongoSessionManager] Erro ao salvar sessão:', error);
      throw error;
    }
  }

  /**
   * 📥 Carrega sessão do MongoDB
   */
  public async loadSession(sessionId: string): Promise<AuthenticationState | null> {
    try {
      if (!this.isConnected || !this.sessionCollection) {
        throw new Error('MongoDB não conectado');
      }

      const sessionData = await this.sessionCollection.findOne({ _id: sessionId });
      
      if (!sessionData) {
        console.log(`📥 [MongoSessionManager] Sessão ${sessionId} não encontrada`);
        return null;
      }

      // Atualizar última atividade
      await this.sessionCollection.updateOne(
        { _id: sessionId },
        { $set: { 'metadata.lastActivity': new Date() } }
      );

      console.log(`📥 [MongoSessionManager] Sessão ${sessionId} carregada com sucesso`);

      return {
        creds: sessionData.creds,
        keys: sessionData.keys
      };
      
    } catch (error) {
      console.error('❌ [MongoSessionManager] Erro ao carregar sessão:', error);
      throw error;
    }
  }

  /**
   * 🗑️ Remove sessão do MongoDB
   */
  public async deleteSession(sessionId: string): Promise<void> {
    try {
      if (!this.isConnected || !this.sessionCollection) {
        throw new Error('MongoDB não conectado');
      }

      await this.sessionCollection.deleteOne({ _id: sessionId });
      console.log(`🗑️ [MongoSessionManager] Sessão ${sessionId} removida com sucesso`);
      
    } catch (error) {
      console.error('❌ [MongoSessionManager] Erro ao remover sessão:', error);
      throw error;
    }
  }

  /**
   * 📋 Lista todas as sessões
   */
  public async listSessions(): Promise<SessionData[]> {
    try {
      if (!this.isConnected || !this.sessionCollection) {
        throw new Error('MongoDB não conectado');
      }

      const sessions = await this.sessionCollection
        .find({})
        .sort({ timestamp: -1 })
        .toArray();

      return sessions;
      
    } catch (error) {
      console.error('❌ [MongoSessionManager] Erro ao listar sessões:', error);
      throw error;
    }
  }

  /**
   * 💾 Cria backup da sessão
   */
  public async createBackup(sessionId: string, type: 'manual' | 'automatic' | 'scheduled' = 'automatic'): Promise<void> {
    try {
      // Validar sessionId antes de prosseguir
      if (!sessionId || sessionId === null || sessionId === 'null' || sessionId === undefined) {
        console.log(`⚠️ [MongoSessionManager] SessionId inválido para backup: ${sessionId}`);
        return;
      }

      if (!this.isConnected || !this.sessionCollection || !this.backupCollection) {
        throw new Error('MongoDB não conectado');
      }

      const sessionData = await this.sessionCollection.findOne({ _id: sessionId });
      
      if (!sessionData) {
        console.log(`💾 [MongoSessionManager] Sessão ${sessionId} não encontrada para backup`);
        return;
      }

      const backupData: BackupData = {
        _id: `${sessionId}-backup-${Date.now()}`,
        sessionId,
        data: sessionData,
        timestamp: new Date(),
        type
      };

      // Usar replaceOne com upsert para evitar erros de chave duplicada
      await this.backupCollection.replaceOne(
        { _id: backupData._id },
        backupData,
        { upsert: true }
      );

      // Limpar backups antigos se exceder o limite
      await this.cleanupOldBackups(sessionId);

      console.log(`💾 [MongoSessionManager] Backup da sessão ${sessionId} criado com sucesso`);
      
    } catch (error) {
      console.error('❌ [MongoSessionManager] Erro ao criar backup:', error);
      // Não re-throw o erro para evitar que pare o processo de backup
    }
  }

  /**
   * 🧹 Limpa backups antigos
   */
  private async cleanupOldBackups(sessionId: string): Promise<void> {
    try {
      if (!this.backupCollection) return;

      const backups = await this.backupCollection
        .find({ sessionId })
        .sort({ timestamp: -1 })
        .toArray();

      if (backups.length > this.config.maxBackups) {
        const backupsToDelete = backups.slice(this.config.maxBackups);
        const idsToDelete = backupsToDelete.map(backup => backup._id);
        
        await this.backupCollection.deleteMany({ _id: { $in: idsToDelete } });
        
        console.log(`🧹 [MongoSessionManager] ${idsToDelete.length} backups antigos removidos`);
      }
      
    } catch (error) {
      console.error('❌ [MongoSessionManager] Erro ao limpar backups antigos:', error);
    }
  }

  /**
   * 📥 Restaura sessão de backup
   */
  public async restoreFromBackup(sessionId: string, backupId?: string): Promise<boolean> {
    try {
      if (!this.isConnected || !this.sessionCollection || !this.backupCollection) {
        throw new Error('MongoDB não conectado');
      }

      let backupData: BackupData | null = null;

      if (backupId) {
        // Restaurar backup específico
        backupData = await this.backupCollection.findOne({ _id: backupId });
      } else {
        // Restaurar backup mais recente
        backupData = await this.backupCollection
          .findOne({ sessionId }, { sort: { timestamp: -1 } });
      }

      if (!backupData) {
        console.log(`📥 [MongoSessionManager] Backup não encontrado para sessão ${sessionId}`);
        return false;
      }

      // Restaurar sessão
      await this.sessionCollection.replaceOne(
        { _id: sessionId },
        backupData.data,
        { upsert: true }
      );

      console.log(`📥 [MongoSessionManager] Sessão ${sessionId} restaurada do backup ${backupData._id}`);
      return true;
      
    } catch (error) {
      console.error('❌ [MongoSessionManager] Erro ao restaurar backup:', error);
      throw error;
    }
  }

  /**
   * 📊 Obtém estatísticas das sessões
   */
  public async getSessionStats(): Promise<{
    totalSessions: number;
    activeSessions: number;
    totalBackups: number;
    lastActivity: Date | null;
  }> {
    try {
      if (!this.isConnected || !this.sessionCollection || !this.backupCollection) {
        throw new Error('MongoDB não conectado');
      }

      const [totalSessions, totalBackups, lastSession] = await Promise.all([
        this.sessionCollection.countDocuments(),
        this.backupCollection.countDocuments(),
        this.sessionCollection.findOne({}, { sort: { 'metadata.lastActivity': -1 } })
      ]);

      return {
        totalSessions,
        activeSessions: totalSessions, // Simplificado - pode ser melhorado
        totalBackups,
        lastActivity: lastSession?.metadata?.lastActivity || null
      };
      
    } catch (error) {
      console.error('❌ [MongoSessionManager] Erro ao obter estatísticas:', error);
      throw error;
    }
  }

  /**
   * 🔄 Inicia processo de backup automático
   */
  private startBackupProcess(): void {
    this.backupInterval = setInterval(async () => {
      try {
        const sessions = await this.listSessions();
        
        for (const session of sessions) {
          // Validar se o sessionId é válido antes de fazer backup
          if (session._id && session._id !== null && session._id !== 'null') {
            await this.createBackup(session._id, 'scheduled');
          } else {
            console.log(`⚠️ [MongoSessionManager] Ignorando sessão com ID inválido: ${session._id}`);
          }
        }
        
        console.log('🔄 [MongoSessionManager] Backup automático executado');
        
      } catch (error) {
        console.error('❌ [MongoSessionManager] Erro no backup automático:', error);
      }
    }, this.config.backupInterval);

    console.log('🔄 [MongoSessionManager] Processo de backup automático iniciado');
  }

  /**
   * 🧹 Limpa dados corrompidos no MongoDB
   */
  public async cleanupCorruptedData(): Promise<void> {
    try {
      if (!this.isConnected || !this.sessionCollection || !this.backupCollection) {
        throw new Error('MongoDB não conectado');
      }

      console.log('🧹 [MongoSessionManager] Iniciando limpeza de dados corrompidos...');

      // Remover sessões com _id null ou inválido
      const sessionResult = await this.sessionCollection.deleteMany({
        $or: [
          { _id: { $in: ['null', ''] } },
          { _id: { $exists: false } }
        ]
      });

      // Remover backups com sessionId null ou inválido
      const backupResult = await this.backupCollection.deleteMany({
        $or: [
          { sessionId: { $in: ['null', ''] } },
          { sessionId: { $exists: false } }
        ]
      });

      console.log(`🧹 [MongoSessionManager] Limpeza concluída:`);
      console.log(`   - Sessões removidas: ${sessionResult.deletedCount}`);
      console.log(`   - Backups removidos: ${backupResult.deletedCount}`);
      
    } catch (error) {
      console.error('❌ [MongoSessionManager] Erro na limpeza de dados corrompidos:', error);
      throw error;
    }
  }

  /**
   * 🛑 Para o gerenciador
   */
  public async stop(): Promise<void> {
    try {
      console.log('🛑 [MongoSessionManager] Parando gerenciador...');
      
      // Parar backup automático
      if (this.backupInterval) {
        clearInterval(this.backupInterval);
        this.backupInterval = null;
      }
      
      // Fechar conexão
      if (this.client) {
        await this.client.close();
      }
      
      this.isConnected = false;
      console.log('✅ [MongoSessionManager] Gerenciador parado com sucesso');
      
    } catch (error) {
      console.error('❌ [MongoSessionManager] Erro ao parar gerenciador:', error);
    }
  }

  /**
   * 🔍 Verifica se está conectado
   */
  public isConnectedToMongo(): boolean {
    return this.isConnected;
  }

  /**
   * 🔧 Obtém configuração atual
   */
  public getConfig(): MongoSessionConfig {
    return { ...this.config };
  }
}

export default MongoSessionManager;
