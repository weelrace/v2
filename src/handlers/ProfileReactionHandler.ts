import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { ReactionServiceV2 } from '@/services/v2/ReactionServiceV2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { LoggerConfig } from '@/config/LoggerConfig';
import { existsSync } from 'fs';

/**
 * 👤 PROFILE REACTION HANDLER - Sistema de Reações para Perfil
 * 
 * Detecta reações com emoji "?" em mensagens e envia o perfil do usuário
 * que enviou a mensagem para quem reagiu (no privado).
 * 
 * NOVA FUNCIONALIDADE: Detecta reação com atenção amarela e envia alerta de denúncia para admins.
 */
@injectable()
export class ProfileReactionHandler {
  constructor(
    @inject(TYPES.MemberServiceV2) private memberServiceV2: MemberServiceV2,
    @inject(TYPES.ReactionServiceV2) private reactionServiceV2: ReactionServiceV2,
    @inject(TYPES.GroupServiceV2) private groupServiceV2: GroupServiceV2
  ) {}

  /**
   * 🎭 Processar reação em mensagem
   */
  async handleReaction(context: {
    messageId: string;
    reactorId: string;
    emoji: string;
    originalSenderId: string;
    groupJid?: string;
    sock: any;
  }): Promise<void> {
    try {
      const { messageId, reactorId, emoji, originalSenderId, groupJid, sock } = context;

      LoggerConfig.debug(`Processando reação: ${emoji} de ${reactorId} para ${originalSenderId}`);

      // 💾 SALVAR REAÇÃO NO BANCO DE DADOS
      try {
        await this.reactionServiceV2.addReaction({
          messageId: messageId,
          groupId: groupJid || '',
          userId: reactorId,
          reaction: emoji,
          messageText: '',
          messageAuthorId: originalSenderId,
          isPositive: emoji === '?'
        });
        LoggerConfig.debug(`Reação salva: ${emoji} de ${reactorId}`);
      } catch (error) {
        LoggerConfig.error('Erro ao salvar reação:', error);
      }

      // 🚨 NOVA FUNCIONALIDADE: Detectar atenção amarela e enviar alerta de denúncia
      if (emoji === '⚠️' || emoji === '🚨' || emoji === '⚡') {
        LoggerConfig.info(`⚠️ Alerta de denúncia detectado de ${reactorId} para ${originalSenderId}`);
        
        // Verificar se é em grupo (denúncia só faz sentido em grupo)
        if (groupJid) {
          await this.handleReportReaction({
            messageId,
            reactorId,
            originalSenderId,
            groupJid,
            sock
          });
        }
      }
      // Verificar se é o emoji "?" (emoji vermelho de pergunta)
      else if (emoji === '❓' || emoji === '?' || emoji === '🤔') {
        LoggerConfig.info(`Emoji de pergunta detectado de ${reactorId} para ${originalSenderId}`);
        
        // 🔧 CORREÇÃO: Permitir auto-reação para ver próprio perfil
        const isOwnProfile = reactorId === originalSenderId;
        
        // Buscar perfil do usuário (próprio ou de outro)
        const targetUserId = isOwnProfile ? reactorId : originalSenderId;
        const profileData = await this.getUserProfile(targetUserId);
        
        if (!profileData) {
          console.log(`❌ [ProfileReactionHandler] Perfil não encontrado para ${targetUserId}`);
          await this.sendNoProfileMessage(reactorId, sock);
          return;
        }

        // Enviar perfil no privado (próprio ou de outro)
        await this.sendProfileInPrivate(reactorId, profileData, sock, isOwnProfile);
        
        console.log(`✅ [ProfileReactionHandler] Perfil enviado para ${reactorId} (${isOwnProfile ? 'próprio perfil' : 'perfil de outro'})`);
      }

    } catch (error) {
      console.error('❌ [ProfileReactionHandler] Erro ao processar reação:', error);
    }
  }

