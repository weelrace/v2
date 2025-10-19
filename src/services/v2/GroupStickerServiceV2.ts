import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { OptimizedDataService } from '../OptimizedDataService';
import { GroupV2, GroupUnified, IGroupV2 } from '@/database/models/v2';

/**
 * 🎭 GROUP STICKER SERVICE V2
 * 
 * Serviço para gerenciar figuras personalizadas por grupo
 * Agora usando GroupV2 schema integrado.
 */

@injectable()
export class GroupStickerServiceV2 {
  constructor(
    @inject(TYPES.OptimizedDataService) private dbService: OptimizedDataService
  ) {}

  /**
   * 🎭 Salvar figura de remoção para o grupo
   */
  async saveRemoveSticker(groupId: string, stickerData: {
    stickerId: string;
    name: string;
    url?: string;
    addedBy: string;
  }): Promise<boolean> {
    try {
      console.log(`🎭 [GroupStickerServiceV2] Salvando sticker de remoção para grupo ${groupId}:`, stickerData);
      
      // ✅ NOVO: Salvar sticker de remoção em groups_unified (sistema principal)
      let group = await GroupUnified.findOneAndUpdate(
        { groupId },
        { 
          $push: { 
            'customStickers': {
              name: 'removeSticker',
              url: stickerData.stickerId
            },
            updatedAt: new Date()
          }
        },
        { upsert: true, new: true }
      );
      
      if (!group) {
        // Fallback: tentar em groups_v2
        group = await GroupV2.findOneAndUpdate(
          { groupId },
          { 
            $push: { 
              'customStickers': {
                name: 'removeSticker',
                url: stickerData.stickerId
              },
              updatedAt: new Date()
            }
          },
          { upsert: true, new: true }
        );
      }

      if (group) {
        console.log(`✅ [GroupStickerServiceV2] Sticker de remoção salvo para grupo ${groupId}`);
        console.log(`📊 [GroupStickerServiceV2] Grupo atualizado:`, {
          groupId: group.groupId,
          customStickersCount: group.customStickers?.length || 0
        });
        return true;
      }
      
      console.error(`❌ [GroupStickerServiceV2] Falha ao salvar - grupo não encontrado/criado para ${groupId}`);
      return false;
    } catch (error) {
      console.error('❌ [GroupStickerServiceV2] Erro ao salvar sticker de remoção:', error);
      return false;
    }
  }

  /**
   * 🎭 Salvar figura de banimento para o grupo
   */
  async saveBanSticker(groupId: string, stickerData: {
    stickerId: string;
    name: string;
    url?: string;
    addedBy: string;
  }): Promise<boolean> {
    try {
      console.log(`🎭 [GroupStickerServiceV2] Salvando sticker de banimento para grupo ${groupId}:`, stickerData);
      
      // ✅ NOVO: Salvar sticker de banimento em groups_unified (sistema principal)
      let group = await GroupUnified.findOneAndUpdate(
        { groupId },
        { 
          $push: { 
            'customStickers': {
              name: 'banSticker',
              url: stickerData.stickerId
            },
            updatedAt: new Date()
          }
        },
        { upsert: true, new: true }
      );
      
      if (!group) {
        // Fallback: tentar em groups_v2
        group = await GroupV2.findOneAndUpdate(
          { groupId },
          { 
            $push: { 
              'customStickers': {
                name: 'banSticker',
                url: stickerData.stickerId
              },
              updatedAt: new Date()
            }
          },
          { upsert: true, new: true }
        );
      }

      if (group) {
        console.log(`✅ [GroupStickerServiceV2] Sticker de banimento salvo para grupo ${groupId}`);
        console.log(`📊 [GroupStickerServiceV2] Grupo atualizado:`, {
          groupId: group.groupId,
          customStickersCount: group.customStickers?.length || 0
        });
        return true;
      }
      
      console.error(`❌ [GroupStickerServiceV2] Falha ao salvar - grupo não encontrado/criado para ${groupId}`);
      return false;
    } catch (error) {
      console.error('❌ [GroupStickerServiceV2] Erro ao salvar sticker de banimento:', error);
      return false;
    }
  }

