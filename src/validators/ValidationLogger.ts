/**
 * 📊 VALIDATION LOGGER - SISTEMA DE LOGS CENTRALIZADO
 * 
 * Registra todas as falhas de validação para análise e monitoramento.
 */

import { injectable } from 'inversify';
import { MongoClient } from 'mongodb';

export interface ValidationLog {
  timestamp: Date;
  type: string;
  command: string;
  groupId?: string;
  userId?: string;
  reason: string;
  context: {
    isGroup: boolean;
    userLevel: string;
    args: string[];
  };
}

export interface ValidationStats {
  type: string;
  count: number;
  lastFailure: Date;
}

@injectable()
export class ValidationLogger {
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
   * 📝 Registrar falha de validação
   */
  async logValidationFailure(
    type: string,
    command: string,
    groupId: string | undefined,
    userId: string | undefined,
    reason: string,
    context: {
      isGroup: boolean;
      userLevel: string;
      args: string[];
    }
  ): Promise<void> {
    try {
      await this.ensureConnection();
      
      const log: ValidationLog = {
        timestamp: new Date(),
        type,
        command,
        groupId,
        userId,
        reason,
        context
      };

      await this.db.collection('validation_logs').insertOne(log);
      
      console.log(`📊 [ValidationLogger] Falha registrada: ${type} - ${reason}`);

    } catch (error) {
      console.error('❌ [ValidationLogger] Erro ao salvar log:', error);
    }
  }

  /**
   * 📈 Obter estatísticas de validação
   */
  async getValidationStats(groupId?: string): Promise<ValidationStats[]> {
    try {
      await this.ensureConnection();
      
      const filter = groupId ? { groupId } : {};
      
      const stats = await this.db.collection('validation_logs').aggregate([
        { $match: filter },
        { $group: {
          _id: '$type',
          count: { $sum: 1 },
          lastFailure: { $max: '$timestamp' }
        }},
        { $sort: { count: -1 } }
      ]).toArray();

      return stats.map((stat: any) => ({
        type: stat._id,
        count: stat.count,
        lastFailure: stat.lastFailure
      }));

    } catch (error) {
      console.error('❌ [ValidationLogger] Erro ao obter estatísticas:', error);
      return [];
    }
  }

  /**
   * 🧹 Limpar logs antigos (TTL)
   */
  async cleanOldLogs(daysToKeep: number = 30): Promise<void> {
    try {
      await this.ensureConnection();
      
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
      
      const result = await this.db.collection('validation_logs').deleteMany({
        timestamp: { $lt: cutoffDate }
      });
      
      console.log(`🧹 [ValidationLogger] Removidos ${result.deletedCount} logs antigos`);

    } catch (error) {
      console.error('❌ [ValidationLogger] Erro ao limpar logs:', error);
    }
  }

  /**
   * 📊 Obter resumo de falhas por comando
   */
  async getCommandFailureSummary(): Promise<any[]> {
    try {
      await this.ensureConnection();
      
      const summary = await this.db.collection('validation_logs').aggregate([
        { $group: {
          _id: '$command',
          totalFailures: { $sum: 1 },
          types: { $addToSet: '$type' },
          lastFailure: { $max: '$timestamp' }
        }},
        { $sort: { totalFailures: -1 } }
      ]).toArray();

      return summary;

    } catch (error) {
      console.error('❌ [ValidationLogger] Erro ao obter resumo:', error);
      return [];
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