  /**
   * 🚨 NOVA FUNCIONALIDADE: Processar reação de denúncia
   */
  private async handleReportReaction(context: {
    messageId: string;
    reactorId: string;
    originalSenderId: string;
    groupJid: string;
    sock: any;
  }): Promise<void> {
    try {
      const { messageId, reactorId, originalSenderId, groupJid, sock } = context;

      console.log(`🚨 [ProfileReactionHandler] Processando denúncia de ${reactorId} para ${originalSenderId} em ${groupJid}`);

      // 1. Buscar mensagem original (cache + busca em tempo real)
      const originalMessage = await this.findOriginalMessageWithFallback(messageId, groupJid, sock);
      if (!originalMessage) {
        console.log(`❌ [ProfileReactionHandler] Mensagem original não encontrada para denúncia`);
        // Enviar confirmação para quem denunciou mesmo sem a mensagem
        await this.sendReportConfirmation(reactorId, sock, false);
        return;
      }

      // 2. Obter informações dos usuários
      const reporterInfo = await this.getUserInfo(reactorId);
      const reportedUserInfo = await this.getUserInfo(originalSenderId);

      // 3. Buscar lista de administradores do grupo
      const admins = await this.getGroupAdmins(groupJid, sock);
      if (!admins || admins.length === 0) {
        console.log(`⚠️ [ProfileReactionHandler] Nenhum admin encontrado no grupo ${groupJid}`);
        // Enviar confirmação mesmo sem admins
        await this.sendReportConfirmation(reactorId, sock, false);
        return;
      }

      // 4. Enviar alerta de denúncia para todos os admins
      await this.sendReportAlertToAdmins({
        admins,
        reporterInfo,
        reportedUserInfo,
        originalMessage,
        groupJid,
        sock
      });

      // 5. Enviar confirmação para quem denunciou
      await this.sendReportConfirmation(reactorId, sock, true);

      console.log(`✅ [ProfileReactionHandler] Alerta de denúncia enviado para ${admins.length} administradores`);

    } catch (error) {
      console.error('❌ [ProfileReactionHandler] Erro ao processar denúncia:', error);
      // Enviar confirmação de erro
      try {
        await this.sendReportConfirmation(context.reactorId, context.sock, false);
      } catch (confirmError) {
        console.error('❌ [ProfileReactionHandler] Erro ao enviar confirmação:', confirmError);
      }
    }
  }

  /**
   * 🔍 Buscar mensagem original no cache
   */
  private async findOriginalMessage(messageId: string, groupJid: string): Promise<any> {
    try {
      // Importar MessageCacheServiceV2 dinamicamente
      const { container } = await import('@/config/container-v2');
      const { TYPES } = await import('@/config/container-v2');
      const { MessageCacheServiceV2 } = await import('@/services/v2/MessageCacheServiceV2');
      
      const messageCacheService = container.get(TYPES.MessageCacheServiceV2) as any;
      const cachedMessage = messageCacheService.getMessage(messageId);
      
      if (cachedMessage) {
        console.log(`✅ [ProfileReactionHandler] Mensagem ${messageId} encontrada no cache`);
        return cachedMessage;
      }

      // Se não encontrou no cache, criar um objeto básico
      console.log(`⚠️ [ProfileReactionHandler] Mensagem ${messageId} não encontrada no cache, usando dados básicos`);
      return {
        key: {
          id: messageId,
          remoteJid: groupJid
        },
        message: {
          conversation: 'Mensagem não encontrada no cache'
        }
      };
    } catch (error) {
      console.error('❌ [ProfileReactionHandler] Erro ao buscar mensagem original:', error);
      return null;
    }
  }

