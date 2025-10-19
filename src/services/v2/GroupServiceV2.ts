import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { OptimizedDataService } from '@/services/OptimizedDataService';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { JidNormalizer } from '@/utils/jid-normalizer';
import { GroupV2, GroupUnified, IGroupUnified } from '@/database/models/v2';

/**
 * 👥 Serviço V2 para gerenciamento de grupos
 * Fornece funcionalidades avançadas para grupos do WhatsApp
 */
@injectable()
export class GroupServiceV2 {
  constructor(
    @inject(TYPES.OptimizedDataService) private OptimizedDataService: OptimizedDataService,
    @inject(TYPES.PerformanceMonitor) private performanceMonitor: PerformanceMonitor
  ) {}

  /**
   * 🔍 Obter grupo por ID
   */
  public async getGroupById(groupId: string): Promise<any> {
    try {
      const group = await GroupUnified.findOne({ groupId }).lean();
      return group;
    } catch (error) {
      console.error('❌ [GroupServiceV2] Erro ao buscar grupo por ID:', error);
      return null;
    }
  }

  /**
   * 📊 Obter histórico de entrada/saída do membro no grupo
   * @param groupJid JID do grupo
   * @param participantId ID do participante
   * @returns Histórico de ações do membro no grupo
   */
  public async getMemberHistory(groupJid: string, participantId: string): Promise<any[]> {
    try {
      console.log(`📊 [GroupServiceV2] Buscando histórico de ${participantId} em ${groupJid}`);
      
      // ✅ NOVO: Buscar primeiro em groups_unified (sistema principal)
      let group = await GroupUnified.findOne({ groupId: groupJid }).lean();
      
      if (!group) {
        console.log(`⚠️ [GroupServiceV2] Grupo ${groupJid} não encontrado`);
        return [];
      }

      // Buscar histórico de membros do grupo
      const memberHistory = group.memberHistory || [];
      const participantHistory = memberHistory.filter((entry: any) => 
        entry.id === participantId
      );

      console.log(`📊 [GroupServiceV2] Histórico encontrado: ${participantHistory.length} entradas`);
      return participantHistory;

    } catch (error) {
      console.error(`❌ [GroupServiceV2] Erro ao buscar histórico do membro:`, error);
      return [];
    }
  }

