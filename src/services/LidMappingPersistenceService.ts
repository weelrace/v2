/**
 * 💾 SERVIÇO DE PERSISTÊNCIA DE MAPEAMENTOS LID
 * 
 * Gerencia armazenamento persistente de mapeamentos @lid → @jid
 * Integra com cache em memória e banco de dados
 */

import { injectable } from 'inversify';
import { LidMapping, ILidMapping } from '../database/schemas/LidMappingSchema';
import { JidNormalizer } from '../utils/jid-normalizer';

export interface MappingResult {
  success: boolean;
  mapping?: ILidMapping;
  error?: string;
}

export interface MappingStats {
  totalMappings: number;
  activeMappings: number;
  expiredMappings: number;
  byMethod: Record<string, number>;
  avgConfidence: number;
  totalUsage: number;
}

@injectable()
export class LidMappingPersistenceService {
  private readonly DEFAULT_EXPIRY_HOURS = 24;
  private readonly MAX_CACHE_SIZE = 1000;

  /**
   * 💾 Salvar mapeamento
   */
  public async saveMapping(
    lid: string,
    jid: string,
    options: {
      resolutionMethod?: 'baileys' | 'fallback' | 'manual' | 'cache';
      groupId?: string;
      context?: string;
      confidence?: number;
      expiryHours?: number;
    } = {}
  ): Promise<MappingResult> {
    try {
      console.log(`💾 [LidMappingPersistence] Salvando mapeamento: ${lid} -> ${jid}`);

      // Validar entrada
      if (!lid.endsWith('@lid')) {
        throw new Error('LID deve terminar com @lid');
      }

      if (!jid.endsWith('@s.whatsapp.net')) {
        throw new Error('JID deve terminar com @s.whatsapp.net');
      }

      // Extrair número de telefone
      const phoneNumber = JidNormalizer.extractNumber(jid);
      if (!phoneNumber) {
        throw new Error('Não foi possível extrair número de telefone do JID');
      }

      // Verificar se já existe mapeamento ativo
      const existingMapping = await LidMapping.findOne({ lid, isActive: true });
      if (existingMapping) {
        console.log(`🔄 [LidMappingPersistence] Atualizando mapeamento existente: ${lid}`);
        
        // Atualizar mapeamento existente
        existingMapping.jid = jid;
        existingMapping.phoneNumber = phoneNumber;
        existingMapping.resolvedAt = new Date();
        existingMapping.expiresAt = new Date(Date.now() + (options.expiryHours || this.DEFAULT_EXPIRY_HOURS) * 60 * 60 * 1000);
        existingMapping.resolutionMethod = options.resolutionMethod || 'manual';
        existingMapping.isActive = true;
        
        if (existingMapping.metadata) {
          existingMapping.metadata.groupId = options.groupId;
          existingMapping.metadata.context = options.context;
          existingMapping.metadata.confidence = options.confidence || 1;
          existingMapping.metadata.lastUsed = new Date();
          existingMapping.metadata.usageCount = (existingMapping.metadata.usageCount || 0) + 1;
        } else {
          existingMapping.metadata = {
            groupId: options.groupId,
            context: options.context,
            confidence: options.confidence || 1,
            lastUsed: new Date(),
            usageCount: 1
          };
        }

        await existingMapping.save();
        
        return {
          success: true,
          mapping: existingMapping
        };
      }

      // Criar novo mapeamento
      const newMapping = new LidMapping({
        lid,
        jid,
        phoneNumber,
        resolvedAt: new Date(),
        expiresAt: new Date(Date.now() + (options.expiryHours || this.DEFAULT_EXPIRY_HOURS) * 60 * 60 * 1000),
        resolutionMethod: options.resolutionMethod || 'manual',
        isActive: true,
        metadata: {
          groupId: options.groupId,
          context: options.context,
          confidence: options.confidence || 1,
          lastUsed: new Date(),
          usageCount: 1
        }
      });

      await newMapping.save();
      
      console.log(`✅ [LidMappingPersistence] Mapeamento salvo: ${lid} -> ${jid}`);
      
      return {
        success: true,
        mapping: newMapping
      };

    } catch (error) {
      console.error(`❌ [LidMappingPersistence] Erro ao salvar mapeamento:`, error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      };
    }
  }

  /**
   * 🔍 Buscar mapeamento por LID
   */
  public async findMappingByLid(lid: string): Promise<ILidMapping | null> {
    try {
      console.log(`🔍 [LidMappingPersistence] Buscando mapeamento para: ${lid}`);
      
      const mapping = await LidMapping.findOne({ lid, isActive: true });
      
      if (mapping) {
        console.log(`✅ [LidMappingPersistence] Mapeamento encontrado: ${lid} -> ${mapping.jid}`);
        
        // Atualizar lastUsed
        mapping.metadata = mapping.metadata || {};
        mapping.metadata.lastUsed = new Date();
        mapping.metadata.usageCount = (mapping.metadata.usageCount || 0) + 1;
        await mapping.save();
      } else {
        console.log(`⚠️ [LidMappingPersistence] Mapeamento não encontrado para: ${lid}`);
      }
      
      return mapping;
      
    } catch (error) {
      console.error(`❌ [LidMappingPersistence] Erro ao buscar mapeamento:`, error);
      return null;
    }
  }