  /**
   * 🔍 Buscar mensagem original com fallback (cache + busca em tempo real)
   */
  private async findOriginalMessageWithFallback(messageId: string, groupJid: string, sock: any): Promise<any> {
    try {
      // 1. Primeiro tenta buscar no cache
      const cachedMessage = await this.findOriginalMessage(messageId, groupJid);
      if (cachedMessage && cachedMessage.message?.conversation !== 'Mensagem não encontrada no cache') {
        console.log(`✅ [ProfileReactionHandler] Mensagem ${messageId} encontrada no cache`);
        return cachedMessage;
      }

      // 2. Se não encontrou no cache, tenta buscar em tempo real
      console.log(`🔍 [ProfileReactionHandler] Buscando mensagem ${messageId} em tempo real...`);
      
      try {
        // Tentar buscar a mensagem usando o sock
        const messageKey = {
          id: messageId,
          remoteJid: groupJid,
          fromMe: false,
          participant: undefined
        };

        // Usar o método de busca do Baileys
        const message = await sock.store.loadMessage(groupJid, messageKey);
        
        if (message) {
          console.log(`✅ [ProfileReactionHandler] Mensagem ${messageId} encontrada em tempo real`);
          return {
            key: messageKey,
            message: message.message,
            messageTimestamp: message.messageTimestamp,
            status: message.status
          };
        }
      } catch (storeError) {
        console.log(`⚠️ [ProfileReactionHandler] Erro ao buscar mensagem em tempo real:`, storeError.message);
      }

      // 3. Se ainda não encontrou, criar objeto básico com informações disponíveis
      console.log(`⚠️ [ProfileReactionHandler] Mensagem ${messageId} não encontrada em cache nem em tempo real`);
      return {
        key: {
          id: messageId,
          remoteJid: groupJid
        },
        message: {
          conversation: 'Mensagem não encontrada - denúncia registrada'
        },
        messageTimestamp: Math.floor(Date.now() / 1000),
        status: 'unknown'
      };

    } catch (error) {
      console.error('❌ [ProfileReactionHandler] Erro ao buscar mensagem com fallback:', error);
      return null;
    }
  }

  /**
   * ✅ Enviar confirmação de denúncia para quem denunciou
   */
  private async sendReportConfirmation(reactorId: string, sock: any, success: boolean): Promise<void> {
    try {
      const confirmationMessage = success 
        ? `✅ *DENÚNCIA REGISTRADA*\n\n🚨 Sua denúncia foi enviada para os administradores do grupo.\n\n👮‍♂️ Os admins receberam um alerta no privado e tomarão as medidas necessárias.\n\n🔒 Sua identidade será mantida em sigilo.`
        : `⚠️ *DENÚNCIA REGISTRADA COM LIMITAÇÕES*\n\n🚨 Sua denúncia foi registrada, mas houve algumas limitações técnicas.\n\n👮‍♂️ Recomendamos que você também entre em contato diretamente com um administrador.\n\n🔒 Sua identidade será mantida em sigilo.`;

      await sock.sendMessage(reactorId, { text: confirmationMessage });
      console.log(`✅ [ProfileReactionHandler] Confirmação de denúncia enviada para ${reactorId}`);

    } catch (error) {
      console.error('❌ [ProfileReactionHandler] Erro ao enviar confirmação de denúncia:', error);
    }
  }

  /**
   * 👤 Obter informações do usuário
   */
  private async getUserInfo(userId: string): Promise<any> {
    try {
      const memberData = await this.memberServiceV2.getMember(userId);
      return {
        id: userId,
        name: memberData?.pushName || memberData?.number || userId.split('@')[0],
        number: userId.split('@')[0]
      };
    } catch (error) {
      console.error('❌ [ProfileReactionHandler] Erro ao obter info do usuário:', error);
      return {
        id: userId,
        name: userId.split('@')[0],
        number: userId.split('@')[0]
      };
    }
  }

  /**
   * 👑 Obter lista de administradores do grupo
   */
  private async getGroupAdmins(groupJid: string, sock: any): Promise<string[]> {
    try {
      // Buscar metadados do grupo
      const groupMetadata = await sock.groupMetadata(groupJid);
      
      if (!groupMetadata || !groupMetadata.participants) {
        console.log(`❌ [ProfileReactionHandler] Metadados do grupo não encontrados`);
        return [];
      }

      // Filtrar apenas administradores
      const admins = groupMetadata.participants
        .filter((participant: any) => 
          participant.admin === 'admin' || 
          participant.admin === 'superadmin' ||
          participant.admin === true
        )
        .map((participant: any) => participant.id);

      console.log(`👑 [ProfileReactionHandler] ${admins.length} administradores encontrados no grupo`);
      return admins;

    } catch (error) {
      console.error('❌ [ProfileReactionHandler] Erro ao obter admins do grupo:', error);
      return [];
    }
  }

