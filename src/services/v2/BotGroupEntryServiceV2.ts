import { injectable, inject } from 'inversify';
import { WASocket } from '@whiskeysockets/baileys';
import { TYPES } from '../../config/container-v2';
import { GroupServiceV2 } from './GroupServiceV2';
import { LoggerConfig } from '../../config/LoggerConfig';
import { MentionUtils } from '../../utils/MentionUtils';

/**
 * 🤖 Serviço para detectar quando o bot é adicionado a um grupo
 * Responsável por:
 * 1. Detectar quando bot é adicionado a um grupo
 * 2. Enviar mensagem de saudação/apresentação
 * 3. Verificar se grupo existe no banco de dados
 * 4. Atualizar informações do grupo (membros, admins, descrições)
 * 5. Criar grupo novo se necessário
 */
@injectable()
export class BotGroupEntryServiceV2 {
  private isInitialized = false;
  private botJid: string = '';

  constructor(
    @inject(TYPES.GroupServiceV2) private groupService: GroupServiceV2
  ) {}

  /**
   * 🚀 Inicializar serviço de entrada em grupos
   */
  public async initialize(sock: WASocket, botJid: string): Promise<void> {
    if (this.isInitialized) {
      console.log('⚠️ [BotGroupEntryServiceV2] Serviço já inicializado');
      return;
    }

    try {
      this.botJid = botJid;
      console.log('🤖 [BotGroupEntryServiceV2] Inicializando serviço de entrada em grupos...');
      
      // Configurar listener para grupos
      await this.setupGroupListeners(sock);
      
      this.isInitialized = true;
      console.log('✅ [BotGroupEntryServiceV2] Serviço inicializado com sucesso');
      
    } catch (error) {
      console.error('❌ [BotGroupEntryServiceV2] Erro ao inicializar:', error);
      throw error;
    }
  }

  /**
   * 🔧 Configurar listeners de grupos
   */
  private async setupGroupListeners(sock: WASocket): Promise<void> {
    console.log('🔧 [BotGroupEntryServiceV2] Configurando listeners de grupos...');

    // Listener para quando bot é adicionado a um grupo
    sock.ev.on('groups.upsert', async (groups: any[]) => {
      console.log('🔔 [BotGroupEntryServiceV2] ===========================================');
      console.log('🔔 [BotGroupEntryServiceV2] EVENTO DE GRUPO RECEBIDO');
      console.log('🔔 [BotGroupEntryServiceV2] ===========================================');
      console.log('🔔 [BotGroupEntryServiceV2] Grupos:', groups.length);
      console.log('🔔 [BotGroupEntryServiceV2] Timestamp:', new Date().toISOString());
      console.log('🔔 [BotGroupEntryServiceV2] ===========================================');

      for (const group of groups) {
        await this.handleGroupUpsert(sock, group);
      }
    });

    // ✅ ADICIONAR LISTENER PARA PARTICIPANTES (quando bot é adicionado)
    sock.ev.on('group-participants.update', async (update: any) => {
      console.log('🔔 [BotGroupEntryServiceV2] ===========================================');
      console.log('🔔 [BotGroupEntryServiceV2] EVENTO DE PARTICIPANTE RECEBIDO');
      console.log('🔔 [BotGroupEntryServiceV2] ===========================================');
      console.log('🔔 [BotGroupEntryServiceV2] Update:', JSON.stringify(update, null, 2));
      console.log('🔔 [BotGroupEntryServiceV2] ===========================================');

      const { id: groupId, participants, action } = update;
      
      // Verificar se o bot foi adicionado ao grupo
      if (action === 'add' && participants && participants.includes(this.botJid)) {
        console.log('🤖 [BotGroupEntryServiceV2] Bot foi adicionado ao grupo!');
        await this.handleBotAddedToGroup(sock, groupId);
      }
    });

    // ✅ ADICIONAR LISTENER PARA CONEXÃO (detectar quando bot entra em grupos)
    sock.ev.on('connection.update', async (update: any) => {
      if (update.connection === 'open') {
        console.log('🔔 [BotGroupEntryServiceV2] Conexão estabelecida - verificando grupos...');
        await this.checkBotGroups(sock);
      }
    });

    console.log('✅ [BotGroupEntryServiceV2] Listeners de grupos configurados');
  }

  /**
   * 🆕 Processar quando bot é adicionado a um grupo
   */
  private async handleGroupUpsert(sock: WASocket, group: any): Promise<void> {
    try {
      const groupJid = group.id;
      const groupName = group.subject || 'Grupo';
      
      console.log(`🤖 [BotGroupEntryServiceV2] Bot foi adicionado ao grupo: ${groupName} (${groupJid})`);

      // 1. Verificar se grupo já existe no banco de dados
      const existingGroup = await this.groupService.getOrCreateGroup(groupJid);
      
      if (existingGroup) {
        console.log(`📋 [BotGroupEntryServiceV2] Grupo ${groupJid} já existe no banco de dados`);
        
        // Atualizar informações do grupo
        await this.updateGroupInformation(sock, groupJid, group);
      } else {
        console.log(`🆕 [BotGroupEntryServiceV2] Criando novo grupo ${groupJid} no banco de dados`);
        
        // Criar novo grupo
        await this.createNewGroup(sock, groupJid, group);
      }

      // 2. Enviar mensagem de saudação/apresentação
      await this.sendWelcomeMessage(sock, groupJid, groupName);

      // 3. Atualizar estatísticas
      await this.updateGroupStats(sock, groupJid);

      console.log(`✅ [BotGroupEntryServiceV2] Processamento completo para grupo ${groupJid}`);

    } catch (error) {
      console.error(`❌ [BotGroupEntryServiceV2] Erro ao processar grupo ${group.id}:`, error);
    }
  }

