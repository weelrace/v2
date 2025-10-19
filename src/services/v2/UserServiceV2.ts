import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { OptimizedDataService } from '../OptimizedDataService';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { MongoClient, Db, Collection } from 'mongodb';

/**
 * 👤 Serviço V2 para gerenciamento de usuários
 * Fornece funcionalidades avançadas para usuários do sistema
 */
@injectable()
export class UserServiceV2 {
  private usersCollection: Collection | null = null;
  private isInitialized = false;

  constructor(
    @inject(TYPES.OptimizedDataService) private OptimizedDataService: OptimizedDataService,
    @inject(TYPES.PerformanceMonitor) private performanceMonitor: PerformanceMonitor
  ) {}

  /**
   * 🚀 Inicializar conexão com MongoDB
   */
  private async initializeDatabase(): Promise<void> {
    if (this.isInitialized) return;

    try {
      const mongoUri = process.env.MONGODB_URI;
      if (!mongoUri) {
        console.warn('[UserServiceV2] ⚠️ MONGODB_URI não configurado, usando dados em memória');
        this.isInitialized = true;
        return;
      }

      const client = new MongoClient(mongoUri);
      await client.connect();
      
      const db = client.db(process.env.MONGODB_DB_NAME || 'amandav2');
      this.usersCollection = db.collection('users');
      
      // Criar índice único para o campo id
      await this.usersCollection.createIndex({ id: 1 }, { unique: true });
      
      this.isInitialized = true;
      console.log('[UserServiceV2] ✅ Conectado ao MongoDB com sucesso');
    } catch (error) {
      console.error('[UserServiceV2] ❌ Erro ao conectar MongoDB:', error);
      this.isInitialized = true; // Continuar sem banco
    }
  }

  /**
   * 🔍 Obtém ou cria um usuário no banco de dados
   * @param userJid JID do usuário
   * @returns Dados do usuário
   */
  public async getOrCreateUser(userJid: string): Promise<any> {
    const startTime = process.hrtime.bigint();
    
    try {
      await this.initializeDatabase();

      // Estrutura padrão do usuário
      const defaultUser = {
        id: userJid,
        number: userJid.split('@')[0],
        pushName: 'Usuário',
        displayName: 'Usuário',
        isBot: false,
        isOwner: false,
        isGlobalAdmin: false,
        profile: {
          bio: '',
          profilePicUrl: '',
          lastSeen: new Date(),
          status: '',
          location: '',
          birthDate: null,
          age: 0,
          gender: '',
          relationship: '',
          sexuality: '',
          pronouns: [],
          sign: '',
          team: '',
          height: 0,
          instagram: '',
          curiosity: []
        },
        preferences: {
          language: 'pt-BR',
          timezone: 'America/Sao_Paulo',
          notifications: true,
          privacy: 'public'
        },
        moderation: {
          warnings: 0,
          isMuted: false,
          muteExpires: null,
          isBlocked: false,
          blockReason: '',
          isVerified: false
        },
        stats: {
          totalMessages: 0,
          totalCommands: 0,
          lastActivity: new Date(),
          isActive: true
        },
        createdAt: new Date(),
        updatedAt: new Date()
      };

      // Se não há conexão com banco, retornar usuário padrão
      if (!this.usersCollection) {
        return defaultUser;
      }

      // Buscar usuário existente
      let user = await this.usersCollection.findOne({ id: userJid });
      
      if (user) {
        // Atualizar última atividade
        user.stats.lastActivity = new Date();
        await this.usersCollection.updateOne(
          { id: userJid },
          { $set: { 'stats.lastActivity': user.stats.lastActivity, updatedAt: new Date() } }
        );
        return user;
      }

      // Criar novo usuário
      await this.usersCollection.insertOne(defaultUser);
      console.log(`[UserServiceV2] ✅ Novo usuário criado: ${userJid}`);
      
      return defaultUser;

    } catch (error) {
      console.error(`❌ [UserServiceV2] Erro ao obter/criar usuário ${userJid}:`, error);
      // Retornar usuário padrão em caso de erro
      return {
        id: userJid,
        number: userJid.split('@')[0],
        pushName: 'Usuário',
        displayName: 'Usuário',
        isBot: false,
        isOwner: false,
        isGlobalAdmin: false,
        profile: {
          bio: '',
          profilePicUrl: '',
          lastSeen: new Date(),
          status: '',
          location: '',
          birthDate: null,
          age: 0,
          gender: '',
          relationship: '',
          sexuality: '',
          pronouns: [],
          sign: '',
          team: '',
          height: 0,
          instagram: '',
          curiosity: []
        },
        preferences: {
          language: 'pt-BR',
          timezone: 'America/Sao_Paulo',
          notifications: true,
          privacy: 'public'
        },
        moderation: {
          warnings: 0,
          isMuted: false,
          muteExpires: null,
          isBlocked: false,
          blockReason: '',
          isVerified: false
        },
        stats: {
          totalMessages: 0,
          totalCommands: 0,
          lastActivity: new Date(),
          isActive: true
        },
        createdAt: new Date(),
        updatedAt: new Date()
      };
    } finally {
      const endTime = process.hrtime.bigint();
      this.performanceMonitor.logPerformance(
        'UserServiceV2.getOrCreateUser',
        Number(endTime - startTime) / 1_000_000,
        userJid
      );
    }
  }

