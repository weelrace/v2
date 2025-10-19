import { injectable, inject } from 'inversify';
import { FilterQuery } from 'mongoose';
import { TYPES } from '@/config/container-v2';
import { OptimizedDataService } from '../OptimizedDataService';
import { MemberV2, IMemberV2, DEFAULT_CONFIGS, ValidationHelpers, FormatHelpers } from '@/database/models/v2';
import { ErrorLogger } from '@/utils/error-logger.util';

/**
 * 👤 MEMBER SERVICE V2 - MONGODB ATLAS
 * 
 * Serviço especializado para gerenciar membros/contatos no MongoDB Atlas.
 * Segue as especificações de refatoração com collections organizadas.
 */

@injectable()
export class MemberServiceV2 {
  constructor(
    @inject(TYPES.OptimizedDataService) private dbService: OptimizedDataService
  ) {}

  /**
   * 🔍 Busca membro por ID
   */
  async getMember(memberId: string, groupId?: string): Promise<IMemberV2 | null> {
    try {
      if (!ValidationHelpers.isValidJID(memberId)) {
        throw new Error('ID do membro inválido');
      }

      const member = await MemberV2.findOne({ id: memberId }).lean();
      return member as unknown as IMemberV2 | null;
    } catch (error) {
      ErrorLogger.error(`Erro ao buscar membro ${memberId}:`, error);
      return null;
    }
  }

  /**
   * 🔍 Busca membro por número
   */
  async getMemberByNumber(number: string): Promise<IMemberV2 | null> {
    try {
      const member = await MemberV2.findOne({ number }).lean();
      return member as unknown as IMemberV2 | null;
    } catch (error) {
      ErrorLogger.error(`Erro ao buscar membro por número ${number}:`, error);
      return null;
    }
  }

  /**
   * 👤 Cria ou atualiza um membro
   */
  async createOrUpdateMember(memberData: Partial<IMemberV2>): Promise<IMemberV2 | null> {
    try {
      if (!memberData.id) {
        throw new Error('ID do membro é obrigatório');
      }

      console.log(`🔄 [MemberServiceV2] Criando/atualizando membro ${memberData.id}`);
      console.log(`🔄 [MemberServiceV2] Dados recebidos:`, {
        id: memberData.id,
        profilePicUrl: memberData.profilePicUrl,
        hasRawProfile: !!memberData.raw?.profile,
        profileBio: memberData.raw?.profile?.bio,
        profileImagePath: memberData.raw?.profile?.imagePath,
        profileHasImage: memberData.raw?.profile?.hasImage
      });

      const existingMember = await this.getMember(memberData.id);
      
      if (existingMember) {
        console.log(`🔄 [MemberServiceV2] Membro existente encontrado, fazendo merge`);
        
        // Preparar dados de atualização com merge adequado do campo raw
        const updateData: any = {
          ...memberData,
          updatedAt: new Date()
        };

        // Fazer merge do campo raw.profile ao invés de sobrescrever
        if (memberData.raw?.profile && existingMember.raw?.profile) {
          updateData.raw = {
            ...existingMember.raw,
            profile: {
              ...existingMember.raw.profile,
              ...memberData.raw.profile,
              updatedAt: new Date()
            }
          };
          console.log(`🔄 [MemberServiceV2] Merge de perfil realizado`);
        } else if (memberData.raw) {
          // Se não existe perfil anterior, usar o novo raw completo
          updateData.raw = memberData.raw;
          console.log(`🔄 [MemberServiceV2] Novo perfil criado`);
        }

        console.log(`🔄 [MemberServiceV2] Dados para atualização:`, {
          profilePicUrl: updateData.profilePicUrl,
          hasRawProfile: !!updateData.raw?.profile,
          profileBio: updateData.raw?.profile?.bio,
          profileImagePath: updateData.raw?.profile?.imagePath
        });

        // Atualizar membro existente
        const updatedMember = await MemberV2.findByIdAndUpdate(
          existingMember._id,
          updateData,
          { new: true, runValidators: true }
        );
        
        if (updatedMember) {
          console.log(`✅ [MemberServiceV2] Membro ${memberData.id} atualizado com sucesso`);
          console.log(`✅ [MemberServiceV2] Perfil salvo:`, {
            profilePicUrl: updatedMember.profilePicUrl,
            bio: updatedMember.raw?.profile?.bio,
            imagePath: updatedMember.raw?.profile?.imagePath,
            hasImage: updatedMember.raw?.profile?.hasImage
          });
          return updatedMember;
        }
      } else {
        // Criar novo membro
        return await this.createMember({
          id: memberData.id,
          number: memberData.number || memberData.id.split('@')[0],
          pushName: memberData.pushName,
          isBot: memberData.isBot || false,
          lastSeen: memberData.lastSeen,
          profilePicUrl: memberData.profilePicUrl,
          raw: memberData.raw
        });
      }
      
      return null;
    } catch (error) {
      console.error('[MemberServiceV2] Erro ao criar/atualizar membro:', error);
      return null;
    }
  }