  /**
   * 🆕 Criar novo grupo no banco de dados
   */
  private async createNewGroup(sock: WASocket, groupJid: string, group: any): Promise<void> {
    try {
      console.log(`🆕 [BotGroupEntryServiceV2] Criando novo grupo ${groupJid}...`);
      
      // Usar GroupServiceV2 para criar grupo
      const newGroup = await this.groupService.createGroup(groupJid, sock);
      
      console.log(`✅ [BotGroupEntryServiceV2] Grupo ${groupJid} criado com sucesso`);
      
    } catch (error) {
      console.error(`❌ [BotGroupEntryServiceV2] Erro ao criar grupo ${groupJid}:`, error);
    }
  }

  /**
   * 📋 Atualizar informações do grupo
   */
  private async updateGroupInformation(sock: WASocket, groupJid: string, group: any): Promise<void> {
    try {
      console.log(`📋 [BotGroupEntryServiceV2] Atualizando informações do grupo ${groupJid}...`);
      
      // Obter metadados atualizados do grupo
      const groupMetadata = await sock.groupMetadata(groupJid);
      
      // Atualizar informações básicas
      const updateData = {
        name: groupMetadata.subject || group.subject,
        subject: groupMetadata.subject || group.subject,
        description: groupMetadata.desc || '',
        owner: groupMetadata.owner || group.owner,
        participants: groupMetadata.participants || group.participants,
        admins: groupMetadata.participants?.filter((p: any) => p.admin === 'admin') || [],
        members: {
          count: groupMetadata.participants?.length || 0,
          admins: groupMetadata.participants?.filter((p: any) => p.admin === 'admin') || [],
          participants: groupMetadata.participants || [],
          pending: [],
          banned: []
        }
      };

      // Atualizar no banco de dados
      await this.groupService.updateGroup(groupJid, updateData);
      
      console.log(`✅ [BotGroupEntryServiceV2] Informações do grupo ${groupJid} atualizadas`);
      
    } catch (error) {
      console.error(`❌ [BotGroupEntryServiceV2] Erro ao atualizar grupo ${groupJid}:`, error);
    }
  }

  /**
   * 👋 Enviar mensagem de saudação/apresentação
   */
  private async sendWelcomeMessage(sock: WASocket, groupJid: string, groupName: string): Promise<void> {
    try {
      console.log(`👋 [BotGroupEntryServiceV2] Enviando mensagem de saudação para ${groupJid}...`);
      
      // ✅ MENSAGEM PERSONALIZADA AMANDA COM FOTO
      const welcomeMessage = `✨ Nome/apelido: Amanda ou amandinha\n` +
        `🎂 Idade: 27\n` +
        `🏡 Onde mora: Zn\n` +
        `🎯 O que mais curte: Gastar dinheiro de homem trouxa\n` +
        `🌈 Sexualidade: Bi sex uau\n` +
        `💞 Relacionamento: Não mono\n` +
        `📩 Privado: ON/OFF: depende`;
      
      // Detectar automaticamente a imagem de perfil
      const fs = require('fs');
      const possiblePaths = ['./media/perfil.jpeg', './media/perfil.jpg'];
      const imagePath = possiblePaths.find(path => fs.existsSync(path)) || './media/perfil.jpg';

      // Enviar mensagem com imagem
      try {
        if (fs.existsSync(imagePath)) {
          const imageBuffer = fs.readFileSync(imagePath);
          await sock.sendMessage(groupJid, {
            image: imageBuffer,
            caption: welcomeMessage
          });
          console.log(`✅ [BotGroupEntryServiceV2] Mensagem com imagem enviada para ${groupJid}`);
        } else {
          console.warn(`⚠️ [BotGroupEntryServiceV2] Imagem não encontrada: ${imagePath} - enviando apenas texto`);
          await sock.sendMessage(groupJid, { text: welcomeMessage });
        }
      } catch (imageError) {
        console.error(`❌ [BotGroupEntryServiceV2] Erro ao enviar imagem:`, imageError);
        // Fallback para texto apenas
        await sock.sendMessage(groupJid, { text: welcomeMessage });
      }

      console.log(`✅ [BotGroupEntryServiceV2] Mensagem de saudação enviada para ${groupJid} (personalizada)`);
      
    } catch (error) {
      console.error(`❌ [BotGroupEntryServiceV2] Erro ao enviar mensagem de saudação:`, error);
    }
  }