  /**
   * 🎭 Salvar figura de mute para o grupo
   */
  async saveMuteSticker(groupId: string, stickerData: {
    stickerId: string;
    name: string;
    url?: string;
    addedBy: string;
  }): Promise<boolean> {
    try {
      // ✅ NOVO: Salvar sticker de mute em groups_unified (sistema principal)
      let group = await GroupUnified.findOneAndUpdate(
        { groupId },
        { 
          $push: { 
            'customStickers': {
              name: 'muteSticker',
              url: stickerData.stickerId
            },
            updatedAt: new Date()
          }
        },
        { upsert: true, new: true }
      );
      
      if (!group) {
        // Fallback: tentar em groups_v2
        group = await GroupV2.findOneAndUpdate(
          { groupId },
          { 
            $push: { 
              'customStickers': {
                name: 'muteSticker',
                url: stickerData.stickerId
              },
              updatedAt: new Date()
            }
          },
          { upsert: true, new: true }
        );
      }

      if (group) {
        console.log(`✅ [GroupStickerServiceV2] Sticker de mute salvo para grupo ${groupId}`);
        return true;
      }
      return false;
    } catch (error) {
      console.error('❌ [GroupStickerServiceV2] Erro ao salvar sticker de mute:', error);
      return false;
    }
  }

  /**
   * 🎭 Obter sticker de remoção do grupo
   */
  async getRemoveSticker(groupId: string): Promise<string | null> {
    try {
      // ✅ NOVO: Buscar grupo em groups_unified (sistema principal)
      let group = await GroupUnified.findOne({ groupId });
      
      if (!group) {
        // Fallback: buscar em groups_v2
        group = await GroupV2.findOne({ groupId });
      }
      
      return group?.customStickers?.find(s => s.name === 'removeSticker')?.url || null;
    } catch (error) {
      console.error('❌ [GroupStickerServiceV2] Erro ao obter sticker de remoção:', error);
      return null;
    }
  }

  /**
   * 🎭 Obter sticker de banimento do grupo
   */
  async getBanSticker(groupId: string): Promise<string | null> {
    try {
      // ✅ NOVO: Buscar grupo em groups_unified (sistema principal)
      let group = await GroupUnified.findOne({ groupId });
      
      if (!group) {
        // Fallback: buscar em groups_v2
        group = await GroupV2.findOne({ groupId });
      }
      
      return group?.customStickers?.find(s => s.name === 'banSticker')?.url || null;
    } catch (error) {
      console.error('❌ [GroupStickerServiceV2] Erro ao obter sticker de banimento:', error);
      return null;
    }
  }

  /**
   * 🎭 Obter sticker de mute do grupo
   */
  async getMuteSticker(groupId: string): Promise<string | null> {
    try {
      // ✅ NOVO: Buscar grupo em groups_unified (sistema principal)
      let group = await GroupUnified.findOne({ groupId });
      
      if (!group) {
        // Fallback: buscar em groups_v2
        group = await GroupV2.findOne({ groupId });
      }
      
      return group?.customStickers?.find(s => s.name === 'muteSticker')?.url || null;
    } catch (error) {
      console.error('❌ [GroupStickerServiceV2] Erro ao obter sticker de mute:', error);
      return null;
    }
  }

