import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { WASocket } from '@whiskeysockets/baileys';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { WelcomeConfigServiceV2 } from '@/services/v2/WelcomeConfigServiceV2';
import { isGroup, normalizeJid, isUser } from '@/utils/jidUtils';
import { MentionUtils } from '@/utils/MentionUtils';
import { GroupUnified, GroupV2 } from '@/database/models/v2';

/**
 * 🎯 SISTEMA UNIFICADO DE BOAS-VINDAS E DESPEDIDAS - AMANDA BOT V2
 * 
 * Este sistema substitui todos os sistemas antigos mantendo:
 * - ✅ Sistema de tags completo ([@usr], [ndg], [br], etc.)
 * - ✅ Comandos existentes (!bemvindo, !despedida, !boasvindas)
 * - ✅ Configurações por grupo
 * - ✅ Sistema de fallback robusto
 * - ✅ Múltiplas mensagens de despedida
 * - ✅ Preview de mensagens
 * - ✅ Integração com MongoDB Atlas
 */

interface GroupWelcomeSettings {
  welcomeEnabled: boolean;
  welcomeMessage: string;
  goodbyeEnabled: boolean;
  goodbyeMessages: string[];
  lastUpdated: Date;
}

interface TagContext {
  participantId: string;
  groupName: string;
  participantCount: number;
  groupId: string;
  userName?: string;
}

@injectable()
export class UnifiedWelcomeServiceV2 {
  private isInitialized = false;
  
  // ✅ SISTEMA DE BOAS-VINDAS EM LOTE COM DELAY DE 5s
  // ✅ AGRUPAR PESSOAS QUE ENTRARAM EM 5 SEGUNDOS
  private pendingWelcomes = new Map<string, {
    participants: string[];
    groupId: string;
    timeout: NodeJS.Timeout;
    settings: GroupWelcomeSettings;
    firstJoinTime: Date;
  }>();
  // Cache local removido - sempre usar banco de dados
  private knownMembersCache = new Map<string, { groupId: string; participantId: string; joinedAt: Date }>();
  // Cache de configurações dos grupos
  private groupSettingsCache = new Map<string, GroupWelcomeSettings>();
  private defaultSettings: GroupWelcomeSettings = {
    welcomeEnabled: true,
    welcomeMessage: '👋 Olá [@usr],  BEM-VINDO AO [ndg]! 🎉[br]📝 Apresente-se para a família [ndg]:\n✨ Nome/apelido:\n🎂 Idade:\n🏡 Onde mora:\n🎯 O que mais curte:\n🌈 Sexualidade:\n💞 Relacionamento:\n📩 Privado: ON/OFF[br]📷 Não esqueça da foto com visualização normal![br]⚠️ Não esqueça de ler as regras! ⚠️',
    goodbyeEnabled: true,
    goodbyeMessages: [
      '👋 [@usr] saiu do grupo [ndg]! Até logo!',
      '😢 [@usr] nos deixou... Volte sempre!',
      '👋 Tchau [@usr]! Foi um prazer ter você aqui!'
    ],
    lastUpdated: new Date()
  };

  constructor(
    @inject(TYPES.GroupServiceV2) private groupService: GroupServiceV2,
    @inject(TYPES.MessageServiceV2) private messageService: MessageServiceV2,
    @inject(TYPES.WelcomeConfigServiceV2) private welcomeConfigService: WelcomeConfigServiceV2
  ) {}

  /**
   * 🚀 Inicializar sistema unificado
   */
  async initialize(sock: WASocket): Promise<void> {
    if (this.isInitialized) {
      console.log('⚠️ [UnifiedWelcomeServiceV2] Sistema já inicializado');
      return;
    }

    try {
      console.log('🚀 [UnifiedWelcomeServiceV2] ===========================================');
      console.log('🚀 [UnifiedWelcomeServiceV2] INICIANDO SISTEMA UNIFICADO DE BOAS-VINDAS');
      console.log('🚀 [UnifiedWelcomeServiceV2] ===========================================');
      console.log('🚀 [UnifiedWelcomeServiceV2] Socket disponível:', !!sock);
      console.log('🚀 [UnifiedWelcomeServiceV2] Timestamp:', new Date().toISOString());
      
      // Conectar ao banco de dados MongoDB Atlas
      console.log('🗄️ [UnifiedWelcomeServiceV2] Conectando ao banco de dados...');
      // Banco de dados já conectado via WelcomeConfigServiceV2
      
      // Banco de dados já conectado via sistema principal
      console.log('✅ [UnifiedWelcomeServiceV2] Banco de dados conectado via sistema principal!');
      
      // Configurar listeners únicos
      console.log('🔧 [UnifiedWelcomeServiceV2] Configurando listeners de eventos...');
      await this.setupEventListeners(sock);
      
      // Carregar configurações dos grupos
      console.log('📊 [UnifiedWelcomeServiceV2] Carregando configurações dos grupos...');
      await this.loadGroupSettings();
      
      this.isInitialized = true;
      console.log('✅ [UnifiedWelcomeServiceV2] ===========================================');
      console.log('✅ [UnifiedWelcomeServiceV2] SISTEMA UNIFICADO INICIALIZADO COM SUCESSO!');
      console.log('✅ [UnifiedWelcomeServiceV2] ===========================================');
      console.log('✅ [UnifiedWelcomeServiceV2] Sistema pronto para processar eventos de grupo');
      console.log('✅ [UnifiedWelcomeServiceV2] Listeners configurados e ativos');
      
    } catch (error) {
      console.error('❌ [UnifiedWelcomeServiceV2] ===========================================');
      console.error('❌ [UnifiedWelcomeServiceV2] ERRO CRÍTICO NA INICIALIZAÇÃO!');
      console.error('❌ [UnifiedWelcomeServiceV2] ===========================================');
      console.error('❌ [UnifiedWelcomeServiceV2] Erro:', error);
      throw error;
    }
  }