  /**
   * 📊 Obtém nível do usuário
   * @param user Dados do usuário
   * @param group Dados do grupo (opcional)
   * @returns Nível do usuário
   */
  public getUserLevel(user: any, group?: any): string {
    if (user.isOwner) return 'owner';
    if (user.isGlobalAdmin) return 'global_admin';
    if (group && group.members?.admins?.includes(user.id)) return 'admin';
    return 'member';
  }

  /**
   * 🔄 Atualiza dados do usuário
   * @param userId ID do usuário
   * @param updateData Dados para atualizar
   */
  public async updateUser(userId: string, updateData: any): Promise<void> {
    const startTime = process.hrtime.bigint();
    
    try {
      await this.initializeDatabase();

      if (!this.usersCollection) {
        console.warn(`[UserServiceV2] ⚠️ Sem conexão com banco, não é possível atualizar usuário ${userId}`);
        return;
      }

      // Adicionar timestamp de atualização
      updateData.updatedAt = new Date();

      // Atualizar usuário no banco
      const result = await this.usersCollection.updateOne(
        { id: userId },
        { $set: updateData }
      );

      if (result.matchedCount === 0) {
        console.warn(`[UserServiceV2] ⚠️ Usuário ${userId} não encontrado para atualização`);
      } else {
        console.log(`[UserServiceV2] ✅ Usuário ${userId} atualizado com sucesso`);
      }
    } catch (error) {
      console.error(`❌ [UserServiceV2] Erro ao atualizar usuário ${userId}:`, error);
      throw error;
    } finally {
      const endTime = process.hrtime.bigint();
      this.performanceMonitor.logPerformance(
        'UserServiceV2.updateUser',
        Number(endTime - startTime) / 1_000_000,
        userId
      );
    }
  }

  /**
   * 📈 Atualiza estatísticas do usuário
   * @param userId ID do usuário
   * @param stats Estatísticas para atualizar
   */
  public async updateUserStats(userId: string, stats: any): Promise<void> {
    const startTime = process.hrtime.bigint();
    
    try {
      // TODO: Implementar atualização de estatísticas
      console.log(`[UserServiceV2] Atualizando stats do usuário ${userId}:`, stats);
    } catch (error) {
      console.error(`❌ [UserServiceV2] Erro ao atualizar stats do usuário ${userId}:`, error);
      throw error;
    } finally {
      const endTime = process.hrtime.bigint();
      this.performanceMonitor.logPerformance(
        'UserServiceV2.updateUserStats',
        Number(endTime - startTime) / 1_000_000,
        userId
      );
    }
  }

  /**
   * 🔍 Obtém usuário por JID
   * @param userJid JID do usuário
   * @returns Dados do usuário
   */
  public async getUserByJid(userJid: string): Promise<any> {
    const startTime = process.hrtime.bigint();
    
    try {
      return await this.getOrCreateUser(userJid);
    } finally {
      this.performanceMonitor.recordExecutionTime('UserServiceV2.getUserByJid', startTime);
    }
  }

  /**
   * 📊 Busca usuários ativos em um período específico
   */
  public async getActiveUsersInPeriod(groupJid: string, startDate: Date, endDate: Date): Promise<any[]> {
    const startTime = process.hrtime.bigint();
    
    try {
      // TODO: Implementar busca de usuários ativos no período
      // Por enquanto, retornar array vazio
      return [];
    } catch (error) {
      console.error('❌ [UserServiceV2] Erro ao buscar usuários ativos:', error);
      return [];
    } finally {
      this.performanceMonitor.recordExecutionTime('UserServiceV2.getActiveUsersInPeriod', startTime);
    }
  }
}