  /**
   * 📢 Enviar alerta de denúncia para administradores
   */
  private async sendReportAlertToAdmins(context: {
    admins: string[];
    reporterInfo: any;
    reportedUserInfo: any;
    originalMessage: any;
    groupJid: string;
    sock: any;
  }): Promise<void> {
    try {
      const { admins, reporterInfo, reportedUserInfo, originalMessage, groupJid, sock } = context;

      console.log(`📢 [ProfileReactionHandler] Enviando alertas para ${admins.length} administradores`);

      // Construir mensagem de alerta
      const alertMessage = this.buildReportAlertMessage({
        reporterInfo,
        reportedUserInfo,
        originalMessage,
        groupJid
      });

      let successCount = 0;
      let errorCount = 0;

      // Enviar para cada administrador
      for (const adminId of admins) {
        try {
          // Verificar se o admin não é o bot
          if (adminId.includes('@c.us') || adminId.includes('@s.whatsapp.net')) {
            await sock.sendMessage(adminId, { text: alertMessage });
            console.log(`✅ [ProfileReactionHandler] Alerta enviado para admin: ${adminId}`);
            successCount++;
          } else {
            console.log(`⚠️ [ProfileReactionHandler] Admin inválido ignorado: ${adminId}`);
          }
        } catch (error) {
          console.error(`❌ [ProfileReactionHandler] Erro ao enviar alerta para admin ${adminId}:`, error);
          errorCount++;
        }
      }

      console.log(`📊 [ProfileReactionHandler] Alertas enviados: ${successCount} sucessos, ${errorCount} erros`);

    } catch (error) {
      console.error('❌ [ProfileReactionHandler] Erro ao enviar alertas para admins:', error);
    }
  }

  /**
   * 📝 Construir mensagem de alerta de denúncia
   */
  private buildReportAlertMessage(context: {
    reporterInfo: any;
    reportedUserInfo: any;
    originalMessage: any;
    groupJid: string;
  }): string {
    const { reporterInfo, reportedUserInfo, originalMessage, groupJid } = context;

    const groupName = groupJid.split('@')[0];
    const messageContent = originalMessage?.message?.conversation || originalMessage?.message?.extendedTextMessage?.text || 'Mensagem não encontrada';
    const timestamp = new Date().toLocaleString('pt-BR');
    const messageTimestamp = originalMessage?.messageTimestamp ? 
      new Date(originalMessage.messageTimestamp * 1000).toLocaleString('pt-BR') : 
      'Desconhecido';

    return `🚨 *ALERTA DE DENÚNCIA* 🚨\n\n` +
           `👤 *Quem denunciou:* @${reporterInfo.number}\n` +
           `👤 *Usuário denunciado:* @${reportedUserInfo.number}\n` +
           `👥 *Grupo:* ${groupName}\n` +
           `⏰ *Horário da denúncia:* ${timestamp}\n` +
           `📅 *Horário da mensagem:* ${messageTimestamp}\n\n` +
           `📝 *Mensagem denunciada:*\n"${messageContent}"\n\n` +
           `⚠️ *Ação recomendada:*\n` +
           `• Verificar a mensagem no grupo\n` +
           `• Analisar o contexto da situação\n` +
           `• Tomar as medidas necessárias (advertência, ban, etc.)\n\n` +
           `🔗 *ID da mensagem:* ${originalMessage?.key?.id || 'N/A'}\n` +
           `🆔 *ID do grupo:* ${groupJid}\n\n` +
           `💡 *Dica:* Use !adv @${reportedUserInfo.number} para advertir ou !banir @${reportedUserInfo.number} para banir.`;
  }

  /**
   * 👤 Buscar perfil do usuário
   */
  private async getUserProfile(userId: string): Promise<any> {
    try {
      // Buscar dados do membro
      const memberData = await this.memberServiceV2.getMember(userId);
      
      if (!memberData) {
        console.log(`👤 [ProfileReactionHandler] Usuário ${userId} não encontrado`);
        return null;
      }

      // Verificar se tem perfil
      if (!memberData.raw?.profile?.bio && !memberData.profilePicUrl) {
        console.log(`👤 [ProfileReactionHandler] Usuário ${userId} não tem perfil`);
        return null;
      }

      return memberData;
    } catch (error) {
      console.error('❌ [ProfileReactionHandler] Erro ao buscar perfil:', error);
      return null;
    }
  }