  /**
   * 🎭 Obter todos os stickers personalizados do grupo
   */
  async getAllCustomStickers(groupId: string): Promise<{
    removeSticker: string | null;
    banSticker: string | null;
    muteSticker: string | null;
  }> {
    try {
      // ✅ NOVO: Buscar grupo em groups_unified (sistema principal)
      let group = await GroupUnified.findOne({ groupId });
      
      if (!group) {
        // Fallback: buscar em groups_v2
        group = await GroupV2.findOne({ groupId });
      }
      
      if (!group || !group.customStickers) {
        return {
          removeSticker: null,
          banSticker: null,
          muteSticker: null
        };
      }

      return {
        removeSticker: group.customStickers?.find(s => s.name === 'removeSticker')?.url || null,
        banSticker: group.customStickers?.find(s => s.name === 'banSticker')?.url || null,
        muteSticker: group.customStickers?.find(s => s.name === 'muteSticker')?.url || null
      };
    } catch (error) {
      console.error('❌ [GroupStickerServiceV2] Erro ao obter todos os stickers:', error);
      return {
        removeSticker: null,
        banSticker: null,
        muteSticker: null
      };
    }
  }

  /**
   * 🎭 Remover sticker personalizado
   */
  async removeCustomSticker(groupId: string, stickerType: 'remove' | 'ban' | 'mute'): Promise<boolean> {
    try {
      const updateField = `customStickers.${stickerType}Sticker`;
      
      // ✅ NOVO: Remover sticker em groups_unified (sistema principal)
      let group = await GroupUnified.findOneAndUpdate(
        { groupId },
        { 
          $unset: { [updateField]: "" },
          $set: { updatedAt: new Date() }
        },
        { new: true }
      );
      
      if (!group) {
        // Fallback: tentar em groups_v2
        group = await GroupV2.findOneAndUpdate(
          { groupId },
          { 
            $unset: { [updateField]: "" },
            $set: { updatedAt: new Date() }
          },
          { new: true }
        );
      }

      if (group) {
        console.log(`✅ [GroupStickerServiceV2] Sticker ${stickerType} removido do grupo ${groupId}`);
        return true;
      }
      return false;
    } catch (error) {
      console.error(`❌ [GroupStickerServiceV2] Erro ao remover sticker ${stickerType}:`, error);
      return false;
    }
  }

  /**
   * 🎭 Listar grupos com stickers personalizados
   */
  async getGroupsWithCustomStickers(): Promise<Array<{
    groupId: string;
    groupName: string;
    stickers: {
      removeSticker: string | null;
      banSticker: string | null;
      muteSticker: string | null;
    };
  }>> {
    try {
      // ✅ NOVO: Buscar grupos com stickers em groups_unified (sistema principal)
      let groups = await GroupUnified.find({
        $or: [
          { 'customStickers.name': 'removeSticker' },
          { 'customStickers.name': 'banSticker' },
          { 'customStickers.name': 'muteSticker' }
        ]
      });
      
      // Se não encontrar grupos no unified, buscar no V2 como fallback
      if (groups.length === 0) {
        console.log('⚠️ [GroupStickerServiceV2] Nenhum grupo encontrado no unified, buscando em groups_v2...');
        groups = await GroupV2.find({
            $or: [
              { 'customStickers.name': 'removeSticker' },
              { 'customStickers.name': 'banSticker' },
              { 'customStickers.name': 'muteSticker' }
            ]
        });
      }

      return groups.map(group => ({
        groupId: group.groupId,
        groupName: group.name,
        stickers: {
          removeSticker: group.customStickers?.find(s => s.name === 'removeSticker')?.url || null,
          banSticker: group.customStickers?.find(s => s.name === 'banSticker')?.url || null,
          muteSticker: group.customStickers?.find(s => s.name === 'muteSticker')?.url || null
        }
      }));
    } catch (error) {
      console.error('❌ [GroupStickerServiceV2] Erro ao listar grupos com stickers:', error);
      return [];
    }
  }

  /**
   * 🎭 Remover sticker de banimento (alias para removeCustomSticker)
   */
  async removeBanSticker(groupId: string): Promise<boolean> {
    return this.removeCustomSticker(groupId, 'ban');
  }

  /**
   * 🎭 Remover sticker de remoção (alias para removeCustomSticker)
   */
  async removeRemoveSticker(groupId: string): Promise<boolean> {
    return this.removeCustomSticker(groupId, 'remove');
  }
}