  /**
   * 📝 Cria novo membro
   */
  async createMember(memberData: {
    id: string;
    number: string;
    pushName?: string;
    isBot?: boolean;
    lastSeen?: Date;
    profilePicUrl?: string;
    raw?: any;
    isOwner?: boolean;
    isGlobalAdmin?: boolean;
    isBlocked?: boolean;
    isVerified?: boolean;
  }): Promise<IMemberV2 | null> {
    try {
      if (!ValidationHelpers.isValidJID(memberData.id)) {
        throw new Error('ID do membro inválido');
      }

      // Verificar se já existe
      const existingMember = await this.getMember(memberData.id);
      if (existingMember) {
        return existingMember;
      }

      const newMember = new MemberV2({
        ...DEFAULT_CONFIGS.MEMBER,
        ...memberData,
        migratedAt: new Date(),
        migrationSource: 'manual',
        isActive: true,
        totalMessages: 0,
        totalCommands: 0,
        totalGroups: 0,
        lastActivity: new Date()
      });

      const savedMember = await newMember.save();
      ErrorLogger.info(`Membro criado: ${memberData.pushName || memberData.number} (${memberData.id})`);
      
      return savedMember;
    } catch (error) {
      ErrorLogger.error(`Erro ao criar membro ${memberData.id}:`, error);
      return null;
    }
  }

  /**
   * 🔄 Atualiza membro
   */
  async updateMember(memberId: string, updateData: Partial<IMemberV2>): Promise<boolean> {
    try {
      if (!ValidationHelpers.isValidJID(memberId)) {
        throw new Error('ID do membro inválido');
      }

      const result = await MemberV2.updateOne(
        { id: memberId },
        { 
          $set: { 
            ...updateData,
            lastActivity: new Date()
          } 
        }
      );

      return result.modifiedCount > 0;
    } catch (error) {
      ErrorLogger.error(`Erro ao atualizar membro ${memberId}:`, error);
      return false;
    }
  }

  /**
   * 📝 Atualiza nome do membro
   */
  async updatePushName(memberId: string, pushName: string): Promise<boolean> {
    try {
      return await this.updateMember(memberId, { pushName });
    } catch (error) {
      ErrorLogger.error(`Erro ao atualizar nome do membro ${memberId}:`, error);
      return false;
    }
  }

  /**
   * 📷 Atualiza foto de perfil
   */
  async updateProfilePic(memberId: string, profilePicUrl: string): Promise<boolean> {
    try {
      return await this.updateMember(memberId, { profilePicUrl });
    } catch (error) {
      ErrorLogger.error(`Erro ao atualizar foto do membro ${memberId}:`, error);
      return false;
    }
  }

  /**
   * 👑 Define como administrador global
   */
  async setAsGlobalAdmin(memberId: string): Promise<boolean> {
    try {
      return await this.updateMember(memberId, { isGlobalAdmin: true });
    } catch (error) {
      ErrorLogger.error(`Erro ao definir membro como admin global ${memberId}:`, error);
      return false;
    }
  }

  /**
   * 👤 Remove como administrador global
   */
  async removeAsGlobalAdmin(memberId: string): Promise<boolean> {
    try {
      return await this.updateMember(memberId, { isGlobalAdmin: false });
    } catch (error) {
      ErrorLogger.error(`Erro ao remover membro como admin global ${memberId}:`, error);
      return false;
    }
  }

  /**
   * 🚫 Bloqueia membro
   */
  async blockMember(memberId: string): Promise<boolean> {
    try {
      return await this.updateMember(memberId, { isBlocked: true });
    } catch (error) {
      ErrorLogger.error(`Erro ao bloquear membro ${memberId}:`, error);
      return false;
    }
  }

  /**
   * ✅ Desbloqueia membro
   */
  async unblockMember(memberId: string): Promise<boolean> {
    try {
      return await this.updateMember(memberId, { isBlocked: false });
    } catch (error) {
      ErrorLogger.error(`Erro ao desbloquear membro ${memberId}:`, error);
      return false;
    }
  }