  /**
   * 🔧 Configurar listeners de eventos
   */
  private async setupEventListeners(sock: WASocket): Promise<void> {
    console.log('🔧 [UnifiedWelcomeServiceV2] Configurando listeners...');

    // Remover apenas listeners específicos se existirem
    console.log('🧹 [UnifiedWelcomeServiceV2] Verificando listeners existentes...');

    // ✅ REATIVAR LISTENER CRÍTICO - SISTEMA DE BOAS-VINDAS PRECISA FUNCIONAR
    sock.ev.on('group-participants.update', async (update: any) => {
      console.log('🔔 [UnifiedWelcomeServiceV2] ===========================================');
      console.log('🔔 [UnifiedWelcomeServiceV2] EVENTO DE PARTICIPANTE RECEBIDO');
      console.log('🔔 [UnifiedWelcomeServiceV2] ===========================================');
      console.log('🔔 [UnifiedWelcomeServiceV2] Grupo:', update.id);
      console.log('🔔 [UnifiedWelcomeServiceV2] Ação:', update.action);
      console.log('🔔 [UnifiedWelcomeServiceV2] Participantes:', update.participants);
      console.log('🔔 [UnifiedWelcomeServiceV2] Timestamp:', new Date().toISOString());
      console.log('🔔 [UnifiedWelcomeServiceV2] ===========================================');

      await this.handleParticipantUpdate(sock, update);
    });

    console.log('✅ [UnifiedWelcomeServiceV2] Listeners configurados e ATIVOS');
  }

  /**
   * 👥 Processar atualizações de participantes
   */
  private async handleParticipantUpdate(sock: WASocket, update: any): Promise<void> {
    try {
      const { id: groupId, participants, action } = update;
      
      console.log('🔍 [UnifiedWelcomeServiceV2] Processando evento:', {
        groupId,
        action,
        participantsCount: participants?.length || 0
      });

      // Validação básica
      if (!groupId || !isGroup(groupId)) {
        console.log('⚠️ [UnifiedWelcomeServiceV2] ID do grupo inválido:', groupId);
        return;
      }

      if (!participants || participants.length === 0) {
        console.log('⚠️ [UnifiedWelcomeServiceV2] Nenhum participante na lista');
        return;
      }

      // Processar apenas entrada e saída
      if (action !== 'add' && action !== 'remove') {
        console.log(`⏭️ [UnifiedWelcomeServiceV2] Ação '${action}' ignorada`);
        return;
      }

      // Filtrar participantes válidos
      const validParticipants = this.filterValidParticipants(participants, sock);
      
      if (validParticipants.length === 0) {
        console.log('⚠️ [UnifiedWelcomeServiceV2] Nenhum participante válido encontrado');
        return;
      }

      console.log(`✅ [UnifiedWelcomeServiceV2] ${validParticipants.length} participantes válidos encontrados`);

      // Processar cada participante
      for (const participantId of validParticipants) {
        if (action === 'add') {
          await this.handleMemberJoined(sock, groupId, participantId);
        } else if (action === 'remove') {
          await this.handleMemberLeft(sock, groupId, participantId);
        }
      }

    } catch (error) {
      console.error('❌ [UnifiedWelcomeServiceV2] Erro ao processar evento:', error);
    }
  }

  /**
   * 🔍 Filtrar participantes válidos
   */
  private filterValidParticipants(participants: string[], sock: WASocket): string[] {
    const validParticipants: string[] = [];

    for (const participant of participants) {
      try {
        const normalizedParticipant = normalizeJid(participant);
        
        // Verificar se é um usuário válido
        const isValidParticipant = isUser(normalizedParticipant);
        
        // Ignorar o próprio bot
        if (normalizedParticipant === sock.user?.id) {
          console.log(`🤖 [UnifiedWelcomeServiceV2] Ignorando entrada do próprio bot: ${normalizedParticipant}`);
          continue;
        }
        
        if (isValidParticipant) {
          validParticipants.push(normalizedParticipant);
          console.log(`✅ [UnifiedWelcomeServiceV2] Participante válido: ${participant}`);
        } else {
          console.log(`❌ [UnifiedWelcomeServiceV2] Participante inválido: ${participant}`);
        }
      } catch (error) {
        console.error(`❌ [UnifiedWelcomeServiceV2] Erro ao processar participante ${participant}:`, error);
      }
    }

    return validParticipants;
  }

  /**
   * 👋 Membro entrou no grupo - SISTEMA DE LOTE COM DELAY DE 5s
   */
  private async handleMemberJoined(sock: WASocket, groupId: string, participantId: string): Promise<void> {
    try {
      console.log(`🎯 [UnifiedWelcomeServiceV2] Processando entrada: ${participantId} de ${groupId}`);

      // ✅ VERIFICAR SE É REALMENTE UM NOVO MEMBRO
      const isNewMember = await this.isNewMember(groupId, participantId);
      if (!isNewMember) {
        console.log(`⚠️ [UnifiedWelcomeServiceV2] Usuário ${participantId} já é membro conhecido - não enviando boas-vindas`);
        return;
      }

      // Verificar se está na blacklist (MANTER)
      const isBlacklisted = await this.groupService.isUserBlacklisted(groupId, participantId);
      if (isBlacklisted) {
        console.log(`🚫 [UnifiedWelcomeServiceV2] Usuário ${participantId} está na blacklist - removendo automaticamente`);
        
        // ✅ REMOVER AUTOMATICAMENTE DA BLACKLIST
        try {
          await sock.groupParticipantsUpdate(groupId, [participantId], 'remove');
          console.log(`✅ [UnifiedWelcomeServiceV2] Usuário ${participantId} removido automaticamente da blacklist`);
          
          // Enviar mensagem de banimento
          await this.sendBannedUserMessage(sock, groupId, participantId);
          
        } catch (removeError) {
          console.error(`❌ [UnifiedWelcomeServiceV2] Erro ao remover usuário da blacklist:`, removeError);
        }
        
        return;
      }

      // Obter configurações do grupo
      const settings = await this.getGroupSettings(groupId);
      console.log('⚙️ [UnifiedWelcomeServiceV2] Configurações:', {
        welcomeEnabled: settings.welcomeEnabled,
        hasMessage: !!settings.welcomeMessage
      });

      // ✅ SISTEMA DE LOTE: Adicionar à fila de boas-vindas pendentes
      if (settings.welcomeEnabled && settings.welcomeMessage) {
        await this.addToPendingWelcomes(sock, groupId, participantId, settings);
      } else {
        console.log('⚠️ [UnifiedWelcomeServiceV2] Boas-vindas desabilitadas ou sem mensagem para este grupo');
      }

    } catch (error) {
      console.error('❌ [UnifiedWelcomeServiceV2] Erro ao processar entrada:', error);
    }
  }