  /**
   * 📝 Registrar ação do membro no grupo
   * @param groupJid JID do grupo
   * @param participantId ID do participante
   * @param action Ação realizada (joined, left)
   */
  public async recordMemberAction(groupJid: string, participantId: string, action: 'joined' | 'left'): Promise<void> {
    try {
      console.log(`📝 [GroupServiceV2] Registrando ação: ${participantId} ${action} em ${groupJid}`);
      
      // ✅ NOVO: Buscar primeiro em groups_unified (sistema principal)
      let group = await GroupUnified.findOne({ groupId: groupJid });
      if (!group) {
        // Fallback: buscar em groups_v2
        group = await GroupUnified.findOne({ groupId: groupJid });
        if (!group) {
          console.log(`⚠️ [GroupServiceV2] Grupo ${groupJid} não encontrado, criando...`);
          group = await this.createGroup(groupJid);
        }
      }

      // Inicializar memberHistory se não existir
      if (!group.memberHistory) {
        group.memberHistory = [];
      }

      // Adicionar nova entrada ao histórico
      const historyEntry = {
        id: participantId,
        action: action === 'joined' ? 'join' : 'leave' as 'join' | 'leave',
        timestamp: new Date()
      };

      group.memberHistory.push(historyEntry);
      
      // Manter apenas os últimos 100 registros por membro para evitar crescimento excessivo
      const participantEntries = group.memberHistory.filter((entry: any) => entry.id === participantId);
      if (participantEntries.length > 100) {
        // Remover entradas antigas, mantendo as 100 mais recentes
        const sortedEntries = participantEntries.sort((a: any, b: any) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        const recentEntries = sortedEntries.slice(0, 100);
        
        // Remover todas as entradas do participante e adicionar as recentes
        group.memberHistory = group.memberHistory.filter((entry: any) => entry.id !== participantId);
        group.memberHistory.push(...recentEntries);
      }

      // Salvar no banco de dados
      await group.save();
      
      console.log(`✅ [GroupServiceV2] Ação registrada com sucesso: ${participantId} ${action} em ${groupJid}`);

    } catch (error) {
      console.error(`❌ [GroupServiceV2] Erro ao registrar ação do membro:`, error);
    }
  }

  /**
   * 🆕 Cria um novo grupo no banco de dados
   * @param groupJid JID do grupo
   * @returns Dados do grupo criado
   */
  public async createGroup(groupJid: string, sock?: any): Promise<any> {
    const startTime = process.hrtime.bigint();
    
    try {
      console.log(`🆕 [GroupServiceV2] Criando novo grupo ${groupJid} no banco de dados...`);
      
      // Buscar informações reais do grupo se sock estiver disponível
      let groupName = 'Grupo';
      let groupSubject = 'Grupo';
      let groupOwner = 'unknown@s.whatsapp.net';
      let groupDescription = '';
      
      if (sock) {
        try {
          const groupMetadata = await sock.groupMetadata(groupJid);
          groupName = groupMetadata.subject || 'Grupo';
          groupSubject = groupMetadata.subject || 'Grupo';
          groupOwner = groupMetadata.owner || 'unknown@s.whatsapp.net';
          groupDescription = groupMetadata.desc || '';
          console.log(`📋 [GroupServiceV2] Nome real do grupo: ${groupName}`);
        } catch (error: any) {
          console.log(`⚠️ [GroupServiceV2] Não foi possível obter metadados do grupo: ${error.message}`);
        }
      }
      
      // ✅ NOVO: Criar grupo em groups_unified (sistema principal)
      const newGroup = new GroupUnified({
        groupId: groupJid,
        name: groupName,
        subject: groupSubject,
        owner: groupOwner,
        description: groupDescription,
        inviteCode: '',
        createdAtPlatform: new Date(),
        settings: {
          whoCanSendMessages: 'all',
          whoCanChangeInfo: 'admins',
          whoCanAddMembers: 'admins',
          whoCanRemoveMembers: 'admins',
          whoCanPromoteMembers: 'admins',
          whoCanDemoteMembers: 'admins',
          whoCanEditGroupInfo: 'admins',
          whoCanDeleteMessages: 'admins',
          whoCanPinMessages: 'admins',
          whoCanInviteViaLink: 'admins',
          aiEnabled: true,
          welcomeEnabled: true,
          goodbyeEnabled: true,
          antilinkEnabled: false,
          antifakeEnabled: false,
          antifloodEnabled: false,
          autoReplyEnabled: false,
          anonimatoEnabled: false,
          autostickerEnabled: false,
          revealDeletedEnabled: false,
          activePersonality: 'padrao',
          disabledCommands: [],
          blacklist: [],
          wordFilter: [],
          antifloodConfig: {
            maxMessages: 5,
            intervalSeconds: 60
          },
          autoReplyConfig: [],
          welcomeConfig: {
            message: '👋 Olá [@usr],  BEM-VINDO AO [ndg]! 🎉[br]📝 Apresente-se para a família [ndg]:\n✨ Nome/apelido:\n🎂 Idade:\n🏡 Onde mora:\n🎯 O que mais curte:\n🌈 Sexualidade:\n💞 Relacionamento:\n📩 Privado: ON/OFF[br]📷 Não esqueça da foto com visualização normal![br]⚠️ Não esqueça de ler as regras! ⚠️',
            enabled: true
          },
          goodbyeConfig: {
            messages: [
              '👋 [@usr] saiu do grupo [ndg]! Até logo!',
              '😢 [@usr] nos deixou... Volte sempre!',
              '👋 Tchau [@usr]! Foi um prazer ter você aqui!'
            ],
            enabled: true
          },
          antifakeConfig: {
            exceptions: {
              prefixes: [],
              numbers: []
            }
          },
          antilinkConfig: {
            exceptions: []
          },
          anonimatoConfig: {
            cooldownMinutes: 5
          }
        },
        protection: {
          antiflood: {
            enabled: false,
            maxMessages: 10,
            intervalSeconds: 60
          },
          antilink: {
            enabled: false,
            exceptions: []
          },
          antifake: {
            enabled: false,
            exceptions: {
              prefixes: [],
              numbers: []
            }
          },
          autoReply: {
            enabled: false,
            rules: []
          },
          anonimato: {
            enabled: false,
            cooldownMinutes: 5
          }
        },
        messages: {
          welcome: {
            enabled: true,
            message: '👋 Olá [@usr],  BEM-VINDO AO [ndg]! 🎉[br]📝 Apresente-se para a família [ndg]:\n✨ Nome/apelido:\n🎂 Idade:\n🏡 Onde mora:\n🎯 O que mais curte:\n🌈 Sexualidade:\n💞 Relacionamento:\n📩 Privado: ON/OFF[br]📷 Não esqueça da foto com visualização normal![br]⚠️ Não esqueça de ler as regras! ⚠️'
          },
          goodbye: {
            enabled: true,
            message: '👋 [@usr] saiu do grupo [ndg]! Até logo!'
          },
          rules: '',
          description: ''
        },
        members: {
          count: 0,
          admins: [],
          participants: [],
          pending: [],
          banned: []
        },
        stats: {
          totalMessages: 0,
          totalCommands: 0,
          totalMembers: 0,
          totalAdmins: 0,
          lastActivity: new Date(),
          isActive: true,
          peakActivityHour: 0,
          mostActiveUser: '',
          mostUsedCommand: '',
          mostUsedPersonality: 'default'
        },
        metadata: {
          raw: {},
          tags: [],
          category: 'general',
          isPublic: false,
          isVerified: false
        },
        createdAt: new Date(),
        updatedAt: new Date()
      });

      await newGroup.save();
      console.log(`✅ [GroupServiceV2] Grupo ${groupJid} criado com sucesso no banco de dados`);
      return newGroup;

    } catch (error) {
      console.error(`❌ [GroupServiceV2] Erro ao criar grupo ${groupJid}:`, error);
      // Em caso de erro, retornar dados mock
      return await this.getOrCreateGroup(groupJid);
    } finally {
      const endTime = process.hrtime.bigint();
      this.performanceMonitor.logPerformance(
        'GroupServiceV2.createGroup',
        Number(endTime - startTime) / 1_000_000,
        groupJid
      );
    }
  }

  /**
   * 🔍 Obtém ou cria um grupo no banco de dados
   * @param groupJid JID do grupo
   * @returns Dados do grupo
   */
  public async getOrCreateGroup(groupJid: string): Promise<any> {
    const startTime = process.hrtime.bigint();
    
    try {
      console.log(`🔍 [GroupServiceV2] Buscando grupo ${groupJid}...`);
      
      // ✅ NOVO: Buscar primeiro em groups_unified (sistema principal)
      let group = await GroupUnified.findOne({ groupId: groupJid }).lean();
      
      if (group) {
        const executionTime = Number(process.hrtime.bigint() - startTime) / 1000000;
        console.log(`✅ [GroupServiceV2] Grupo encontrado no groups_unified em ${executionTime.toFixed(2)}ms`);
        return group;
      }
      
      // Fallback: buscar em groups_v2
      group = await GroupUnified.findOne({ groupId: groupJid }).lean();
      
      if (group) {
        const executionTime = Number(process.hrtime.bigint() - startTime) / 1000000;
        console.log(`✅ [GroupServiceV2] Grupo encontrado no groups_v2 em ${executionTime.toFixed(2)}ms`);
        return group;
      }
      
      console.log(`🆕 [GroupServiceV2] Grupo não encontrado, criando novo no groups_unified...`);
      
      // ✅ NOVO: Criar novo grupo em groups_unified com dados padrão
      const newGroup = new GroupUnified({
        groupId: groupJid,
        name: 'Grupo',
        subject: 'Grupo',
        owner: 'unknown@s.whatsapp.net',
        description: '',
        inviteCode: '',
        createdAtPlatform: new Date(),
        settings: {
          whoCanSendMessages: 'all',
          whoCanChangeInfo: 'admins',
          whoCanAddMembers: 'admins',
          whoCanRemoveMembers: 'admins',
          whoCanPromoteMembers: 'admins',
          whoCanDemoteMembers: 'admins',
          whoCanEditGroupInfo: 'admins',
          whoCanDeleteMessages: 'admins',
          whoCanPinMessages: 'admins',
          whoCanInviteViaLink: 'admins'
        },
        amandaConfig: {
          aiEnabled: true,
          welcomeEnabled: true,
          goodbyeEnabled: true,
          antilinkEnabled: false,
          antifakeEnabled: false,
          antifloodEnabled: false,
          autoReplyEnabled: false,
          anonimatoEnabled: false,
          autostickerEnabled: false,
          revealDeletedEnabled: false,
          activePersonality: 'default',
          disabledCommands: [],
          blacklist: [],
          wordFilter: []
        },
        protection: {
          antiflood: {
            enabled: false,
            maxMessages: 10,
            intervalSeconds: 60
          },
          antilink: {
            enabled: false,
            exceptions: []
          },
          antifake: {
            enabled: false,
            exceptions: {
              prefixes: [],
              numbers: []
            }
          },
          autoReply: {
            enabled: false,
            rules: []
          },
          anonimato: {
            enabled: false,
            cooldownMinutes: 5
          }
        },
        messages: {
          welcome: {
            enabled: true,
            message: 'Bem-vindo ao grupo!'
          },
          goodbye: {
            enabled: true,
            message: 'Até logo!'
          },
          rules: '',
          description: ''
        },
        members: {
          count: 0,
          admins: [],
          participants: [],
          pending: [],
          banned: []
        },
        stats: {
        totalMessages: 0,
        totalCommands: 0,
          totalMembers: 0,
          totalAdmins: 0,
          lastActivity: new Date(),
          isActive: true,
          peakActivityHour: 0,
          mostActiveUser: '',
          mostUsedCommand: '',
          mostUsedPersonality: 'default'
        },
        metadata: {
          raw: {},
          tags: [],
          category: 'general',
          isPublic: false,
          isVerified: false
        },
        createdAt: new Date(),
        updatedAt: new Date()
      });
      
      const savedGroup = await newGroup.save();
      const executionTime = Number(process.hrtime.bigint() - startTime) / 1000000;
      console.log(`✅ [GroupServiceV2] Grupo criado no banco em ${executionTime.toFixed(2)}ms`);
      
      return savedGroup.toObject();
    } catch (error) {
      console.error(`❌ [GroupServiceV2] Erro ao obter/criar grupo ${groupJid}:`, error);
      throw error;
    } finally {
      const endTime = process.hrtime.bigint();
      this.performanceMonitor.logPerformance(
        'GroupServiceV2.getOrCreateGroup',
        Number(endTime - startTime) / 1_000_000,
        groupJid
      );
    }
  }

  /**
   * 🔍 Obtém grupo por JID (usando groups_unified como principal)
   * @param groupJid JID do grupo
   * @returns Dados do grupo
   */
  public async getGroupByJid(groupJid: string): Promise<any> {
    const startTime = process.hrtime.bigint();
    
    try {
      console.log(`🔍 [GroupServiceV2] Buscando grupo ${groupJid} no groups_unified...`);
      
      // ✅ NOVO: Buscar primeiro em groups_unified (sistema principal)
      let group = await GroupUnified.findOne({ groupId: groupJid });
      
      if (group) {
        console.log(`✅ [GroupServiceV2] Grupo encontrado no groups_unified: ${group.name}`);
        console.log(`📊 [GroupServiceV2] Configurações:`, {
          welcomeEnabled: group.settings?.welcomeEnabled,
          goodbyeEnabled: group.settings?.goodbyeEnabled,
          aiEnabled: group.settings?.aiEnabled
        });
        return group;
      }
      
      // Fallback: buscar em groups_v2 se não encontrar no unified
      console.log(`⚠️ [GroupServiceV2] Grupo não encontrado no unified, buscando em groups_v2...`);
      group = await GroupUnified.findOne({ groupId: groupJid });
      
      if (group) {
        console.log(`✅ [GroupServiceV2] Grupo encontrado no groups_v2: ${group.name}`);
        return group;
      } else {
        console.log(`⚠️ [GroupServiceV2] Grupo ${groupJid} não encontrado, criando...`);
        return await this.createGroup(groupJid);
      }
    } catch (error) {
      console.error(`❌ [GroupServiceV2] Erro ao obter grupo ${groupJid}:`, error);
      console.log(`🛡️ [GroupServiceV2] Usando fallback para grupo ${groupJid}`);
      return await this.getOrCreateGroup(groupJid);
    } finally {
      const endTime = process.hrtime.bigint();
      this.performanceMonitor.logPerformance(
        'GroupServiceV2.getGroupByJid',
        Number(endTime - startTime) / 1_000_000,
        groupJid
      );
    }
  }

  /**
   * 📊 Obtém nível do bot no grupo
   * @param group Dados do grupo
   * @returns Nível do bot
   */
  public getBotLevel(group?: any): string {
    if (!group) return 'member';
    if (group.members?.admins?.includes('bot')) return 'admin';
    return 'member';
  }

  // Cache para metadados de grupo para otimização
  private groupMetadataCache = new Map<string, { data: any; timestamp: number }>();
  private readonly CACHE_DURATION = 30000; // 30 segundos

  /**
   * 👑 Verifica se usuário é admin do grupo (COM CACHE OTIMIZADO)
   * @param sock Socket do Baileys
   * @param groupJid JID do grupo
   * @param userJid JID do usuário
   * @returns true se é admin, false caso contrário
   */
  public async isUserAdmin(sock: any, groupJid: string, userJid: string): Promise<boolean> {
    try {
      if (!groupJid?.endsWith('@g.us')) {
        return false; // Em privado não há admins
      }

      console.log(`🔍 [GroupServiceV2] Verificando se ${userJid} é admin do grupo ${groupJid}`);
      
      // Verificar cache primeiro
      const cached = this.groupMetadataCache.get(groupJid);
      const now = Date.now();
      
      let groupMeta;
      if (cached && (now - cached.timestamp) < this.CACHE_DURATION) {
        console.log(`📦 [GroupServiceV2] Usando cache para metadados do grupo ${groupJid}`);
        groupMeta = cached.data;
      } else {
        try {
          console.log(`🌐 [GroupServiceV2] Buscando metadados do grupo ${groupJid} via API`);
          groupMeta = await sock.groupMetadata(groupJid);
          
          // Armazenar no cache
          this.groupMetadataCache.set(groupJid, {
            data: groupMeta,
            timestamp: now
          });
          
          console.log(`✅ [GroupServiceV2] Metadados do grupo ${groupJid} obtidos e cacheados`);
        } catch (error: any) {
          console.error(`❌ [GroupServiceV2] Erro ao buscar metadados do grupo ${groupJid}:`, error.message);
          
          // Se temos cache antigo, usar ele
          if (cached) {
            console.log(`📦 [GroupServiceV2] Usando cache antigo devido ao erro`);
            groupMeta = cached.data;
          } else {
            console.log(`❌ [GroupServiceV2] Sem cache disponível, assumindo que não é admin`);
            return false;
          }
        }
      }
      
      // Normalizar JID para comparação
      const normalizedUserJid = this.normalizeJid(userJid);
      
      console.log(`🔍 [GroupServiceV2] Metadados do grupo:`, {
        groupJid,
        participantsCount: groupMeta.participants?.length || 0,
        userJid,
        normalizedUserJid
      });
      
      const participant = groupMeta.participants.find((p: any) => {
        const normalizedParticipantJid = this.normalizeJid(p.id);
        return normalizedParticipantJid === normalizedUserJid;
      });

      if (!participant) {
        console.log(`❌ [GroupServiceV2] Participante ${userJid} não encontrado no grupo`);
        return false;
      }

      const isAdmin = participant.admin === 'admin' || 
                     participant.admin === 'superadmin' ||
                     participant.admin === true;

      console.log(`🔍 [GroupServiceV2] Verificação de admin:`, {
        userJid,
        participantId: participant.id,
        adminValue: participant.admin,
        adminType: typeof participant.admin,
        isAdmin
      });

      return isAdmin;
    } catch (error) {
      console.error(`❌ [GroupServiceV2] Erro ao verificar admin ${userJid} em ${groupJid}:`, error);
      
      // Em caso de erro, tentar usar cache se disponível
      const cached = this.groupMetadataCache.get(groupJid);
      if (cached) {
        console.log(`🔄 [GroupServiceV2] Tentando usar cache após erro`);
        try {
          const participant = cached.data.participants?.find((p: any) => {
            const normalizedParticipantJid = this.normalizeJid(p.id);
            const normalizedUserJid = this.normalizeJid(userJid);
            return normalizedParticipantJid === normalizedUserJid;
          });
          
          if (participant) {
            return participant.admin === 'admin' || 
                   participant.admin === 'superadmin' ||
                   participant.admin === true;
          }
        } catch (cacheError) {
          console.error(`❌ [GroupServiceV2] Erro ao usar cache:`, cacheError);
        }
      }
      
      return false;
    }
  }

  /**
   * Normaliza JID para comparação consistente
   */
  private normalizeJid(jid: string): string {
    return JidNormalizer.normalizeToStandard(jid) || jid;
  }

  /**
   * 🤖 Verifica se bot é admin do grupo
   * @param sock Socket do Baileys
   * @param groupJid JID do grupo
   * @returns true se bot é admin, false caso contrário
   */
  public async isBotAdmin(sock: any, groupJid: string, botJid?: string): Promise<boolean> {
    try {
      console.log(`🔍 [GroupServiceV2] Verificando se bot é admin em ${groupJid}...`);
      
      // ✅ NOVO: Buscar primeiro em groups_unified (sistema principal)
      let group = await GroupUnified.findOne({ groupId: groupJid }).lean();
      
      if (!group) {
        // Fallback: buscar em groups_v2
        group = await GroupUnified.findOne({ groupId: groupJid }).lean();
      }
      
      if (group && (group as any).participants?.adminsList && botJid) {
        // Verificar se bot está na lista de admins
        const isAdmin = (group as any).participants.adminsList.includes(botJid);
        console.log(`✅ [GroupServiceV2] Bot admin status: ${isAdmin}`);
        return isAdmin;
      }
      
      console.log(`⚠️ [GroupServiceV2] Grupo não encontrado ou sem dados de participantes`);
      return false;
    } catch (error) {
      console.error(`❌ [GroupServiceV2] Erro ao verificar admin do bot em ${groupJid}:`, error);
      return false;
    }
  }

  /**
   * 🔄 Atualiza dados do grupo
   * @param groupId ID do grupo
   * @param updateData Dados para atualizar
   */
  public async updateGroup(groupId: string, updateData: any): Promise<any> {
    const startTime = process.hrtime.bigint();
    
    try {
      console.log(`🔄 [GroupServiceV2] Atualizando grupo ${groupId}...`);
      
      // ✅ NOVO: Buscar primeiro em groups_unified (sistema principal)
      let group = await GroupUnified.findOne({ groupId });
      
      if (!group) {
        // Fallback: buscar em groups_v2
        group = await GroupUnified.findOne({ groupId });
      }
      
      if (!group) {
        console.log(`⚠️ [GroupServiceV2] Grupo ${groupId} não encontrado para atualizar`);
        return null;
      }
      
      // Atualizar campos fornecidos
      Object.keys(updateData).forEach(key => {
        if (updateData[key] !== undefined) {
          (group as any)[key] = updateData[key];
        }
      });
      
      group.updatedAt = new Date();
      await group.save();
      
      console.log(`✅ [GroupServiceV2] Grupo ${groupId} atualizado com sucesso`);
      return group;
    } catch (error) {
      console.error(`❌ [GroupServiceV2] Erro ao atualizar grupo ${groupId}:`, error);
      return null;
    } finally {
      this.performanceMonitor.recordExecutionTime('GroupServiceV2.updateGroup', startTime);
    }
  }

  /**
   * 🚫 Verifica se usuário está na blacklist
   * @param groupJid JID do grupo
   * @param userJid JID do usuário
   * @returns true se está na blacklist, false caso contrário
   */
  public async isUserBlacklisted(groupJid: string, userJid: string): Promise<boolean> {
    const startTime = process.hrtime.bigint();
    
    try {
      console.log(`🚫 [GroupServiceV2] Verificando se ${userJid} está na blacklist do grupo ${groupJid}...`);
      
      // ✅ NOVO: Buscar blacklist em groups_unified (sistema principal)
      let group = await GroupUnified.findOne({ groupId: groupJid }, { 'settings.blacklist': 1 }).lean();
      
      if (!group || !(group as any).settings?.blacklist) {
        // Fallback: buscar em groups_v2
        group = await GroupUnified.findOne({ groupId: groupJid }, { 'settings.blacklist': 1 }).lean();
      }
      
      if (group && (group as any).settings?.blacklist) {
        const blacklist = (group as any).settings.blacklist;
        const isBlacklisted = blacklist.includes(userJid);
        
        console.log(`🔍 [GroupServiceV2] Usuário ${userJid} blacklist status: ${isBlacklisted}`);
        return isBlacklisted;
      }
      
      console.log(`⚠️ [GroupServiceV2] Grupo ${groupJid} não encontrado ou sem blacklist`);
      return false;
    } catch (error) {
      console.error(`❌ [GroupServiceV2] Erro ao verificar blacklist:`, error);
      return false;
    } finally {
      this.performanceMonitor.recordExecutionTime('GroupServiceV2.isUserBlacklisted', startTime);
    }
  }

  /**
   * ➕ Adiciona usuário à blacklist
   * @param groupJid JID do grupo
   * @param userJid JID do usuário
   * @returns true se foi adicionado com sucesso
   */
  public async addToBlacklist(groupJid: string, userJid: string): Promise<boolean> {
    const startTime = process.hrtime.bigint();
    
    try {
      console.log(`➕ [GroupServiceV2] Adicionando ${userJid} à blacklist do grupo ${groupJid}...`);
      
      // Verificar se já está na blacklist
      const isAlreadyBlacklisted = await this.isUserBlacklisted(groupJid, userJid);
      if (isAlreadyBlacklisted) {
        console.log(`⚠️ [GroupServiceV2] Usuário ${userJid} já está na blacklist`);
        return true;
      }
      
      // ✅ NOVO: Adicionar à blacklist em groups_unified (sistema principal)
      let result = await GroupUnified.findOneAndUpdate(
        { groupId: groupJid },
        { 
          $addToSet: { 'settings.blacklist': userJid },
          $set: { updatedAt: new Date() }
        },
        { new: true }
      );
      
      if (result) {
        console.log(`✅ [GroupServiceV2] Usuário ${userJid} adicionado à blacklist (groups_unified)`);
        return true;
      } else {
        // Fallback: tentar em groups_v2
        result = await GroupUnified.findOneAndUpdate(
          { groupId: groupJid },
          { 
            $addToSet: { 'settings.blacklist': userJid },
            $set: { updatedAt: new Date() }
          },
          { new: true }
        );
        
        if (result) {
          console.log(`✅ [GroupServiceV2] Usuário ${userJid} adicionado à blacklist (groups_v2)`);
          return true;
        } else {
          console.log(`⚠️ [GroupServiceV2] Grupo ${groupJid} não encontrado para adicionar à blacklist`);
          return false;
        }
      }
    } catch (error) {
      console.error(`❌ [GroupServiceV2] Erro ao adicionar à blacklist:`, error);
      return false;
    } finally {
      this.performanceMonitor.recordExecutionTime('GroupServiceV2.addToBlacklist', startTime);
    }
  }

  /**
   * ➖ Remove usuário da blacklist
   * @param groupJid JID do grupo
   * @param userJid JID do usuário
   * @returns true se foi removido com sucesso
   */
  public async removeFromBlacklist(groupJid: string, userJid: string): Promise<boolean> {
    const startTime = process.hrtime.bigint();
    
    try {
      console.log(`➖ [GroupServiceV2] Removendo ${userJid} da blacklist do grupo ${groupJid}...`);
      
      // ✅ NOVO: Remover da blacklist em groups_unified (sistema principal)
      let result = await GroupUnified.findOneAndUpdate(
        { groupId: groupJid },
        { 
          $pull: { 'settings.blacklist': userJid },
          $set: { updatedAt: new Date() }
        },
        { new: true }
      );
      
      if (result) {
        console.log(`✅ [GroupServiceV2] Usuário ${userJid} removido da blacklist (groups_unified)`);
        return true;
      } else {
        // Fallback: tentar em groups_v2
        result = await GroupUnified.findOneAndUpdate(
          { groupId: groupJid },
          { 
            $pull: { 'settings.blacklist': userJid },
            $set: { updatedAt: new Date() }
          },
          { new: true }
        );
        
        if (result) {
          console.log(`✅ [GroupServiceV2] Usuário ${userJid} removido da blacklist (groups_v2)`);
          return true;
        } else {
          console.log(`⚠️ [GroupServiceV2] Grupo ${groupJid} não encontrado para remover da blacklist`);
          return false;
        }
      }
    } catch (error) {
      console.error(`❌ [GroupServiceV2] Erro ao remover da blacklist:`, error);
      return false;
    } finally {
      this.performanceMonitor.recordExecutionTime('GroupServiceV2.removeFromBlacklist', startTime);
    }
  }

  /**
   * 📋 Obtém lista de blacklist
   * @param groupJid JID do grupo
   * @returns Lista de usuários na blacklist
   */
  public async getBlacklist(groupJid: string): Promise<any[]> {
    const startTime = process.hrtime.bigint();
    
    try {
      console.log(`📋 [GroupServiceV2] Obtendo blacklist do grupo ${groupJid}...`);
      
      // ✅ NOVO: Buscar blacklist em groups_unified (sistema principal)
      let group = await GroupUnified.findOne({ groupId: groupJid }, { 'settings.blacklist': 1 }).lean();
      
      if (!group || !(group as any).settings?.blacklist) {
        // Fallback: buscar em groups_v2
        group = await GroupUnified.findOne({ groupId: groupJid }, { 'settings.blacklist': 1 }).lean();
      }
      
      if (group && (group as any).settings?.blacklist) {
        console.log(`✅ [GroupServiceV2] Blacklist obtida: ${(group as any).settings.blacklist.length} usuários`);
        return (group as any).settings.blacklist;
      }
      
      console.log(`⚠️ [GroupServiceV2] Grupo ${groupJid} não encontrado ou sem blacklist`);
      return [];
    } finally {
      this.performanceMonitor.recordExecutionTime('GroupServiceV2.getBlacklist', startTime);
    }
  }

  /**
   * ⚙️ Atualiza configurações do grupo
   * @param groupJid JID do grupo
   * @param settings Novas configurações
   * @returns true se foi atualizado com sucesso
   */
  public async updateGroupSettings(groupJid: string, settings: any): Promise<boolean> {
    const startTime = process.hrtime.bigint();
    
    try {
      console.log(`⚙️ [GroupServiceV2] Atualizando configurações do grupo ${groupJid}...`);
      console.log(`⚙️ [GroupServiceV2] Configurações recebidas:`, settings);
      
      // ✅ NOVO: Buscar primeiro em groups_unified (sistema principal)
      let group = await GroupUnified.findOne({ groupId: groupJid });
      
      if (!group) {
        // Fallback: buscar em groups_v2
        console.log(`⚠️ [GroupServiceV2] Grupo não encontrado no unified, buscando em groups_v2...`);
        group = await GroupUnified.findOne({ groupId: groupJid });
        
        if (!group) {
          console.log(`⚠️ [GroupServiceV2] Grupo ${groupJid} não encontrado para atualizar configurações`);
          return false;
        }
      }
      
      // ✅ FIX: Atualizar campos específicos baseado nas chaves recebidas
      for (const [key, value] of Object.entries(settings)) {
        if (key.startsWith('messages.')) {
          // Atualizar campos de mensagens
          const path = key.split('.');
          if (path.length === 3) {
            const [messages, type, field] = path;
            if (!group.messages) group.messages = { welcome: { enabled: true, message: '' }, goodbye: { enabled: true, message: '' }, rules: '', description: '' };
            if (!group.messages[type]) group.messages[type] = { enabled: true, message: '' };
            group.messages[type][field] = value;
            console.log(`✅ [GroupServiceV2] Atualizado messages.${type}.${field} = ${value}`);
          }
        } else if (key.startsWith('settings.')) {
          // Atualizar campos de configurações
          const path = key.split('.');
          if (path.length >= 2) {
            const settingsPath = path.slice(1);
            this.setNestedProperty(group.settings, settingsPath, value);
            console.log(`✅ [GroupServiceV2] Atualizado settings.${settingsPath.join('.')} = ${value}`);
          }
        } else if (key === 'aiEnabled' || key === 'welcomeEnabled' || key === 'goodbyeEnabled' || key === 'activePersonality') {
          // ✅ NOVO: Salvamento inteligente - campos que vão direto para settings
          if (!group.settings) {
            group.settings = {
              whoCanSendMessages: 'everyone',
              whoCanChangeInfo: 'admins',
              whoCanAddMembers: 'admins',
              whoCanRemoveMembers: 'admins',
              whoCanPromote: 'admins',
              whoCanDemote: 'admins',
              prefix: '!',
              aiEnabled: true,
              welcomeEnabled: true,
              goodbyeEnabled: true,
              antilinkEnabled: false,
              antifakeEnabled: false,
              antifloodEnabled: false,
              autoReplyEnabled: false,
              anonimatoEnabled: false,
              autostickerEnabled: false,
              stickerEnabled: true,
              musicEnabled: true,
              revealDeletedEnabled: false,
              activePersonality: 'padrao',
              disabledCommands: [],
              blacklist: [],
              wordFilter: []
            };
          }
          (group.settings as any)[key] = value;
          console.log(`✅ [GroupServiceV2] Atualizado settings.${key} = ${value}`);
        } else {
          // Atualizar campos diretos
          (group as any)[key] = value;
          console.log(`✅ [GroupServiceV2] Atualizado ${key} = ${value}`);
        }
      }
      
      group.updatedAt = new Date();
      await group.save();
      
      console.log(`✅ [GroupServiceV2] Configurações do grupo ${groupJid} atualizadas com sucesso`);
      console.log(`✅ [GroupServiceV2] Mensagem de boas-vindas salva:`, group.messages?.welcome?.message);
      return true;
    } finally {
      this.performanceMonitor.recordExecutionTime('GroupServiceV2.updateGroupSettings', startTime);
    }
  }

  /**
   * 🔧 Helper para definir propriedades aninhadas
   */
  private setNestedProperty(obj: any, path: string[], value: any): void {
    let current = obj;
    for (let i = 0; i < path.length - 1; i++) {
      if (!current[path[i]]) {
        current[path[i]] = {};
      }
      current = current[path[i]];
    }
    current[path[path.length - 1]] = value;
  }

  /**
   * 🔍 Obtém grupo por JID
   * @param groupJid JID do grupo
   * @returns Dados do grupo
   */
  public async getGroup(groupJid: string): Promise<any> {
    const startTime = process.hrtime.bigint();
    
    try {
      return await this.getGroupByJid(groupJid);
    } finally {
      this.performanceMonitor.recordExecutionTime('GroupServiceV2.getGroup', startTime);
    }
  }

  /**
   * 🧹 Limpa cache de metadados de grupo
   */
  public clearGroupMetadataCache(): void {
    this.groupMetadataCache.clear();
    console.log('🧹 [GroupServiceV2] Cache de metadados de grupo limpo');
  }

  /**
   * 📊 Obtém estatísticas do cache
   */
  public getCacheStats(): { size: number; entries: string[] } {
    return {
      size: this.groupMetadataCache.size,
      entries: Array.from(this.groupMetadataCache.keys())
    };
  }

  /**
   * 📋 Obtém todos os grupos do banco de dados
   * @returns Lista de todos os grupos
   */
  public async getAllGroups(): Promise<any[]> {
    const startTime = process.hrtime.bigint();
    
    try {
      console.log('📋 [GroupServiceV2] Buscando todos os grupos...');
      
      // ✅ NOVO: Buscar primeiro em groups_unified (sistema principal)
      let groups = await GroupUnified.find({}).lean();
      
      // Se não encontrar grupos no unified, buscar no V2 como fallback
      if (groups.length === 0) {
        console.log('⚠️ [GroupServiceV2] Nenhum grupo encontrado no unified, buscando em groups_v2...');
        groups = await GroupUnified.find({}).lean();
      }
      
      const executionTime = Number(process.hrtime.bigint() - startTime) / 1000000;
      console.log(`✅ [GroupServiceV2] ${groups.length} grupos encontrados em ${executionTime.toFixed(2)}ms`);
      
      return groups;
    } catch (error) {
      const executionTime = Number(process.hrtime.bigint() - startTime) / 1000000;
      console.error(`❌ [GroupServiceV2] Erro ao buscar grupos em ${executionTime.toFixed(2)}ms:`, error);
      throw error;
    }
  }

  /**
   * 👤 Busca grupos onde um usuário está presente
   * @param userId ID do usuário
   * @returns Lista de grupos do usuário
   */
  public async getUserGroups(userId: string): Promise<any[]> {
    const startTime = process.hrtime.bigint();
    
    try {
      console.log(`👤 [GroupServiceV2] Buscando grupos do usuário ${userId}...`);
      
      // ✅ NOVO: Buscar primeiro em groups_unified (sistema principal)
      let groups = await GroupUnified.find({
        $or: [
          { 'participants.adminsList': userId },
          { 'participants.membersList': userId },
          { 'admins': userId }
        ]
      }).lean();
      
      // Se não encontrar grupos no unified, buscar no V2 como fallback
      if (groups.length === 0) {
        console.log('⚠️ [GroupServiceV2] Nenhum grupo encontrado no unified, buscando em groups_v2...');
        groups = await GroupUnified.find({
          $or: [
            { 'participants': { $elemMatch: { id: userId, isAdmin: true } } },
            { 'participants': { $elemMatch: { id: userId, isAdmin: false } } }
          ]
        }).lean();
      }
      
      const executionTime = Number(process.hrtime.bigint() - startTime) / 1000000;
      console.log(`✅ [GroupServiceV2] ${groups.length} grupos encontrados para o usuário em ${executionTime.toFixed(2)}ms`);
      
      return groups;
    } catch (error) {
      const executionTime = Number(process.hrtime.bigint() - startTime) / 1000000;
      console.error(`❌ [GroupServiceV2] Erro ao buscar grupos do usuário em ${executionTime.toFixed(2)}ms:`, error);
      return [];
    }
  }
}
