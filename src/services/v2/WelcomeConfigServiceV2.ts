/**
 * 👋 SERVIÇO DE CONFIGURAÇÕES DE BOAS-VINDAS V2
 * 
 * Serviço completo para gerenciar configurações de boas-vindas
 * com persistência real no MongoDB Atlas
 */

import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { WelcomeConfig, IWelcomeConfig } from '@/database/models/v2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';

export interface WelcomeConfigData {
  groupId: string;
  groupName?: string;
  welcomeEnabled: boolean;
  welcomeMessage: string;
  goodbyeEnabled: boolean;
  goodbyeMessages: string[];
  customTags?: { [key: string]: string };
  settings?: {
    batchProcessing: boolean;
    batchDelay: number;
    maxBatchSize: number;
    blacklistEnabled: boolean;
    blacklistUsers: string[];
    cooldownEnabled: boolean;
    cooldownMinutes: number;
  };
}

@injectable()
export class WelcomeConfigServiceV2 {
  constructor(
    @inject(TYPES.PerformanceMonitor) private performanceMonitor: PerformanceMonitor
  ) {}

  /**
   * 🔧 Obter configuração de boas-vindas do grupo
   */
  async getWelcomeConfig(groupId: string): Promise<IWelcomeConfig | null> {
    const startTime = Date.now();
    
    try {
      console.log(`🔍 [WelcomeConfigServiceV2] Buscando configuração para grupo: ${groupId}`);
      
      const config = await WelcomeConfig.findOne({ groupId }).lean();
      
      if (config) {
        console.log(`✅ [WelcomeConfigServiceV2] Configuração encontrada para ${groupId}`);
        return config as unknown as IWelcomeConfig;
      } else {
        console.log(`⚠️ [WelcomeConfigServiceV2] Nenhuma configuração encontrada para ${groupId}`);
        return null;
      }
    } catch (error) {
      console.error(`❌ [WelcomeConfigServiceV2] Erro ao buscar configuração para ${groupId}:`, error);
      return null;
    } finally {
      this.performanceMonitor.recordExecutionTime('WelcomeConfigServiceV2.getWelcomeConfig', BigInt(startTime));
    }
  }

  /**
   * 💾 Salvar configuração de boas-vindas
   */
  async saveWelcomeConfig(configData: WelcomeConfigData): Promise<boolean> {
    const startTime = Date.now();
    
    try {
      console.log(`💾 [WelcomeConfigServiceV2] Salvando configuração para grupo: ${configData.groupId}`);
      
      const updateData: any = {
        groupId: configData.groupId,
        groupName: configData.groupName,
        welcomeEnabled: configData.welcomeEnabled,
        welcomeMessage: configData.welcomeMessage,
        goodbyeEnabled: configData.goodbyeEnabled,
        goodbyeMessages: configData.goodbyeMessages,
        customTags: configData.customTags || new Map(),
        settings: {
          batchProcessing: configData.settings?.batchProcessing ?? true,
          batchDelay: configData.settings?.batchDelay ?? 5000,
          maxBatchSize: configData.settings?.maxBatchSize ?? 10,
          blacklistEnabled: configData.settings?.blacklistEnabled ?? false,
          blacklistUsers: configData.settings?.blacklistUsers ?? [],
          cooldownEnabled: configData.settings?.cooldownEnabled ?? false,
          cooldownMinutes: configData.settings?.cooldownMinutes ?? 5
        },
        updatedAt: new Date()
      };

      const result = await WelcomeConfig.findOneAndUpdate(
        { groupId: configData.groupId },
        { $set: updateData },
        { upsert: true, new: true }
      );

      if (result) {
        console.log(`✅ [WelcomeConfigServiceV2] Configuração salva com sucesso para ${configData.groupId}`);
        return true;
      } else {
        console.error(`❌ [WelcomeConfigServiceV2] Falha ao salvar configuração para ${configData.groupId}`);
        return false;
      }
    } catch (error) {
      console.error(`❌ [WelcomeConfigServiceV2] Erro ao salvar configuração para ${configData.groupId}:`, error);
      return false;
    } finally {
      this.performanceMonitor.recordExecutionTime('WelcomeConfigServiceV2.saveWelcomeConfig', BigInt(startTime));
    }
  }

  /**
   * 🔧 Atualizar mensagem de boas-vindas
   */
  async updateWelcomeMessage(groupId: string, message: string): Promise<boolean> {
    const startTime = Date.now();
    
    try {
      console.log(`🔧 [WelcomeConfigServiceV2] Atualizando mensagem de boas-vindas para ${groupId}`);
      
      const result = await WelcomeConfig.findOneAndUpdate(
        { groupId },
        { 
          $set: { 
            welcomeMessage: message,
            welcomeEnabled: true,
            updatedAt: new Date()
          }
        },
        { upsert: true, new: true }
      );

      if (result) {
        console.log(`✅ [WelcomeConfigServiceV2] Mensagem de boas-vindas atualizada para ${groupId}`);
        return true;
      } else {
        console.error(`❌ [WelcomeConfigServiceV2] Falha ao atualizar mensagem para ${groupId}`);
        return false;
      }
    } catch (error) {
      console.error(`❌ [WelcomeConfigServiceV2] Erro ao atualizar mensagem para ${groupId}:`, error);
      return false;
    } finally {
      this.performanceMonitor.recordExecutionTime('WelcomeConfigServiceV2.updateWelcomeMessage', BigInt(startTime));
    }
  }