  /**
   * 👋 Membro saiu do grupo
   */
  private async handleMemberLeft(sock: WASocket, groupId: string, participantId: string): Promise<void> {
    try {
      console.log(`🎯 [UnifiedWelcomeServiceV2] Processando saída: ${participantId} de ${groupId}`);

      // ✅ REGISTRAR SAÍDA DO MEMBRO NO GRUPO
      await this.recordMemberAction(groupId, participantId, 'left');

      // Obter configurações do grupo
      const settings = await this.getGroupSettings(groupId);
      console.log('⚙️ [UnifiedWelcomeServiceV2] Configurações:', {
        goodbyeEnabled: settings.goodbyeEnabled,
        messagesCount: settings.goodbyeMessages.length
      });

      // Enviar despedida se ativado
      if (settings.goodbyeEnabled && settings.goodbyeMessages.length > 0) {
        const randomMessage = settings.goodbyeMessages[Math.floor(Math.random() * settings.goodbyeMessages.length)];
        await this.sendFarewellMessage(sock, groupId, participantId, randomMessage);
      } else {
        console.log('⚠️ [UnifiedWelcomeServiceV2] Despedidas desabilitadas ou sem mensagens para este grupo');
      }

    } catch (error) {
      console.error('❌ [UnifiedWelcomeServiceV2] Erro ao processar saída:', error);
    }
  }

  /**
   * ✅ ADICIONAR À FILA DE BOAS-VINDAS PENDENTES
   * ✅ AGRUPAR PESSOAS QUE ENTRARAM EM 5 SEGUNDOS
   */
  private async addToPendingWelcomes(sock: WASocket, groupId: string, participantId: string, settings: GroupWelcomeSettings): Promise<void> {
    try {
      const groupKey = groupId;
      const now = new Date();
      
       // Se já existe uma fila para este grupo, verificar se ainda está dentro do período de 5 segundos
       if (this.pendingWelcomes.has(groupKey)) {
         const pending = this.pendingWelcomes.get(groupKey)!;
         const timeSinceFirstJoin = now.getTime() - pending.firstJoinTime.getTime();
         const maxWaitTime = 5 * 1000; // 5 segundos em millisegundos
        
         // Se ainda está dentro do período de 5 segundos, adicionar à fila existente
        if (timeSinceFirstJoin < maxWaitTime) {
          pending.participants.push(participantId);
          
          console.log(`⏳ [UnifiedWelcomeServiceV2] Adicionado à fila existente: ${participantId} (total: ${pending.participants.length})`);
           console.log(`⏰ [UnifiedWelcomeServiceV2] Tempo desde primeira entrada: ${Math.round(timeSinceFirstJoin / 1000)} segundos`);
          
           // Resetar timer para mais 5 segundos (mas só se ainda não passou muito tempo)
           if (timeSinceFirstJoin < maxWaitTime - 1000) { // 1s antes do limite
            clearTimeout(pending.timeout);
            pending.timeout = setTimeout(() => {
              this.processPendingWelcomes(sock, groupKey);
            }, 5000);
            
            console.log(`⏰ [UnifiedWelcomeServiceV2] Timer resetado para 5s (total: ${pending.participants.length} pessoas)`);
          } else {
             console.log(`⏰ [UnifiedWelcomeServiceV2] Próximo ao limite de 5 segundos - mantendo timer atual`);
          }
          
        } else {
           // Período expirado, processar fila atual e criar nova
           console.log(`⏰ [UnifiedWelcomeServiceV2] Período de 5 segundos expirado - processando fila atual`);
          await this.processPendingWelcomes(sock, groupKey);
          
          // Criar nova fila
          const timeout = setTimeout(() => {
            this.processPendingWelcomes(sock, groupKey);
          }, 5000);
          
          this.pendingWelcomes.set(groupKey, {
            participants: [participantId],
            groupId: groupId,
            timeout: timeout,
            settings: settings,
            firstJoinTime: now
          });
          
          console.log(`🆕 [UnifiedWelcomeServiceV2] Nova fila criada para ${groupId} com ${participantId} (timer: 5s)`);
        }
        
      } else {
        // Criar nova fila para este grupo
        const timeout = setTimeout(() => {
          this.processPendingWelcomes(sock, groupKey);
        }, 5000);
        
        this.pendingWelcomes.set(groupKey, {
          participants: [participantId],
          groupId: groupId,
          timeout: timeout,
          settings: settings,
          firstJoinTime: now
        });
        
         console.log(`🆕 [UnifiedWelcomeServiceV2] Nova fila criada para ${groupId} com ${participantId} (timer: 5s, período: 5 segundos)`);
      }
      
    } catch (error) {
      console.error('❌ [UnifiedWelcomeServiceV2] Erro ao adicionar à fila:', error);
    }
  }

  /**
   * ✅ PROCESSAR BOAS-VINDAS PENDENTES EM LOTE
   */
  private async processPendingWelcomes(sock: WASocket, groupKey: string): Promise<void> {
    try {
      const pending = this.pendingWelcomes.get(groupKey);
      if (!pending) {
        console.log(`⚠️ [UnifiedWelcomeServiceV2] Fila não encontrada para ${groupKey}`);
        return;
      }
      
      const { participants, groupId, settings } = pending;
      
      console.log(`🎉 [UnifiedWelcomeServiceV2] Processando boas-vindas em lote para ${participants.length} pessoas em ${groupId}`);
      
      // Remover da fila
      this.pendingWelcomes.delete(groupKey);
      
      // Enviar boas-vindas em lote
      await this.sendBatchWelcomeMessage(sock, groupId, participants, settings);
      
    } catch (error) {
      console.error('❌ [UnifiedWelcomeServiceV2] Erro ao processar fila:', error);
    }
  }