  /**
   * ✅ Verifica membro
   */
  async verifyMember(memberId: string): Promise<boolean> {
    try {
      return await this.updateMember(memberId, { isVerified: true });
    } catch (error) {
      ErrorLogger.error(`Erro ao verificar membro ${memberId}:`, error);
      return false;
    }
  }

  /**
   * ❌ Remove verificação do membro
   */
  async unverifyMember(memberId: string): Promise<boolean> {
    try {
      return await this.updateMember(memberId, { isVerified: false });
    } catch (error) {
      ErrorLogger.error(`Erro ao remover verificação do membro ${memberId}:`, error);
      return false;
    }
  }

  /**
   * 📊 Incrementa contador de mensagens
   */
  async incrementMessages(memberId: string): Promise<boolean> {
    try {
      const result = await MemberV2.updateOne(
        { id: memberId },
        { 
          $inc: { totalMessages: 1 },
          $set: { lastActivity: new Date() }
        }
      );

      return result.modifiedCount > 0;
    } catch (error) {
      ErrorLogger.error(`Erro ao incrementar mensagens do membro ${memberId}:`, error);
      return false;
    }
  }

  /**
   * 📊 Incrementa contador de comandos
   */
  async incrementCommands(memberId: string): Promise<boolean> {
    try {
      const result = await MemberV2.updateOne(
        { id: memberId },
        { 
          $inc: { totalCommands: 1 },
          $set: { lastActivity: new Date() }
        }
      );

      return result.modifiedCount > 0;
    } catch (error) {
      ErrorLogger.error(`Erro ao incrementar comandos do membro ${memberId}:`, error);
      return false;
    }
  }

  /**
   * 👥 Incrementa contador de grupos
   */
  async incrementGroups(memberId: string): Promise<boolean> {
    try {
      const result = await MemberV2.updateOne(
        { id: memberId },
        { 
          $inc: { totalGroups: 1 },
          $set: { lastActivity: new Date() }
        }
      );

      return result.modifiedCount > 0;
    } catch (error) {
      ErrorLogger.error(`Erro ao incrementar grupos do membro ${memberId}:`, error);
      return false;
    }
  }

  /**
   * 👥 Decrementa contador de grupos
   */
  async decrementGroups(memberId: string): Promise<boolean> {
    try {
      const result = await MemberV2.updateOne(
        { id: memberId },
        { 
          $inc: { totalGroups: -1 },
          $set: { lastActivity: new Date() }
        }
      );

      return result.modifiedCount > 0;
    } catch (error) {
      ErrorLogger.error(`Erro ao decrementar grupos do membro ${memberId}:`, error);
      return false;
    }
  }

  /**
   * 👁️ Atualiza última vez visto
   */
  async updateLastSeen(memberId: string): Promise<boolean> {
    try {
      return await this.updateMember(memberId, { 
        lastSeen: new Date(),
        lastActivity: new Date()
      });
    } catch (error) {
      ErrorLogger.error(`Erro ao atualizar última vez visto do membro ${memberId}:`, error);
      return false;
    }
  }

  /**
   * ⚙️ Atualiza preferências do membro
   */
  async updatePreferences(memberId: string, preferences: Partial<IMemberV2['preferences']>): Promise<boolean> {
    try {
      const member = await this.getMember(memberId);
      if (!member) {
        throw new Error('Membro não encontrado');
      }

      const updatedPreferences = { ...member.preferences, ...preferences };
      return await this.updateMember(memberId, { preferences: updatedPreferences });
    } catch (error) {
      ErrorLogger.error(`Erro ao atualizar preferências do membro ${memberId}:`, error);
      return false;
    }
  }

  /**
   * 🔍 Busca membros por critério
   */
  async findMembers(criteria: FilterQuery<IMemberV2>): Promise<IMemberV2[]> {
    try {
      const members = await MemberV2.find(criteria).lean();
      return members as any;
    } catch (error) {
      ErrorLogger.error('Erro ao buscar membros por critério:', error);
      return [];
    }
  }

  /**
   * 📊 Busca membros ativos
   */
  async getActiveMembers(): Promise<IMemberV2[]> {
    try {
      return await this.findMembers({ isActive: true });
    } catch (error) {
      ErrorLogger.error('Erro ao buscar membros ativos:', error);
      return [];
    }
  }