  /**
   * 🔧 Atualizar mensagens de despedida
   */
  async updateGoodbyeMessages(groupId: string, messages: string[]): Promise<boolean> {
    const startTime = Date.now();
    
    try {
      console.log(`🔧 [WelcomeConfigServiceV2] Atualizando mensagens de despedida para ${groupId}`);
      
      const result = await WelcomeConfig.findOneAndUpdate(
        { groupId },
        { 
          $set: { 
            goodbyeMessages: messages,
            goodbyeEnabled: true,
            updatedAt: new Date()
          }
        },
        { upsert: true, new: true }
      );

      if (result) {
        console.log(`✅ [WelcomeConfigServiceV2] Mensagens de despedida atualizadas para ${groupId}`);
        return true;
      } else {
        console.error(`❌ [WelcomeConfigServiceV2] Falha ao atualizar mensagens de despedida para ${groupId}`);
        return false;
      }
    } catch (error) {
      console.error(`❌ [WelcomeConfigServiceV2] Erro ao atualizar mensagens de despedida para ${groupId}:`, error);
      return false;
    } finally {
      this.performanceMonitor.recordExecutionTime('WelcomeConfigServiceV2.updateGoodbyeMessages', BigInt(startTime));
    }
  }

  /**
   * 🔧 Ativar/desativar sistema de boas-vindas
   */
  async setWelcomeEnabled(groupId: string, enabled: boolean): Promise<boolean> {
    const startTime = Date.now();
    
    try {
      console.log(`🔧 [WelcomeConfigServiceV2] ${enabled ? 'Ativando' : 'Desativando'} sistema de boas-vindas para ${groupId}`);
      
      const result = await WelcomeConfig.findOneAndUpdate(
        { groupId },
        { 
          $set: { 
            welcomeEnabled: enabled,
            updatedAt: new Date()
          }
        },
        { upsert: true, new: true }
      );

      if (result) {
        console.log(`✅ [WelcomeConfigServiceV2] Sistema de boas-vindas ${enabled ? 'ativado' : 'desativado'} para ${groupId}`);
        return true;
      } else {
        console.error(`❌ [WelcomeConfigServiceV2] Falha ao ${enabled ? 'ativar' : 'desativar'} sistema para ${groupId}`);
        return false;
      }
    } catch (error) {
      console.error(`❌ [WelcomeConfigServiceV2] Erro ao ${enabled ? 'ativar' : 'desativar'} sistema para ${groupId}:`, error);
      return false;
    } finally {
      this.performanceMonitor.recordExecutionTime('WelcomeConfigServiceV2.setWelcomeEnabled', BigInt(startTime));
    }
  }

  /**
   * 🔧 Ativar/desativar sistema de despedidas
   */
  async setGoodbyeEnabled(groupId: string, enabled: boolean): Promise<boolean> {
    const startTime = Date.now();
    
    try {
      console.log(`🔧 [WelcomeConfigServiceV2] ${enabled ? 'Ativando' : 'Desativando'} sistema de despedidas para ${groupId}`);
      
      const result = await WelcomeConfig.findOneAndUpdate(
        { groupId },
        { 
          $set: { 
            goodbyeEnabled: enabled,
            updatedAt: new Date()
          }
        },
        { upsert: true, new: true }
      );

      if (result) {
        console.log(`✅ [WelcomeConfigServiceV2] Sistema de despedidas ${enabled ? 'ativado' : 'desativado'} para ${groupId}`);
        return true;
      } else {
        console.error(`❌ [WelcomeConfigServiceV2] Falha ao ${enabled ? 'ativar' : 'desativar'} sistema de despedidas para ${groupId}`);
        return false;
      }
    } catch (error) {
      console.error(`❌ [WelcomeConfigServiceV2] Erro ao ${enabled ? 'ativar' : 'desativar'} sistema de despedidas para ${groupId}:`, error);
      return false;
    } finally {
      this.performanceMonitor.recordExecutionTime('WelcomeConfigServiceV2.setGoodbyeEnabled', BigInt(startTime));
    }
  }

  /**
   * 📊 Incrementar estatísticas de boas-vindas
   */
  async incrementWelcomeStats(groupId: string): Promise<void> {
    try {
      await WelcomeConfig.findOneAndUpdate(
        { groupId },
        { 
          $inc: { 'stats.totalWelcomes': 1 },
          $set: { 'stats.lastWelcomeAt': new Date() }
        },
        { upsert: true }
      );
    } catch (error) {
      console.error(`❌ [WelcomeConfigServiceV2] Erro ao incrementar estatísticas de boas-vindas para ${groupId}:`, error);
    }
  }