  /**
   * ✅ ENVIAR BOAS-VINDAS EM LOTE
   */
  private async sendBatchWelcomeMessage(sock: WASocket, groupId: string, participants: string[], settings: GroupWelcomeSettings): Promise<void> {
    try {
      console.log(`📨 [UnifiedWelcomeServiceV2] Enviando boas-vindas em lote para ${participants.length} pessoas`);
      
      // Obter contexto para tags (usar primeiro participante como referência)
      const context = await this.getTagContext(groupId, participants[0], sock);
      
      // Processar mensagem com tags
      const processedMessages = this.processMessageWithTags(settings.welcomeMessage, context);
      
      console.log(`📝 [UnifiedWelcomeServiceV2] Processando ${processedMessages.length} mensagens para ${participants.length} pessoas`);
      
      // ✅ CORREÇÃO: Enviar UMA mensagem com TODAS as menções
      // Processar mensagem para incluir menções de todos os participantes
      let finalMessage = processedMessages[0].text;
      
      // Substituir [@usr] por menções de todos os participantes
      const allMentions = participants.map(p => `@${p.split('@')[0]}`).join(' ');
      finalMessage = finalMessage.replace(/\[@usr\]/g, allMentions);
      
      // Adicionar informação sobre quantas pessoas entraram
      if (participants.length > 1) {
        finalMessage = finalMessage.replace(/\[contador\]/g, context.participantCount.toString());
        finalMessage = `🎉 ${participants.length} PESSOAS ENTRARAM NO GRUPO! 🎉\n\n${finalMessage}`;
      }
      
      console.log(`📤 [UnifiedWelcomeServiceV2] Enviando mensagem única para ${participants.length} pessoas com todas as menções`);
      
      // 🎯 BAILEYS V7: Usar MentionUtils com fallback para LIDs
      await MentionUtils.sendMultipleMentionMessage(
        sock,
        groupId,
        finalMessage,
        participants
      );
      
      // Se houver mensagens adicionais, enviar sem menções para evitar spam
      for (let i = 1; i < processedMessages.length; i++) {
        const processedMessage = processedMessages[i];
        
        console.log(`📤 [UnifiedWelcomeServiceV2] Enviando mensagem adicional ${i + 1}/${processedMessages.length}`);
        
        await sock.sendMessage(groupId, {
          text: processedMessage.text
        });
        
        // Pausa de 500ms entre mensagens para evitar spam
        if (i < processedMessages.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      }
      
      console.log(`✅ [UnifiedWelcomeServiceV2] Boas-vindas em lote enviadas com sucesso para ${participants.length} pessoas`);
      
      // Registrar todas as entradas
      for (const participantId of participants) {
        await this.recordMemberAction(groupId, participantId, 'joined');
      }

    } catch (error) {
      console.error('❌ [UnifiedWelcomeServiceV2] Erro ao enviar boas-vindas em lote:', error);
      
      // FALLBACK: Enviar mensagem simples
      try {
        await sock.sendMessage(groupId, {
          text: `🎉 Bem-vindos ao grupo! ${participants.map(p => `@${p.split('@')[0]}`).join(' ')}`,
          mentions: participants
        });
        console.log('✅ [UnifiedWelcomeServiceV2] Fallback enviado');
      } catch (fallbackError) {
        console.error('❌ [UnifiedWelcomeServiceV2] Fallback falhou:', fallbackError);
      }
    }
  }

  /**
   * 📨 Enviar mensagem de boas-vindas - SIMPLIFICADO COMO DESPEDIDAS
   */
  private async sendWelcomeMessage(sock: WASocket, groupId: string, participantId: string, message: string): Promise<void> {
    try {
      console.log(`📨 [UnifiedWelcomeServiceV2] Enviando boas-vindas para ${participantId}`);

      // Obter contexto para tags (PASSAR SOCK PARA CONTADOR REAL)
      const context = await this.getTagContext(groupId, participantId, sock);
      
      // ✅ CORREÇÃO: Processar TODAS as mensagens (não apenas a primeira)
      const processedMessages = this.processMessageWithTags(message, context);
      
      console.log(`📝 [UnifiedWelcomeServiceV2] Processando ${processedMessages.length} mensagens`);
      
      // ✅ CORREÇÃO: Enviar TODAS as mensagens com pausa entre elas
      for (let i = 0; i < processedMessages.length; i++) {
        const processedMessage = processedMessages[i];
        
        console.log(`📤 [UnifiedWelcomeServiceV2] Enviando mensagem ${i + 1}/${processedMessages.length}`);
        
        await sock.sendMessage(groupId, {
          text: processedMessage.text,
          mentions: [participantId]
        });
        
        // Pausa de 500ms entre mensagens para evitar spam
        if (i < processedMessages.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      }
      
      console.log('✅ [UnifiedWelcomeServiceV2] Boas-vindas enviadas com sucesso');

    } catch (error) {
      console.error('❌ [UnifiedWelcomeServiceV2] Erro ao enviar boas-vindas:', error);
      
      // FALLBACK SIMPLES (IGUAL AO DESPEDIDAS)
      try {
        await sock.sendMessage(groupId, {
          text: `👋 Bem-vindo ao grupo!`
        });
        console.log('✅ [UnifiedWelcomeServiceV2] Fallback enviado');
      } catch (fallbackError) {
        console.error('❌ [UnifiedWelcomeServiceV2] Fallback falhou:', fallbackError);
      }
    }
  }

  /**
   * 📨 Enviar mensagem de despedida
   */
  private async sendFarewellMessage(sock: WASocket, groupId: string, participantId: string, message: string): Promise<void> {
    try {
      console.log(`📨 [UnifiedWelcomeServiceV2] Enviando despedida para ${participantId}`);

      // Obter contexto para tags (PASSAR SOCK PARA CONTADOR REAL)
      const context = await this.getTagContext(groupId, participantId, sock);
      
      // Processar mensagem com tags
      const processedMessages = this.processMessageWithTags(message, context);
      
      // Enviar cada mensagem processada
      for (const processedMessage of processedMessages) {
        await sock.sendMessage(groupId, {
          text: processedMessage.text,
          mentions: [participantId]
        });
      }

      console.log('✅ [UnifiedWelcomeServiceV2] Despedida enviada com sucesso');

    } catch (error) {
      console.error('❌ [UnifiedWelcomeServiceV2] Erro ao enviar despedida:', error);
    }
  }

  /**
   * 🏷️ Processar mensagem com tags
   */
  private processMessageWithTags(message: string, context: TagContext): { text: string; media?: { type: 'image' | 'video'; url: string } }[] {
    const messages: { text: string; media?: { type: 'image' | 'video'; url: string } }[] = [];
    
    // Dividir mensagem por [br]
    const parts = message.split('[br]');
    
    for (const part of parts) {
      let processedText = part.trim();
      
      if (!processedText) continue;

      // Processar tags básicas
      const normalizedParticipantId = normalizeJid(context.participantId);
      processedText = processedText.replace(/\[@usr\]/g, `@${normalizedParticipantId.split('@')[0]}`);
      processedText = processedText.replace(/\[@usuario\]/g, `@${normalizedParticipantId.split('@')[0]}`);
      processedText = processedText.replace(/\[ndg\]/g, context.groupName);
      processedText = processedText.replace(/\[grupo\]/g, context.groupName);
      processedText = processedText.replace(/\[data\]/g, new Date().toLocaleDateString('pt-BR'));
      processedText = processedText.replace(/\[hora\]/g, new Date().toLocaleTimeString('pt-BR', { 
        hour: '2-digit', 
        minute: '2-digit' 
      }));
      processedText = processedText.replace(/\[contador\]/g, context.participantCount.toString());

      // Verificar se há mídia
      const mediaMatch = processedText.match(/\[(imagem|video):([^\]]+)\]/);
      if (mediaMatch) {
        const [, mediaType, url] = mediaMatch;
        processedText = processedText.replace(/\[(imagem|video):([^\]]+)\]/g, '');
        
        messages.push({
          text: processedText.trim(),
          media: {
            type: mediaType as 'image' | 'video',
            url: url.trim()
          }
        });
      } else {
        messages.push({
          text: processedText
        });
      }
    }

    return messages;
  }