  /**
   * 📊 Atualizar estatísticas do grupo
   */
  private async updateGroupStats(sock: WASocket, groupJid: string): Promise<void> {
    try {
      console.log(`📊 [BotGroupEntryServiceV2] Atualizando estatísticas do grupo ${groupJid}...`);
      
      // Obter metadados do grupo
      const groupMetadata = await sock.groupMetadata(groupJid);
      
      // Atualizar estatísticas
      const statsUpdate = {
        totalMembers: groupMetadata.participants?.length || 0,
        totalAdmins: groupMetadata.participants?.filter((p: any) => p.admin === 'admin')?.length || 0,
        lastActivity: new Date(),
        isActive: true
      };

      await this.groupService.updateGroup(groupJid, { stats: statsUpdate });
      
      console.log(`✅ [BotGroupEntryServiceV2] Estatísticas do grupo ${groupJid} atualizadas`);
      
    } catch (error) {
      console.error(`❌ [BotGroupEntryServiceV2] Erro ao atualizar estatísticas:`, error);
    }
  }

  /**
   * 🔍 Verificar se bot é admin do grupo
   */
  private async isBotAdmin(sock: WASocket, groupJid: string): Promise<boolean> {
    try {
      const groupMetadata = await sock.groupMetadata(groupJid);
      const botParticipant = groupMetadata.participants?.find((p: any) => p.id === this.botJid);
      return botParticipant?.admin === 'admin';
    } catch (error) {
      console.error(`❌ [BotGroupEntryServiceV2] Erro ao verificar se bot é admin:`, error);
      return false;
    }
  }

  /**
   * 🤖 Processar quando bot é adicionado a um grupo específico
   */
  private async handleBotAddedToGroup(sock: WASocket, groupId: string): Promise<void> {
    try {
      console.log(`🤖 [BotGroupEntryServiceV2] Bot foi adicionado ao grupo ${groupId}`);
      
      // Obter informações do grupo
      const groupMetadata = await sock.groupMetadata(groupId);
      const groupName = groupMetadata.subject || 'Grupo';
      
      console.log(`📋 [BotGroupEntryServiceV2] Processando entrada do bot no grupo: ${groupName} (${groupId})`);

      // 1. Verificar se grupo já existe no banco de dados
      const existingGroup = await this.groupService.getOrCreateGroup(groupId);
      
      if (existingGroup) {
        console.log(`📋 [BotGroupEntryServiceV2] Grupo ${groupId} já existe no banco de dados`);
        
        // Atualizar informações do grupo
        await this.updateGroupInformation(sock, groupId, groupMetadata);
      } else {
        console.log(`🆕 [BotGroupEntryServiceV2] Criando novo grupo ${groupId} no banco de dados`);
        
        // Criar novo grupo
        await this.createNewGroup(sock, groupId, groupMetadata);
      }

      // 2. Enviar mensagem de saudação/apresentação
      await this.sendWelcomeMessage(sock, groupId, groupName);

      // 3. Atualizar estatísticas
      await this.updateGroupStats(sock, groupId);

      console.log(`✅ [BotGroupEntryServiceV2] Processamento completo para grupo ${groupId}`);

    } catch (error) {
      console.error(`❌ [BotGroupEntryServiceV2] Erro ao processar entrada do bot no grupo ${groupId}:`, error);
    }
  }

  /**
   * 🔍 Verificar grupos onde o bot está presente
   */
  private async checkBotGroups(sock: WASocket): Promise<void> {
    try {
      console.log('🔍 [BotGroupEntryServiceV2] Verificando grupos onde o bot está presente...');
      
      // Obter todos os grupos do bot
      const groups = await sock.groupFetchAllParticipating();
      
      console.log(`📊 [BotGroupEntryServiceV2] Bot está em ${Object.keys(groups).length} grupos`);
      
      // Processar cada grupo
      for (const [groupId, groupData] of Object.entries(groups)) {
        console.log(`🔍 [BotGroupEntryServiceV2] Verificando grupo: ${groupData.subject} (${groupId})`);
        
        // Verificar se grupo existe no banco
        const existingGroup = await this.groupService.getOrCreateGroup(groupId);
        
        if (!existingGroup) {
          console.log(`🆕 [BotGroupEntryServiceV2] Grupo ${groupId} não existe no banco - criando...`);
          await this.createNewGroup(sock, groupId, groupData);
        } else {
          console.log(`✅ [BotGroupEntryServiceV2] Grupo ${groupId} já existe no banco`);
        }
      }
      
      console.log('✅ [BotGroupEntryServiceV2] Verificação de grupos concluída');
      
    } catch (error) {
      console.error('❌ [BotGroupEntryServiceV2] Erro ao verificar grupos:', error);
    }
  }

  /**
   * 🧹 Limpar recursos
   */
  public async cleanup(): Promise<void> {
    try {
      console.log('🧹 [BotGroupEntryServiceV2] Limpando recursos...');
      this.isInitialized = false;
      console.log('✅ [BotGroupEntryServiceV2] Recursos limpos');
    } catch (error) {
      console.error('❌ [BotGroupEntryServiceV2] Erro ao limpar recursos:', error);
    }
  }
}