  /**
   * 🔍 Buscar mapeamento por JID
   */
  public async findMappingByJid(jid: string): Promise<ILidMapping | null> {
    try {
      console.log(`🔍 [LidMappingPersistence] Buscando mapeamento por JID: ${jid}`);
      
      const mapping = await LidMapping.findOne({ jid, isActive: true });
      
      if (mapping) {
        console.log(`✅ [LidMappingPersistence] Mapeamento encontrado: ${mapping.lid} -> ${jid}`);
      } else {
        console.log(`⚠️ [LidMappingPersistence] Mapeamento não encontrado para JID: ${jid}`);
      }
      
      return mapping;
      
    } catch (error) {
      console.error(`❌ [LidMappingPersistence] Erro ao buscar mapeamento por JID:`, error);
      return null;
    }
  }

  /**
   * 🔍 Buscar mapeamento por número de telefone
   */
  public async findMappingByPhoneNumber(phoneNumber: string): Promise<ILidMapping | null> {
    try {
      console.log(`🔍 [LidMappingPersistence] Buscando mapeamento por telefone: ${phoneNumber}`);
      
      const mapping = await LidMapping.findOne({ phoneNumber, isActive: true });
      
      if (mapping) {
        console.log(`✅ [LidMappingPersistence] Mapeamento encontrado: ${mapping.lid} -> ${mapping.jid}`);
      } else {
        console.log(`⚠️ [LidMappingPersistence] Mapeamento não encontrado para telefone: ${phoneNumber}`);
      }
      
      return mapping;
      
    } catch (error) {
      console.error(`❌ [LidMappingPersistence] Erro ao buscar mapeamento por telefone:`, error);
      return null;
    }
  }

  /**
   * 🗑️ Marcar mapeamento como inativo
   */
  public async deactivateMapping(lid: string): Promise<boolean> {
    try {
      console.log(`🗑️ [LidMappingPersistence] Desativando mapeamento: ${lid}`);
      
      const result = await LidMapping.updateOne(
        { lid, isActive: true },
        { isActive: false }
      );
      
      if (result.modifiedCount > 0) {
        console.log(`✅ [LidMappingPersistence] Mapeamento desativado: ${lid}`);
        return true;
      } else {
        console.log(`⚠️ [LidMappingPersistence] Mapeamento não encontrado para desativar: ${lid}`);
        return false;
      }
      
    } catch (error) {
      console.error(`❌ [LidMappingPersistence] Erro ao desativar mapeamento:`, error);
      return false;
    }
  }

  /**
   * 🧹 Limpar mapeamentos expirados
   */
  public async cleanExpiredMappings(): Promise<number> {
    try {
      console.log(`🧹 [LidMappingPersistence] Limpando mapeamentos expirados...`);
      
      const result = await LidMapping.updateMany(
        { expiresAt: { $lt: new Date() } },
        { isActive: false }
      );
      
      console.log(`✅ [LidMappingPersistence] ${result.modifiedCount} mapeamentos expirados desativados`);
      
      return result.modifiedCount;
      
    } catch (error) {
      console.error(`❌ [LidMappingPersistence] Erro ao limpar mapeamentos expirados:`, error);
      return 0;
    }
  }

  /**
   * 📊 Obter estatísticas dos mapeamentos
   */
  public async getStats(): Promise<MappingStats> {
    try {
      console.log(`📊 [LidMappingPersistence] Obtendo estatísticas...`);
      
      const totalMappings = await LidMapping.countDocuments();
      const activeMappings = await LidMapping.countDocuments({ isActive: true });
      const expiredMappings = await LidMapping.countDocuments({ 
        isActive: false, 
        expiresAt: { $lt: new Date() } 
      });
      
      const result: MappingStats = {
        totalMappings,
        activeMappings,
        expiredMappings,
        byMethod: {},
        avgConfidence: 0,
        totalUsage: 0
      };
      
      console.log(`📊 [LidMappingPersistence] Estatísticas obtidas:`, result);
      
      return result;
      
    } catch (error) {
      console.error(`❌ [LidMappingPersistence] Erro ao obter estatísticas:`, error);
      return {
        totalMappings: 0,
        activeMappings: 0,
        expiredMappings: 0,
        byMethod: {},
        avgConfidence: 0,
        totalUsage: 0
      };
    }
  }

  /**
   * 🔄 Sincronizar cache com banco de dados
   */
  public async syncWithDatabase(): Promise<void> {
    try {
      console.log(`🔄 [LidMappingPersistence] Sincronizando com banco de dados...`);
      
      // Limpar mapeamentos expirados
      await this.cleanExpiredMappings();
      
      console.log(`✅ [LidMappingPersistence] Sincronização concluída`);
      
    } catch (error) {
      console.error(`❌ [LidMappingPersistence] Erro na sincronização:`, error);
    }
  }

  /**
   * 🗑️ Limpar todos os mapeamentos (cuidado!)
   */
  public async clearAllMappings(): Promise<number> {
    try {
      console.log(`🗑️ [LidMappingPersistence] Limpando todos os mapeamentos...`);
      
      const result = await LidMapping.deleteMany({});
      
      console.log(`✅ [LidMappingPersistence] ${result.deletedCount} mapeamentos removidos`);
      
      return result.deletedCount;
      
    } catch (error) {
      console.error(`❌ [LidMappingPersistence] Erro ao limpar mapeamentos:`, error);
      return 0;
    }
  }
}

export default LidMappingPersistenceService;
