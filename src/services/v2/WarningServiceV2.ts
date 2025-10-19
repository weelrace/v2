import { injectable, inject } from 'inversify';
import { FilterQuery } from 'mongoose';
import { TYPES } from '@/config/container-v2';
import { OptimizedDataService } from '../OptimizedDataService';
import { WarningV2, IWarningV2, DEFAULT_CONFIGS, ValidationHelpers, FormatHelpers } from '@/database/models/v2';
import { ErrorLogger } from '@/utils/error-logger.util';

/**
 * ⚠️ WARNING SERVICE V2 - MONGODB ATLAS
 * 
 * Serviço especializado para gerenciar advertências no MongoDB Atlas.
 * Segue as especificações de refatoração com collections organizadas.
 */

@injectable()
export class WarningServiceV2 {
  private readonly maxWarnings = 3;
  private readonly warningExpirationDays = 60; // 2 meses

  constructor(
    @inject(TYPES.OptimizedDataService) private dbService: OptimizedDataService
  ) {}

  /**
   * ⚠️ Adiciona uma advertência para um usuário
   */
  async addWarning(
    groupId: string,
    userId: string,
    adminId: string,
    reason: string,
    metadata?: any
  ): Promise<{
    success: boolean;
    warning?: IWarningV2;
    warningCount: number;
    shouldBan: boolean;
    message: string;
  }> {
    try {
      if (!ValidationHelpers.isValidJID(groupId) || !ValidationHelpers.isValidJID(userId) || !ValidationHelpers.isValidJID(adminId)) {
        throw new Error('IDs inválidos fornecidos');
      }

      // Verificar se já existe advertência ativa
      const activeCount = await this.countActiveWarnings(groupId, userId);
      
      if (activeCount >= this.maxWarnings) {
        return {
          success: false,
          warningCount: activeCount,
          shouldBan: true,
          message: `Usuário já possui ${activeCount} advertências ativas. Deve ser banido imediatamente.`
        };
      }

      // Adicionar nova advertência
      const warning = await WarningV2.addWarning(groupId, userId, adminId, reason, metadata);
      
      if (!warning) {
        return {
          success: false,
          warningCount: activeCount,
          shouldBan: false,
          message: 'Erro ao adicionar advertência no banco de dados.'
        };
      }

      const newCount = activeCount + 1;
      const shouldBan = newCount >= this.maxWarnings;

      // Se atingiu o limite, marcar para banimento
      if (shouldBan) {
        ErrorLogger.warn(`Usuário ${userId} atingiu ${this.maxWarnings} advertências no grupo ${groupId}`);
      }

      return {
        success: true,
        warning,
        warningCount: newCount,
        shouldBan,
        message: shouldBan 
          ? `⚠️ ADVERTÊNCIA ${newCount}/${this.maxWarnings} - USUÁRIO BANIDO AUTOMATICAMENTE!`
          : `⚠️ Advertência ${newCount}/${this.maxWarnings} registrada com sucesso.`
      };

    } catch (error) {
      ErrorLogger.error(`Erro ao adicionar advertência para ${userId} no grupo ${groupId}:`, error);
      return {
        success: false,
        warningCount: 0,
        shouldBan: false,
        message: 'Erro interno ao processar advertência.'
      };
    }
  }

  /**
   * 🔍 Busca advertência por ID
   */
  async getWarning(warningId: string): Promise<IWarningV2 | null> {
    try {
      if (!ValidationHelpers.isValidMessageId(warningId)) {
        throw new Error('ID da advertência inválido');
      }

      const warning = await WarningV2.findOne({ id: warningId }).lean();
      return warning as unknown as IWarningV2 | null;
    } catch (error) {
      ErrorLogger.error(`Erro ao buscar advertência ${warningId}:`, error);
      return null;
    }
  }

  /**
   * 📊 Conta advertências ativas de um usuário
   */
  async countActiveWarnings(groupId: string, userId: string): Promise<number> {
    try {
      if (!ValidationHelpers.isValidJID(groupId) || !ValidationHelpers.isValidJID(userId)) {
        throw new Error('IDs inválidos fornecidos');
      }

      return await WarningV2.countActiveWarnings(groupId, userId);
    } catch (error) {
      ErrorLogger.error(`Erro ao contar advertências ativas para ${userId} no grupo ${groupId}:`, error);
      return 0;
    }
  }

  /**
   * 📋 Busca advertências de um usuário
   */
  async getUserWarnings(groupId: string, userId: string): Promise<{
    warnings: IWarningV2[];
    totalCount: number;
    activeCount: number;
  }> {
    try {
      if (!ValidationHelpers.isValidJID(groupId) || !ValidationHelpers.isValidJID(userId)) {
        throw new Error('IDs inválidos fornecidos');
      }

      return await WarningV2.getUserWarnings(groupId, userId);
    } catch (error) {
      ErrorLogger.error(`Erro ao buscar advertências do usuário ${userId} no grupo ${groupId}:`, error);
      return {
        warnings: [],
        totalCount: 0,
        activeCount: 0
      };
    }
  }