  /**
   * 📊 Incrementar estatísticas de despedidas
   */
  async incrementGoodbyeStats(groupId: string): Promise<void> {
    try {
      await WelcomeConfig.findOneAndUpdate(
        { groupId },
        { 
          $inc: { 'stats.totalGoodbyes': 1 },
          $set: { 'stats.lastGoodbyeAt': new Date() }
        },
        { upsert: true }
      );
    } catch (error) {
      console.error(`❌ [WelcomeConfigServiceV2] Erro ao incrementar estatísticas de despedidas para ${groupId}:`, error);
    }
  }

  /**
   * 🗑️ Remover configuração de boas-vindas
   */
  async deleteWelcomeConfig(groupId: string): Promise<boolean> {
    const startTime = Date.now();
    
    try {
      console.log(`🗑️ [WelcomeConfigServiceV2] Removendo configuração para ${groupId}`);
      
      const result = await WelcomeConfig.deleteOne({ groupId });
      
      if (result.deletedCount > 0) {
        console.log(`✅ [WelcomeConfigServiceV2] Configuração removida para ${groupId}`);
        return true;
      } else {
        console.log(`⚠️ [WelcomeConfigServiceV2] Nenhuma configuração encontrada para remover em ${groupId}`);
        return false;
      }
    } catch (error) {
      console.error(`❌ [WelcomeConfigServiceV2] Erro ao remover configuração para ${groupId}:`, error);
      return false;
    } finally {
      this.performanceMonitor.recordExecutionTime('WelcomeConfigServiceV2.deleteWelcomeConfig', BigInt(startTime));
    }
  }

  /**
   * 📊 Obter estatísticas gerais
   */
  async getGeneralStats(): Promise<{
    totalConfigs: number;
    activeWelcomeConfigs: number;
    activeGoodbyeConfigs: number;
    totalWelcomes: number;
    totalGoodbyes: number;
  }> {
    try {
      const totalConfigs = await WelcomeConfig.countDocuments();
      const activeWelcomeConfigs = await WelcomeConfig.countDocuments({ welcomeEnabled: true });
      const activeGoodbyeConfigs = await WelcomeConfig.countDocuments({ goodbyeEnabled: true });
      
      const statsAggregation = await WelcomeConfig.aggregate([
        {
          $group: {
            _id: null,
            totalWelcomes: { $sum: '$stats.totalWelcomes' },
            totalGoodbyes: { $sum: '$stats.totalGoodbyes' }
          }
        }
      ]);

      const stats = statsAggregation[0] || { totalWelcomes: 0, totalGoodbyes: 0 };

      return {
        totalConfigs,
        activeWelcomeConfigs,
        activeGoodbyeConfigs,
        totalWelcomes: stats.totalWelcomes,
        totalGoodbyes: stats.totalGoodbyes
      };
    } catch (error) {
      console.error('❌ [WelcomeConfigServiceV2] Erro ao obter estatísticas gerais:', error);
      return {
        totalConfigs: 0,
        activeWelcomeConfigs: 0,
        activeGoodbyeConfigs: 0,
        totalWelcomes: 0,
        totalGoodbyes: 0
      };
    }
  }

  /**
   * 🔄 Resetar configuração para padrão
   */
  async resetToDefault(groupId: string): Promise<boolean> {
    const startTime = Date.now();
    
    try {
      console.log(`🔄 [WelcomeConfigServiceV2] Resetando configuração para padrão em ${groupId}`);
      
      const defaultConfig: WelcomeConfigData = {
        groupId,
        welcomeEnabled: true,
        welcomeMessage: '👋 Olá [@usr], BEM-VINDO AO [ndg]! 🎉[br]📝 Apresente-se para a família [ndg]:\n✨ Nome/apelido:\n🎂 Idade:\n🏡 Onde mora:\n🎯 O que mais curte:\n🌈 Sexualidade:\n💞 Relacionamento:\n📩 Privado: ON/OFF[br]📷 Não esqueça da foto com visualização normal![br]⚠️ Não esqueça de ler as regras! ⚠️',
        goodbyeEnabled: true,
        goodbyeMessages: [
          '👋 [@usr] saiu do grupo [ndg]! Até logo!',
          '😢 [@usr] nos deixou... Volte sempre!',
          '👋 Tchau [@usr]! Foi um prazer ter você aqui!'
        ],
        settings: {
          batchProcessing: true,
          batchDelay: 5000,
          maxBatchSize: 10,
          blacklistEnabled: false,
          blacklistUsers: [],
          cooldownEnabled: false,
          cooldownMinutes: 5
        }
      };

      return await this.saveWelcomeConfig(defaultConfig);
    } catch (error) {
      console.error(`❌ [WelcomeConfigServiceV2] Erro ao resetar configuração para ${groupId}:`, error);
      return false;
    } finally {
      this.performanceMonitor.recordExecutionTime('WelcomeConfigServiceV2.resetToDefault', BigInt(startTime));
    }
  }
}