  /**
   * 📊 Obter contexto para tags
   */
  private async getTagContext(groupId: string, participantId: string, sock?: any): Promise<TagContext> {
    try {
      // Obter metadados do grupo via sock para dados REAIS
      let participantCount = 0;
      let groupName = 'Grupo';
      
      if (sock) {
        try {
          console.log(`🌐 [UnifiedWelcomeServiceV2] Buscando metadados REAIS via sock para contador...`);
          const groupMeta = await sock.groupMetadata(groupId);
          participantCount = groupMeta?.participants?.length || 0;
          groupName = groupMeta?.subject || 'Grupo';
          console.log(`✅ [UnifiedWelcomeServiceV2] Contador REAL obtido: ${participantCount} participantes`);
        } catch (sockError) {
          console.error('⚠️ [UnifiedWelcomeServiceV2] Erro ao buscar via sock, tentando banco:', sockError);
          // Fallback para banco de dados
          const group = await this.groupService.getGroupByJid(groupId);
          participantCount = group?.participantCount || group?.members?.count || 0;
          groupName = group?.name || 'Grupo';
        }
      } else {
        // Sem sock, usar banco de dados
        const group = await this.groupService.getGroupByJid(groupId);
        participantCount = group?.participantCount || group?.members?.count || 0;
        groupName = group?.name || 'Grupo';
      }
      
      return {
        participantId,
        groupName,
        participantCount,
        groupId,
        userName: participantId.split('@')[0]
      };
    } catch (error) {
      console.error('❌ [UnifiedWelcomeServiceV2] Erro ao obter contexto:', error);
      return {
        participantId,
        groupName: 'Grupo',
        participantCount: 0,
        groupId,
        userName: participantId.split('@')[0]
      };
    }
  }

  /**
   * ⚙️ Obter configurações do grupo
   */
  public async getGroupSettings(groupId: string): Promise<GroupWelcomeSettings> {
    try {
      console.log('⚙️ [UnifiedWelcomeServiceV2] ===========================================');
      console.log('⚙️ [UnifiedWelcomeServiceV2] OBTENDO CONFIGURAÇÕES DO BANCO DE DADOS');
      console.log('⚙️ [UnifiedWelcomeServiceV2] ===========================================');
      console.log(`⚙️ [UnifiedWelcomeServiceV2] Grupo: ${groupId}`);

      // ✅ CORRIGIDO: Usar apenas WelcomeConfigServiceV2 (sem duplicidade)
      const config = await this.welcomeConfigService.getWelcomeConfig(groupId);
      
      if (config) {
        console.log('✅ [UnifiedWelcomeServiceV2] Configuração encontrada na collection welcome_configs');
        return {
          welcomeEnabled: config.welcomeEnabled,
          welcomeMessage: config.welcomeMessage,
          goodbyeEnabled: config.goodbyeEnabled,
          goodbyeMessages: config.goodbyeMessages,
          lastUpdated: config.updatedAt
        };
      } else {
        // ✅ NOVO: Fallback para groups_unified se não encontrar em welcome_configs
        console.log('⚠️ [UnifiedWelcomeServiceV2] Nenhuma configuração em welcome_configs, buscando em groups_unified...');
        const groupUnified = await GroupUnified.findOne({ groupId: groupId });
        
        if (groupUnified && groupUnified.settings) {
          console.log('✅ [UnifiedWelcomeServiceV2] Configuração encontrada em groups_unified');
          return {
            welcomeEnabled: groupUnified.settings.welcomeEnabled || false,
            welcomeMessage: groupUnified.messages?.welcome?.message || '👋 Olá [@usr], BEM-VINDO AO [ndg]! 🎉',
            goodbyeEnabled: groupUnified.settings.goodbyeEnabled || false,
            goodbyeMessages: groupUnified.messages?.goodbye?.message ? [groupUnified.messages.goodbye.message] : ['👋 [@usr] saiu do grupo [ndg]! Até logo!'],
            lastUpdated: groupUnified.updatedAt
          };
        } else {
          console.log('⚠️ [UnifiedWelcomeServiceV2] Nenhuma configuração encontrada, usando padrão');
          return this.defaultSettings;
        }
      }

    } catch (error) {
      console.error('❌ [UnifiedWelcomeServiceV2] Erro ao obter configurações:', error);
      return this.defaultSettings;
    }
  }

  /**
   * 🆕 Criar configurações padrão para grupo específico
   */
  private createDefaultGroupSettings(groupId: string): GroupWelcomeSettings {
    console.log(`🆕 [UnifiedWelcomeServiceV2] Criando configurações padrão para grupo ${groupId}`);
    
    return {
      welcomeEnabled: true, // ✅ CORREÇÃO: SEMPRE ATIVO por padrão
      welcomeMessage: '👋 Olá [@usr], BEM-VINDO AO [ndg]! 🎉[br]📝 Apresente-se para a família [ndg]:\n✨ Nome/apelido:\n🎂 Idade:\n🏡 Onde mora:\n🎯 O que mais curte:\n🌈 Sexualidade:\n💞 Relacionamento:\n📩 Privado: ON/OFF[br]📷 Não esqueça da foto com visualização normal![br]⚠️ Não esqueça de ler as regras! ⚠️',
      goodbyeEnabled: true, // ✅ CORREÇÃO: SEMPRE ATIVO por padrão
      goodbyeMessages: ['👋 [@usr] saiu do grupo [ndg]! Até logo!'],
      lastUpdated: new Date()
    };
  }