  /**
   * 🗑️ Remove advertência específica
   */
  async removeWarning(warningId: string, adminId: string): Promise<boolean> {
    try {
      if (!ValidationHelpers.isValidMessageId(warningId) || !ValidationHelpers.isValidJID(adminId)) {
        throw new Error('IDs inválidos fornecidos');
      }

      const result = await WarningV2.updateOne(
        { id: warningId },
        { 
          $set: { 
            isActive: false,
            'metadata.removedBy': adminId,
            'metadata.removedAt': new Date()
          } 
        }
      );

      return result.modifiedCount > 0;
    } catch (error) {
      ErrorLogger.error(`Erro ao remover advertência ${warningId}:`, error);
      return false;
    }
  }

  /**
   * 🧹 Limpa todas as advertências de um usuário
   */
  async clearUserWarnings(groupId: string, userId: string, adminId: string): Promise<boolean> {
    try {
      if (!ValidationHelpers.isValidJID(groupId) || !ValidationHelpers.isValidJID(userId) || !ValidationHelpers.isValidJID(adminId)) {
        throw new Error('IDs inválidos fornecidos');
      }

      return await WarningV2.clearUserWarnings(groupId, userId, adminId);
    } catch (error) {
      ErrorLogger.error(`Erro ao limpar advertências do usuário ${userId} no grupo ${groupId}:`, error);
      return false;
    }
  }

  /**
   * 🔍 Busca advertências por critério
   */
  async findWarnings(criteria: FilterQuery<IWarningV2>): Promise<IWarningV2[]> {
    try {
      const warnings = await WarningV2.find(criteria).lean();
      return warnings as unknown as IWarningV2[];
    } catch (error) {
      ErrorLogger.error('Erro ao buscar advertências por critério:', error);
      return [];
    }
  }

  /**
   * 📊 Busca advertências ativas
   */
  async getActiveWarnings(groupId?: string): Promise<IWarningV2[]> {
    try {
      const criteria: FilterQuery<IWarningV2> = { isActive: true };
      if (groupId) {
        criteria.groupId = groupId;
      }
      return await this.findWarnings(criteria);
    } catch (error) {
      ErrorLogger.error('Erro ao buscar advertências ativas:', error);
      return [];
    }
  }

  /**
   * 📊 Busca advertências por grupo
   */
  async getGroupWarnings(groupId: string, limit: number = 50): Promise<IWarningV2[]> {
    try {
      if (!ValidationHelpers.isValidJID(groupId)) {
        throw new Error('ID do grupo inválido');
      }

      const warnings = await this.findWarnings({ 
        groupId, 
        isActive: true 
      });
      return warnings.slice(0, limit);
    } catch (error) {
      ErrorLogger.error(`Erro ao buscar advertências do grupo ${groupId}:`, error);
      return [];
    }
  }

  /**
   * 📊 Busca advertências por usuário
   */
  async getUserAllWarnings(userId: string, limit: number = 50): Promise<IWarningV2[]> {
    try {
      if (!ValidationHelpers.isValidJID(userId)) {
        throw new Error('ID do usuário inválido');
      }

      const warnings = await this.findWarnings({ 
        userId, 
        isActive: true 
      });
      return warnings.slice(0, limit);
    } catch (error) {
      ErrorLogger.error(`Erro ao buscar todas as advertências do usuário ${userId}:`, error);
      return [];
    }
  }

  /**
   * 📊 Busca advertências por administrador
   */
  async getAdminWarnings(adminId: string, limit: number = 50): Promise<IWarningV2[]> {
    try {
      if (!ValidationHelpers.isValidJID(adminId)) {
        throw new Error('ID do administrador inválido');
      }

      const warnings = await this.findWarnings({ 
        adminId, 
        isActive: true 
      });
      return warnings.slice(0, limit);
    } catch (error) {
      ErrorLogger.error(`Erro ao buscar advertências do administrador ${adminId}:`, error);
      return [];
    }
  }

  /**
   * 📊 Conta total de advertências
   */
  async countWarnings(groupId?: string): Promise<number> {
    try {
      const criteria: FilterQuery<IWarningV2> = {};
      if (groupId) {
        criteria.groupId = groupId;
      }
      return await WarningV2.countDocuments(criteria);
    } catch (error) {
      ErrorLogger.error('Erro ao contar advertências:', error);
      return 0;
    }
  }

  /**
   * 📊 Conta advertências ativas
   */
  async countActiveWarningsTotal(groupId?: string): Promise<number> {
    try {
      const criteria: FilterQuery<IWarningV2> = { isActive: true };
      if (groupId) {
        criteria.groupId = groupId;
      }
      return await WarningV2.countDocuments(criteria);
    } catch (error) {
      ErrorLogger.error('Erro ao contar advertências ativas:', error);
      return 0;
    }
  }