  /**
   * 🤖 Busca bots
   */
  async getBots(): Promise<IMemberV2[]> {
    try {
      return await this.findMembers({ isBot: true, isActive: true });
    } catch (error) {
      ErrorLogger.error('Erro ao buscar bots:', error);
      return [];
    }
  }

  /**
   * 👑 Busca administradores
   */
  async getAdmins(): Promise<IMemberV2[]> {
    try {
      return await this.findMembers({ 
        $or: [{ isOwner: true }, { isGlobalAdmin: true }],
        isActive: true 
      });
    } catch (error) {
      ErrorLogger.error('Erro ao buscar administradores:', error);
      return [];
    }
  }

  /**
   * 🚫 Busca membros bloqueados
   */
  async getBlockedMembers(): Promise<IMemberV2[]> {
    try {
      return await this.findMembers({ isBlocked: true, isActive: true });
    } catch (error) {
      ErrorLogger.error('Erro ao buscar membros bloqueados:', error);
      return [];
    }
  }

  /**
   * ✅ Busca membros verificados
   */
  async getVerifiedMembers(): Promise<IMemberV2[]> {
    try {
      return await this.findMembers({ isVerified: true, isActive: true });
    } catch (error) {
      ErrorLogger.error('Erro ao buscar membros verificados:', error);
      return [];
    }
  }

  /**
   * 🔍 Busca membros por nome
   */
  async searchMembersByName(name: string): Promise<IMemberV2[]> {
    try {
      return await this.findMembers({ 
        pushName: { $regex: name, $options: 'i' },
        isActive: true 
      });
    } catch (error) {
      ErrorLogger.error(`Erro ao buscar membros por nome ${name}:`, error);
      return [];
    }
  }

  /**
   * 🔍 Busca membros por número parcial
   */
  async searchMembersByNumber(partialNumber: string): Promise<IMemberV2[]> {
    try {
      return await this.findMembers({ 
        number: { $regex: partialNumber, $options: 'i' },
        isActive: true 
      });
    } catch (error) {
      ErrorLogger.error(`Erro ao buscar membros por número ${partialNumber}:`, error);
      return [];
    }
  }

  /**
   * 📊 Conta total de membros
   */
  async countMembers(): Promise<number> {
    try {
      return await MemberV2.countDocuments();
    } catch (error) {
      ErrorLogger.error('Erro ao contar membros:', error);
      return 0;
    }
  }

  /**
   * 📊 Conta membros ativos
   */
  async countActiveMembers(): Promise<number> {
    try {
      return await MemberV2.countDocuments({ isActive: true });
    } catch (error) {
      ErrorLogger.error('Erro ao contar membros ativos:', error);
      return 0;
    }
  }

  /**
   * 📊 Conta bots
   */
  async countBots(): Promise<number> {
    try {
      return await MemberV2.countDocuments({ isBot: true, isActive: true });
    } catch (error) {
      ErrorLogger.error('Erro ao contar bots:', error);
      return 0;
    }
  }

  /**
   * 📊 Conta administradores
   */
  async countAdmins(): Promise<number> {
    try {
      return await MemberV2.countDocuments({ 
        $or: [{ isOwner: true }, { isGlobalAdmin: true }],
        isActive: true 
      });
    } catch (error) {
      ErrorLogger.error('Erro ao contar administradores:', error);
      return 0;
    }
  }

  /**
   * 🗑️ Remove membro
   */
  async removeMember(memberId: string): Promise<boolean> {
    try {
      if (!ValidationHelpers.isValidJID(memberId)) {
        throw new Error('ID do membro inválido');
      }

      const result = await MemberV2.deleteOne({ id: memberId });
      
      if (result.deletedCount > 0) {
        ErrorLogger.info(`Membro removido: ${memberId}`);
        return true;
      }
      
      return false;
    } catch (error) {
      ErrorLogger.error(`Erro ao remover membro ${memberId}:`, error);
      return false;
    }
  }

  /**
   * 🔄 Desativa membro
   */
  async deactivateMember(memberId: string): Promise<boolean> {
    try {
      return await this.updateMember(memberId, { isActive: false });
    } catch (error) {
      ErrorLogger.error(`Erro ao desativar membro ${memberId}:`, error);
      return false;
    }
  }

  /**
   * ✅ Ativa membro
   */
  async activateMember(memberId: string): Promise<boolean> {
    try {
      return await this.updateMember(memberId, { isActive: true });
    } catch (error) {
      ErrorLogger.error(`Erro ao ativar membro ${memberId}:`, error);
      return false;
    }
  }