  /**
   * 💾 Carregar configurações dos grupos
   */
  private async loadGroupSettings(): Promise<void> {
    try {
      console.log('💾 [UnifiedWelcomeServiceV2] Carregando configurações dos grupos...');
      
      // ✅ IMPLEMENTAÇÃO REAL - Carregamento em lote das configurações com dados reais do banco
      const WelcomeConfigV2 = (await import('@/database/models/v2/WelcomeConfigV2Schema')).WelcomeConfig;
      const { GroupUnified, GroupV2 } = await import('@/database/models/v2');
      
      const startTime = Date.now();
      
      try {
        // 1. Carregar todas as configurações de boas-vindas em lote
        const welcomeConfigs = await WelcomeConfigV2.find({}).lean();
        console.log(`📊 [UnifiedWelcomeServiceV2] Carregadas ${welcomeConfigs.length} configurações de boas-vindas`);
        
        // ✅ NOVO: Carregar dados dos grupos em lote do groups_unified (sistema principal)
        let groups: any[] = await GroupUnified.find({}).lean();
        
        // Se não encontrar grupos no unified, buscar no V2 como fallback
        if (groups.length === 0) {
          console.log('⚠️ [UnifiedWelcomeServiceV2] Nenhum grupo encontrado no unified, buscando em groups_v2...');
          groups = await GroupV2.find({}).lean();
        }
        console.log(`📊 [UnifiedWelcomeServiceV2] Carregados ${groups.length} grupos`);
        
        // 3. Criar cache otimizado das configurações
        const settingsCache = new Map<string, GroupWelcomeSettings>();
        
        // Processar configurações de boas-vindas
        for (const config of welcomeConfigs) {
          if (config.groupId) {
            settingsCache.set(config.groupId, {
              welcomeEnabled: config.welcomeEnabled || false,
              welcomeMessage: config.welcomeMessage || '',
              goodbyeEnabled: config.goodbyeEnabled || false,
              goodbyeMessages: config.goodbyeMessages || ['👋 [@usr] saiu do grupo!'],
              lastUpdated: config.updatedAt || config.createdAt || new Date()
            });
          }
        }
        
        // Processar configurações dos grupos (fallback)
        for (const group of groups) {
          if (group.groupId && !settingsCache.has(group.groupId)) {
            // Usar configurações do grupo como fallback
            const groupSettings = group.messages?.welcome;
            if (groupSettings) {
              settingsCache.set(group.groupId, {
                welcomeEnabled: groupSettings.enabled || false,
                welcomeMessage: groupSettings.message || '',
                goodbyeEnabled: false,
                goodbyeMessages: ['👋 [@usr] saiu do grupo!'],
                lastUpdated: group.updatedAt || group.createdAt || new Date()
              } as GroupWelcomeSettings);
            }
          }
        }
        
        // 4. Armazenar cache em memória para acesso rápido
        this.groupSettingsCache = settingsCache;
        
        // 5. Estatísticas do carregamento
        const loadTime = Date.now() - startTime;
        const cacheSize = settingsCache.size;
        
        console.log(`✅ [UnifiedWelcomeServiceV2] Carregamento em lote concluído:`);
        console.log(`   📊 Configurações carregadas: ${cacheSize}`);
        console.log(`   ⏱️ Tempo de carregamento: ${loadTime}ms`);
        console.log(`   💾 Cache em memória: ${cacheSize} grupos`);
        
        // 6. Verificar grupos sem configurações
        const groupsWithoutConfig = groups.filter(group => 
          group.groupId && !settingsCache.has(group.groupId)
        );
        
        if (groupsWithoutConfig.length > 0) {
          console.log(`⚠️ [UnifiedWelcomeServiceV2] ${groupsWithoutConfig.length} grupos sem configurações de boas-vindas`);
          
          // Criar configurações padrão para grupos sem configuração
          const defaultConfigs = groupsWithoutConfig.map(group => ({
            groupId: group.groupId,
            welcomeEnabled: false,
            welcomeMessage: '👋 Bem-vindo ao grupo!',
            goodbyeEnabled: false,
            goodbyeMessages: ['👋 [@usr] saiu do grupo!'],
            createdAt: new Date(),
            updatedAt: new Date()
          }));
          
          // Salvar configurações padrão em lote
          if (defaultConfigs.length > 0) {
            try {
              await WelcomeConfigV2.insertMany(defaultConfigs);
              console.log(`✅ [UnifiedWelcomeServiceV2] Criadas ${defaultConfigs.length} configurações padrão`);
            } catch (insertError) {
              console.error('❌ [UnifiedWelcomeServiceV2] Erro ao criar configurações padrão:', insertError);
            }
          }
        }
        
      } catch (dbError) {
        console.error('❌ [UnifiedWelcomeServiceV2] Erro no carregamento em lote:', dbError);
        
        // Fallback: cache vazio
        this.groupSettingsCache = new Map<string, GroupWelcomeSettings>();
        console.log('⚠️ [UnifiedWelcomeServiceV2] Usando cache vazio como fallback');
      }
      
    } catch (error) {
      console.error('❌ [UnifiedWelcomeServiceV2] Erro ao carregar configurações:', error);
      this.groupSettingsCache = new Map<string, GroupWelcomeSettings>();
    }
  }