  /**
   * 📊 Obtém estatísticas de advertências
   */
  async getWarningStats(groupId?: string): Promise<any> {
    try {
      const matchCriteria: any = {};
      if (groupId) {
        matchCriteria.groupId = groupId;
      }

      const stats = await WarningV2.aggregate([
        { $match: matchCriteria },
        {
          $group: {
            _id: null,
            totalWarnings: { $sum: 1 },
            activeWarnings: { $sum: { $cond: ['$isActive', 1, 0] } },
            expiredWarnings: { $sum: { $cond: [{ $and: ['$expiresAt', { $lt: ['$expiresAt', new Date()] }] }, 1, 0] } },
            lowSeverity: { $sum: { $cond: [{ $eq: ['$severity', 'low'] }, 1, 0] } },
            mediumSeverity: { $sum: { $cond: [{ $eq: ['$severity', 'medium'] }, 1, 0] } },
            highSeverity: { $sum: { $cond: [{ $eq: ['$severity', 'high'] }, 1, 0] } },
            criticalSeverity: { $sum: { $cond: [{ $eq: ['$severity', 'critical'] }, 1, 0] } },
            automaticWarnings: { $sum: { $cond: ['$metadata.isAutomatic', 1, 0] } },
            manualWarnings: { $sum: { $cond: [{ $not: '$metadata.isAutomatic' }, 1, 0] } }
          }
        }
      ]);

      return stats[0] || {
        totalWarnings: 0,
        activeWarnings: 0,
        expiredWarnings: 0,
        lowSeverity: 0,
        mediumSeverity: 0,
        highSeverity: 0,
        criticalSeverity: 0,
        automaticWarnings: 0,
        manualWarnings: 0
      };
    } catch (error) {
      ErrorLogger.error('Erro ao obter estatísticas de advertências:', error);
      return null;
    }
  }

  /**
   * 🔄 Expira advertências antigas
   */
  async expireOldWarnings(): Promise<number> {
    try {
      const expirationDate = new Date();
      expirationDate.setDate(expirationDate.getDate() - this.warningExpirationDays);

      const result = await WarningV2.updateMany(
        {
          isActive: true,
          expiresAt: { $lt: expirationDate }
        },
        {
          $set: { isActive: false }
        }
      );

      if (result.modifiedCount > 0) {
        ErrorLogger.info(`${result.modifiedCount} advertências expiradas automaticamente`);
      }

      return result.modifiedCount;
    } catch (error) {
      ErrorLogger.error('Erro ao expirar advertências antigas:', error);
      return 0;
    }
  }

  /**
   * 🗑️ Remove advertências expiradas permanentemente
   */
  async removeExpiredWarnings(): Promise<number> {
    try {
      const expirationDate = new Date();
      expirationDate.setDate(expirationDate.getDate() - (this.warningExpirationDays * 2));

      const result = await WarningV2.deleteMany({
        isActive: false,
        expiresAt: { $lt: expirationDate }
      });

      if (result.deletedCount > 0) {
        ErrorLogger.info(`${result.deletedCount} advertências expiradas removidas permanentemente`);
      }

      return result.deletedCount;
    } catch (error) {
      ErrorLogger.error('Erro ao remover advertências expiradas:', error);
      return 0;
    }
  }

  /**
   * 🔄 Sincroniza advertência com dados do sistema
   */
  async syncWarning(warningData: {
    id: string;
    groupId: string;
    userId: string;
    adminId: string;
    reason: string;
    timestamp: Date;
    warningNumber: number;
    severity?: string;
    metadata?: any;
  }): Promise<IWarningV2 | null> {
    try {
      const existingWarning = await this.getWarning(warningData.id);
      
      if (existingWarning) {
        // Atualiza advertência existente
        const updatedWarning = await WarningV2.findByIdAndUpdate(
          existingWarning._id,
          { 
            ...warningData,
            updatedAt: new Date()
          },
          { new: true, runValidators: true }
        );
        
        if (updatedWarning) {
          ErrorLogger.info(`Advertência ${warningData.id} sincronizada com sucesso`);
          return updatedWarning;
        }
      } else {
        // Cria nova advertência
        const newWarning = new WarningV2({
          ...warningData,
          isActive: true,
          severity: warningData.severity || 'medium',
          metadata: {
            ...warningData.metadata,
            isAutomatic: false
          },
          migratedAt: new Date(),
          migrationSource: 'sync'
        });
        
        const savedWarning = await newWarning.save();
        ErrorLogger.info(`Advertência ${warningData.id} criada via sincronização`);
        return savedWarning;
      }
      
      return null;
    } catch (error) {
      ErrorLogger.error(`Erro ao sincronizar advertência ${warningData.id}:`, error);
      return null;
    }
  }
}