  /**
   * 📊 Obtém estatísticas do membro
   */
  async getMemberStats(memberId: string): Promise<any> {
    try {
      const member = await this.getMember(memberId);
      if (!member) {
        return null;
      }

      return {
        id: member.id,
        number: member.number,
        pushName: member.pushName,
        isBot: member.isBot,
        isOwner: member.isOwner,
        isGlobalAdmin: member.isGlobalAdmin,
        isBlocked: member.isBlocked,
        isVerified: member.isVerified,
        totalMessages: member.totalMessages,
        totalCommands: member.totalCommands,
        totalGroups: member.totalGroups,
        lastSeen: member.lastSeen,
        lastActivity: member.lastActivity,
        preferences: member.preferences,
        isActive: member.isActive,
        createdAt: member.createdAt,
        updatedAt: member.updatedAt
      };
    } catch (error) {
      ErrorLogger.error(`Erro ao obter estatísticas do membro ${memberId}:`, error);
      return null;
    }
  }

  /**
   * 📊 Obtém estatísticas gerais
   */
  async getGeneralStats(): Promise<any> {
    try {
      const stats = await MemberV2.aggregate([
        {
          $group: {
            _id: null,
            totalMembers: { $sum: 1 },
            activeMembers: { $sum: { $cond: ['$isActive', 1, 0] } },
            bots: { $sum: { $cond: ['$isBot', 1, 0] } },
            owners: { $sum: { $cond: ['$isOwner', 1, 0] } },
            globalAdmins: { $sum: { $cond: ['$isGlobalAdmin', 1, 0] } },
            blockedMembers: { $sum: { $cond: ['$isBlocked', 1, 0] } },
            verifiedMembers: { $sum: { $cond: ['$isVerified', 1, 0] } },
            totalMessages: { $sum: '$totalMessages' },
            totalCommands: { $sum: '$totalCommands' },
            totalGroups: { $sum: '$totalGroups' }
          }
        }
      ]);

      return stats[0] || {
        totalMembers: 0,
        activeMembers: 0,
        bots: 0,
        owners: 0,
        globalAdmins: 0,
        blockedMembers: 0,
        verifiedMembers: 0,
        totalMessages: 0,
        totalCommands: 0,
        totalGroups: 0
      };
    } catch (error) {
      ErrorLogger.error('Erro ao obter estatísticas gerais:', error);
      return null;
    }
  }

  /**
   * 🔄 Sincroniza membro com dados do WhatsApp
   */
  async syncMember(whatsappData: {
    id: string;
    pushName?: string;
    profilePicUrl?: string;
    lastSeen?: Date;
    raw?: any;
  }): Promise<IMemberV2 | null> {
    try {
      const existingMember = await this.getMember(whatsappData.id);
      
      if (existingMember) {
        // Atualiza dados existentes
        await this.updateMember(whatsappData.id, {
          pushName: whatsappData.pushName || existingMember.pushName,
          profilePicUrl: whatsappData.profilePicUrl || existingMember.profilePicUrl,
          lastSeen: whatsappData.lastSeen || existingMember.lastSeen,
          raw: whatsappData.raw || existingMember.raw
        });
        
        return await this.getMember(whatsappData.id);
      } else {
        // Cria novo membro
        const number = whatsappData.id.split('@')[0];
        return await this.createMember({
          id: whatsappData.id,
          number,
          pushName: whatsappData.pushName,
          profilePicUrl: whatsappData.profilePicUrl,
          lastSeen: whatsappData.lastSeen,
          raw: whatsappData.raw,
          isBot: false,
          isOwner: false,
          isGlobalAdmin: false,
          isBlocked: false,
          isVerified: false
        });
      }
    } catch (error) {
      ErrorLogger.error(`Erro ao sincronizar membro ${whatsappData.id}:`, error);
      return null;
    }
  }

  /**
   * 🆕 Busca novos membros em um período específico
   */
  async getNewMembersInPeriod(groupJid: string, startDate: Date, endDate: Date): Promise<any[]> {
    try {
      const newMembers = await MemberV2.find({
        groupId: groupJid,
        joinedAt: {
          $gte: startDate,
          $lte: endDate
        }
      }).lean();

      return newMembers.map(member => ({
        userId: member.id,
        userJid: member.id,
        userName: member.name || member.displayName || member.id.split('@')[0],
        joinedAt: member.joinedAt
      }));
    } catch (error) {
      ErrorLogger.error(`Erro ao buscar novos membros do grupo ${groupJid}:`, error);
      return [];
    }
  }
}