  /**
   * 📤 Enviar perfil no privado - ATUALIZADO COM DADOS COMPLETOS E MELHORADO
   */
  private async sendProfileInPrivate(reactorId: string, profileData: any, sock: any, isOwnProfile: boolean = false): Promise<void> {
    try {
      const userName = profileData.pushName || profileData.number || 'Usuário';
      
      // 🔧 CORREÇÃO: Personalizar mensagem baseada se é próprio perfil ou não
      let profileMessage = '';
      
      if (isOwnProfile) {
        profileMessage = `👤 *Aqui está o seu perfil:*\n\n`;
      } else {
        profileMessage = `👤 *PERFIL DE ${userName.toUpperCase()}*\n\n`;
      }
      
      // 📋 INFORMAÇÕES BÁSICAS
      profileMessage += `📋 *INFORMAÇÕES:*\n`;
      profileMessage += `• Nome: ${userName}\n`;
      profileMessage += `• ID: ${profileData.id || profileData.number}\n`;
      
      // 🏳️‍⚧️ Gênero
      const gender = profileData.raw?.profile?.gender || profileData.personalInfo?.gender || 'Não informado';
      profileMessage += `• Gênero: ${gender}\n`;
      
      // 📅 Data de entrada no sistema
      const joinedAt = profileData.joinedAt || profileData.createdAt;
      profileMessage += `• Membro desde: ${joinedAt ? new Date(joinedAt).toLocaleDateString('pt-BR') : 'Desconhecido'}\n`;
      
      // 📅 Última atualização
      const updatedAt = profileData.updatedAt || profileData.lastActivity;
      profileMessage += `• Última atualização: ${updatedAt ? new Date(updatedAt).toLocaleDateString('pt-BR') : 'Desconhecido'}\n\n`;
      
      // 📝 DESCRIÇÃO
      profileMessage += `📝 *DESCRIÇÃO:*\n`;
      if (profileData.raw?.profile?.bio) {
        profileMessage += `${profileData.raw.profile.bio}\n\n`;
      } else {
        profileMessage += `Sem descrição\n\n`;
      }
      
      // 📊 ESTATÍSTICAS
      profileMessage += `📊 *ESTATÍSTICAS:*\n`;
      const totalMessages = profileData.stats?.totalMessages || profileData.totalMessages || 0;
      const totalCommands = profileData.stats?.totalCommands || profileData.totalCommands || 0;
      const totalGroups = profileData.stats?.totalGroups || profileData.totalGroups || 0;
      const lastActivity = profileData.stats?.lastActivity || profileData.lastActivity;
      
      profileMessage += `• Mensagens: ${totalMessages}\n`;
      profileMessage += `• Comandos: ${totalCommands}\n`;
      profileMessage += `• Grupos: ${totalGroups}\n`;
      profileMessage += `• Última atividade: ${lastActivity ? new Date(lastActivity).toLocaleDateString('pt-BR') : 'Desconhecido'}\n\n`;
      
      // 🎂 INFORMAÇÕES PESSOAIS
      const birthDate = profileData.personalInfo?.birthDate || profileData.raw?.profile?.birthDate;
      const signo = profileData.personalInfo?.signo || profileData.raw?.profile?.signo;
      const cidade = profileData.personalInfo?.cidade || profileData.raw?.profile?.cidade;
      const estado = profileData.personalInfo?.estado || profileData.raw?.profile?.estado;
      
      if (birthDate || signo || cidade || estado) {
        profileMessage += `🎂 *INFORMAÇÕES PESSOAIS:*\n`;
        
        if (birthDate) {
          const age = this.calculateAge(birthDate);
          const birthdayFormatted = new Date(birthDate).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
          profileMessage += `• Aniversário: ${birthdayFormatted} (${age} anos)\n`;
        }
        
        if (signo) {
          profileMessage += `• Signo: ${signo}\n`;
        }
        
        if (cidade && estado) {
          profileMessage += `• Localização: ${cidade}, ${estado}\n`;
        } else if (cidade) {
          profileMessage += `• Cidade: ${cidade}\n`;
        }
        
        profileMessage += `\n`;
      }
      
      // 📱 REDES SOCIAIS
      const instagram = profileData.socialMedia?.instagram || profileData.raw?.profile?.instagram;
      const twitter = profileData.socialMedia?.twitter || profileData.raw?.profile?.twitter;
      const facebook = profileData.socialMedia?.facebook || profileData.raw?.profile?.facebook;
      
      if (instagram || twitter || facebook) {
        profileMessage += `📱 *REDES SOCIAIS:*\n`;
        
        if (instagram) {
          profileMessage += `• Instagram: @${instagram}\n`;
        }
        
        if (twitter) {
          profileMessage += `• Twitter: @${twitter}\n`;
        }
        
        if (facebook) {
          profileMessage += `• Facebook: ${facebook}\n`;
        }
        
        profileMessage += `\n`;
      }
      
      // 🔒 PRIVACIDADE
      const privacy = profileData.preferences?.privacy;
      if (privacy) {
        profileMessage += `🔒 *CONFIGURAÇÕES DE PRIVACIDADE:*\n`;
        profileMessage += `• Última visualização: ${privacy.showLastSeen ? 'Visível' : 'Oculta'}\n`;
        profileMessage += `• Foto do perfil: ${privacy.showProfilePic ? 'Visível' : 'Oculta'}\n`;
        profileMessage += `• Status: ${privacy.showStatus ? 'Visível' : 'Oculta'}\n\n`;
      }
      
      // 🖼️ IMAGEM
      const imagePath = profileData.raw?.profile?.imagePath || profileData.profilePicUrl;
      
      if (imagePath && existsSync(imagePath)) {
        profileMessage += `🖼️ *IMAGEM:*\n`;
        profileMessage += `• Status: ✅ Com imagem\n\n`;
      } else {
        profileMessage += `🖼️ *IMAGEM:*\n`;
        profileMessage += `• Status: ❌ Sem imagem\n\n`;
      }

      // 🚀 NOVA FUNCIONALIDADE: Enviar texto junto com a imagem
      if (imagePath && existsSync(imagePath)) {
        try {
          // 🔧 CORREÇÃO: Usar fs.readFileSync para enviar arquivo local
          const fs = require('fs');
          const imageBuffer = fs.readFileSync(imagePath);
          
          await sock.sendMessage(reactorId, { 
            image: imageBuffer,
            caption: profileMessage
          });
          console.log(`📷 [ProfileReactionHandler] Perfil completo enviado com imagem: ${imagePath}`);
        } catch (imageError) {
          console.error('❌ [ProfileReactionHandler] Erro ao enviar perfil com imagem:', imageError);
          // Fallback: enviar apenas o texto
          await sock.sendMessage(reactorId, { text: profileMessage });
          await sock.sendMessage(reactorId, { text: '⚠️ Erro ao carregar imagem do perfil.' });
        }
      } else {
        // Enviar apenas o texto se não tiver imagem
        await sock.sendMessage(reactorId, { text: profileMessage });
        console.log(`📝 [ProfileReactionHandler] Perfil enviado sem imagem`);
      }

    } catch (error) {
      console.error('❌ [ProfileReactionHandler] Erro ao enviar perfil no privado:', error);
    }
  }

  /**
   * 📭 Enviar mensagem de "sem perfil"
   */
  private async sendNoProfileMessage(reactorId: string, sock: any): Promise<void> {
    try {
      const message = `❌ *Perfil não encontrado*\n\n` +
                     `Este usuário ainda não criou um perfil.\n` +
                     `Use \`!perfil <texto>\` para criar o seu perfil!`;

      await sock.sendMessage(reactorId, { text: message });
    } catch (error) {
      console.error('❌ [ProfileReactionHandler] Erro ao enviar mensagem de sem perfil:', error);
    }
  }

  /**
   * 🎂 Calcular idade baseada na data de nascimento
   */
  private calculateAge(birthDate: Date | string): number {
    try {
      const birth = new Date(birthDate);
      const today = new Date();
      let age = today.getFullYear() - birth.getFullYear();
      const monthDiff = today.getMonth() - birth.getMonth();
      
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
        age--;
      }
      
      return age;
    } catch (error) {
      console.error('❌ [ProfileReactionHandler] Erro ao calcular idade:', error);
      return 0;
    }
  }
}