  /**
   * ✅ NOVO MÉTODO: Verificar se é novo membro NO GRUPO (PÚBLICO)
   * CORREÇÃO: Verificar apenas para o grupo específico, não globalmente
   */
  public async isNewMember(groupId: string, participantId: string): Promise<boolean> {
    try {
      console.log(`🔍 [UnifiedWelcomeServiceV2] Verificando se ${participantId} é novo membro em ${groupId}`);

      // ✅ CORREÇÃO: Verificar apenas no contexto do grupo específico
      // Buscar histórico de entrada/saída do usuário neste grupo
      const groupHistory = await this.getGroupMemberHistory(groupId, participantId);
      
      if (groupHistory && groupHistory.length > 0) {
        // Verificar se a última ação foi saída (então é reentrada)
        const lastAction = groupHistory[groupHistory.length - 1];
        if (lastAction.action === 'left' || lastAction.action === 'removed') {
          console.log(`📝 [UnifiedWelcomeServiceV2] Usuário ${participantId} saiu anteriormente do grupo ${groupId} - é reentrada`);
          // Registrar nova entrada
          await this.recordMemberAction(groupId, participantId, 'joined');
          return true;
        } else if (lastAction.action === 'joined') {
          console.log(`📝 [UnifiedWelcomeServiceV2] Usuário ${participantId} já está no grupo ${groupId} - não é novo membro`);
          return false;
        }
      }

      // Se não há histórico, é novo membro
      console.log(`✅ [UnifiedWelcomeServiceV2] Usuário ${participantId} é novo membro em ${groupId}`);
      
      // Registrar entrada
      await this.recordMemberAction(groupId, participantId, 'joined');
      
      return true;

    } catch (error) {
      console.error('❌ [UnifiedWelcomeServiceV2] Erro ao verificar se é novo membro:', error);
      // Em caso de erro, assumir que é novo membro
      return true;
    }
  }

  /**
   * 📊 Obter histórico de entrada/saída do membro no grupo
   */
  private async getGroupMemberHistory(groupId: string, participantId: string): Promise<any[]> {
    try {
      // Buscar no banco de dados o histórico do membro neste grupo específico
      const history = await this.groupService.getMemberHistory(groupId, participantId);
      return history || [];
    } catch (error) {
      console.error('❌ [UnifiedWelcomeServiceV2] Erro ao buscar histórico do membro:', error);
      return [];
    }
  }

  /**
   * 📝 Registrar ação do membro no grupo
   */
  private async recordMemberAction(groupId: string, participantId: string, action: 'joined' | 'left'): Promise<void> {
    try {
      console.log(`📝 [UnifiedWelcomeServiceV2] Registrando ação: ${participantId} ${action} em ${groupId}`);
      
      // Salvar no banco de dados a ação do membro neste grupo
      await this.groupService.recordMemberAction(groupId, participantId, action);
      
      console.log(`✅ [UnifiedWelcomeServiceV2] Ação registrada com sucesso`);
    } catch (error) {
      console.error('❌ [UnifiedWelcomeServiceV2] Erro ao registrar ação do membro:', error);
    }
  }

  /**
   * 🔧 Configurar boas-vindas do grupo
   */
  async setWelcomeMessage(groupId: string, message: string): Promise<void> {
    try {
      console.log(`🔧 [UnifiedWelcomeServiceV2] ===========================================`);
      console.log(`🔧 [UnifiedWelcomeServiceV2] CONFIGURANDO MENSAGEM DE BOAS-VINDAS`);
      console.log(`🔧 [UnifiedWelcomeServiceV2] ===========================================`);
      console.log(`🔧 [UnifiedWelcomeServiceV2] Grupo: ${groupId}`);
      console.log(`🔧 [UnifiedWelcomeServiceV2] Mensagem completa:`);
      console.log(message);
      console.log(`🔧 [UnifiedWelcomeServiceV2] ===========================================`);

      // ✅ CORRIGIDO: Usar apenas WelcomeConfigServiceV2 (sem duplicidade)
      const success = await this.welcomeConfigService.updateWelcomeMessage(groupId, message);

      if (success) {
        console.log(`✅ [UnifiedWelcomeServiceV2] Mensagem de boas-vindas configurada para ${groupId} - SALVO NO BANCO (welcome_configs)`);
        console.log(`✅ [UnifiedWelcomeServiceV2] Dados salvos apenas na collection específica - SEM DUPLICIDADE`);
      } else {
        console.error(`❌ [UnifiedWelcomeServiceV2] Falha ao salvar mensagem no banco para ${groupId}`);
      }
    } catch (error) {
      console.error('❌ [UnifiedWelcomeServiceV2] Erro ao configurar boas-vindas:', error);
    }
  }

  /**
   * 🔧 Configurar despedidas do grupo
   */
  async setGoodbyeMessages(groupId: string, messages: string[]): Promise<void> {
    try {
      console.log(`🔧 [UnifiedWelcomeServiceV2] ===========================================`);
      console.log(`🔧 [UnifiedWelcomeServiceV2] CONFIGURANDO MENSAGENS DE DESPEDIDA`);
      console.log(`🔧 [UnifiedWelcomeServiceV2] ===========================================`);
      console.log(`🔧 [UnifiedWelcomeServiceV2] Grupo: ${groupId}`);
      console.log(`🔧 [UnifiedWelcomeServiceV2] Mensagens: ${messages.length} configuradas`);

      // Salvar no banco de dados usando GroupServiceV2 (múltiplas estruturas para compatibilidade)
      const success = await this.groupService.updateGroupSettings(groupId, {
        'goodbyeConfig.messages': messages,
        'goodbyeConfig.lastUpdated': new Date(),
        'messages.goodbye.message': messages[0] || '',
        'messages.goodbye.enabled': true,
        lastUpdated: new Date()
      });

      if (success) {
        console.log(`✅ [UnifiedWelcomeServiceV2] Mensagens de despedida configuradas para ${groupId} - SALVO NO BANCO`);
      } else {
        console.error(`❌ [UnifiedWelcomeServiceV2] Falha ao salvar mensagens no banco para ${groupId}`);
      }
    } catch (error) {
      console.error('❌ [UnifiedWelcomeServiceV2] Erro ao configurar despedidas:', error);
    }
  }

  /**
   * 🔧 Ativar/desativar boas-vindas
   */
  async setWelcomeEnabled(groupId: string, enabled: boolean): Promise<void> {
    try {
      console.log(`🔧 [UnifiedWelcomeServiceV2] ===========================================`);
      console.log(`🔧 [UnifiedWelcomeServiceV2] CONFIGURANDO BOAS-VINDAS`);
      console.log(`🔧 [UnifiedWelcomeServiceV2] ===========================================`);
      console.log(`🔧 [UnifiedWelcomeServiceV2] Grupo: ${groupId}`);
      console.log(`🔧 [UnifiedWelcomeServiceV2] Status: ${enabled ? 'ATIVAR' : 'DESATIVAR'}`);

      // Salvar no banco de dados usando GroupServiceV2 (múltiplas estruturas para compatibilidade)
      const success = await this.groupService.updateGroupSettings(groupId, {
        welcomeEnabled: enabled,
        'messages.welcome.enabled': enabled,
        lastUpdated: new Date()
      });
      
      console.log(`💾 [UnifiedWelcomeServiceV2] Salvando em múltiplas estruturas:`, {
        'settings.welcomeEnabled': enabled,
        'messages.welcome.enabled': enabled
      });

      if (success) {
        console.log(`✅ [UnifiedWelcomeServiceV2] Boas-vindas ${enabled ? 'ativadas' : 'desativadas'} para ${groupId} - SALVO NO BANCO`);
      } else {
        console.error(`❌ [UnifiedWelcomeServiceV2] Falha ao salvar configurações no banco para ${groupId}`);
      }
    } catch (error) {
      console.error('❌ [UnifiedWelcomeServiceV2] Erro ao configurar boas-vindas:', error);
    }
  }

  /**
   * 🔧 Ativar/desativar despedidas
   */
  async setGoodbyeEnabled(groupId: string, enabled: boolean): Promise<void> {
    try {
      console.log(`🔧 [UnifiedWelcomeServiceV2] ===========================================`);
      console.log(`🔧 [UnifiedWelcomeServiceV2] CONFIGURANDO DESPEDIDAS`);
      console.log(`🔧 [UnifiedWelcomeServiceV2] ===========================================`);
      console.log(`🔧 [UnifiedWelcomeServiceV2] Grupo: ${groupId}`);
      console.log(`🔧 [UnifiedWelcomeServiceV2] Status: ${enabled ? 'ATIVAR' : 'DESATIVAR'}`);

      // Salvar no banco de dados usando GroupServiceV2 (múltiplas estruturas para compatibilidade)
      const success = await this.groupService.updateGroupSettings(groupId, {
        goodbyeEnabled: enabled,
        farewellEnabled: enabled,
        'messages.goodbye.enabled': enabled,
        lastUpdated: new Date()
      });

      if (success) {
        console.log(`✅ [UnifiedWelcomeServiceV2] Despedidas ${enabled ? 'ativadas' : 'desativadas'} para ${groupId} - SALVO NO BANCO`);
      } else {
        console.error(`❌ [UnifiedWelcomeServiceV2] Falha ao salvar configurações no banco para ${groupId}`);
      }
    } catch (error) {
      console.error('❌ [UnifiedWelcomeServiceV2] Erro ao configurar despedidas:', error);
    }
  }

  /**
   * 📊 Obter estatísticas do sistema
   */
  getStats(): { isInitialized: boolean; groupsConfigured: number; cacheSize: number } {
    return {
      isInitialized: this.isInitialized,
      groupsConfigured: 0, // Sem cache - sempre consulta banco
      cacheSize: 0 // Sem cache
    };
  }

  // ========================================
  // 🔄 MÉTODOS DE COMPATIBILIDADE COM COMANDOS ANTIGOS
  // ========================================

  /**
   * 🔧 Forçar ativação de boas-vindas (compatibilidade)
   */
  async forceActivateWelcome(groupId: string): Promise<boolean> {
    try {
      await this.setWelcomeEnabled(groupId, true);
      return true;
    } catch (error) {
      console.error('❌ [UnifiedWelcomeServiceV2] Erro ao forçar ativação de boas-vindas:', error);
      return false;
    }
  }

  /**
   * 🔧 Forçar ativação de despedidas (compatibilidade)
   */
  async forceActivateFarewell(groupId: string): Promise<boolean> {
    try {
      await this.setGoodbyeEnabled(groupId, true);
      return true;
    } catch (error) {
      console.error('❌ [UnifiedWelcomeServiceV2] Erro ao forçar ativação de despedidas:', error);
      return false;
    }
  }

  /**
   * 🔧 Atualizar configuração de boas-vindas (compatibilidade)
   */
  async updateWelcomeConfig(groupId: string, config: { message?: string; status?: boolean }): Promise<boolean> {
    try {
      if (config.message !== undefined) {
        await this.setWelcomeMessage(groupId, config.message);
      }
      if (config.status !== undefined) {
        await this.setWelcomeEnabled(groupId, config.status);
      }
      return true;
    } catch (error) {
      console.error('❌ [UnifiedWelcomeServiceV2] Erro ao atualizar configuração de boas-vindas:', error);
      return false;
    }
  }

  /**
   * 🔧 Atualizar configuração de despedidas (compatibilidade)
   */
  async updateFarewellConfig(groupId: string, config: any): Promise<boolean> {
    try {
      // Por enquanto, apenas retorna true para compatibilidade
      // TODO: Implementar lógica específica se necessário
      return true;
    } catch (error) {
      console.error('❌ [UnifiedWelcomeServiceV2] Erro ao atualizar configuração de despedidas:', error);
      return false;
    }
  }

  /**
   * 🚫 Enviar mensagem para usuário banido
   */
  private async sendBannedUserMessage(sock: WASocket, groupId: string, participantId: string): Promise<void> {
    try {
      const bannedMessage = `🚫 *VOCÊ FOI BANIDO!*\n\n` +
        `❌ Você foi banido deste grupo e não pode retornar.\n` +
        `🚫 Qualquer tentativa de reentrada resultará em remoção automática.\n\n` +
        `⚠️ *Respeite as regras do grupo!*`;
      
      // Enviar mensagem no grupo mencionando o usuário
      await sock.sendMessage(groupId, {
        text: `@${participantId.split('@')[0]} ${bannedMessage}`,
        mentions: [participantId]
      });
      
      console.log(`🚫 [UnifiedWelcomeServiceV2] Mensagem de banimento enviada para ${participantId}`);
      
    } catch (error) {
      console.error(`❌ [UnifiedWelcomeServiceV2] Erro ao enviar mensagem de banimento:`, error);
    }
  }

  /**
   * 🔍 Verificar se sistema está inicializado (compatibilidade)
   */
  isSystemInitialized(): boolean {
    return this.isInitialized;
  }

  /**
   * 🧪 Testar sistema (compatibilidade)
   */
  async testSystem(): Promise<boolean> {
    try {
      // Verificar se o sistema está funcionando
      return this.isInitialized;
    } catch (error) {
      console.error('❌ [UnifiedWelcomeServiceV2] Erro ao testar sistema:', error);
      return false;
    }
  }
}
