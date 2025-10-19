import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { existsSync } from 'fs';
import path from 'path';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { QuotedMessageUtils } from '@/utils/QuotedMessageUtils';
import { MentionUtils } from '@/utils/MentionUtils';

/**
 * 👁️ COMANDO VER PERFIL - VERSÃO REFATORADA
 * 
 * Mostra o perfil de um usuário com texto e imagem.
 * Suporte para visualização de perfis próprios e de outros usuários.
 */
@injectable()
export class VerPerfilCommandV2 extends BaseCommandV2 {
  readonly name = 'verperfil';
  readonly description = 'Visualiza o perfil de um usuário (próprio ou de outro)';
  readonly category = 'user' as const;
  readonly usage = '!verperfil [@usuário] | !verperfil [número]';
  readonly aliases = ['perfil', 'verperfil', 'bio', 'sobre'];
  readonly examples = [
    '!verperfil - Ver seu próprio perfil',
    '!verperfil @5511999999999 - Ver perfil de outro usuário',
    '!verperfil 5511999999999 - Ver perfil por número'
  ];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: false,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 0
  };

  private validationPipeline!: ValidationPipeline;

  constructor(
    @inject(TYPES.GroupServiceV2) groupService: any,
    @inject(TYPES.MemberServiceV2) memberService: any,
    @inject(TYPES.MessageServiceV2) messageService: any,
    @inject(TYPES.CommandLogServiceV2) commandLogService: any,
    @inject(TYPES.StatsServiceV2) statsService: any,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: any,
    @inject(TYPES.MemberServiceV2) private memberServiceV2: MemberServiceV2,
    @inject(TYPES.ValidationPipeline) validationPipeline: ValidationPipeline
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
    this.validationPipeline = validationPipeline;
  }

  async execute(context: CommandContextV2): Promise<void> {
    try {
      console.log(`👁️ [VerPerfilCommand] Comando executado por ${context.senderJid}`);

      // Determinar qual usuário visualizar
      const targetUser = await this.determineTargetUser(context);
      if (!targetUser) {
        await this.sendError(context, 'Usuário não encontrado ou inválido.');
        return;
      }

      // Buscar dados do usuário
      const memberData = await this.memberServiceV2.getMember(targetUser);
      if (!memberData) {
        await this.sendMessage(context, 
          '❌ *Usuário não encontrado!*\n\n' +
          '💡 **Dicas:**\n' +
          '• Use `!perfil` para criar seu perfil\n' +
          '• Verifique se o número está correto\n' +
          '• O usuário pode não ter perfil ainda'
        );
        return;
      }

      // Construir mensagem do perfil
      const profileMessage = await this.buildProfileMessage(memberData, targetUser);
      
      // Enviar perfil
      await this.sendProfileMessage(context, profileMessage, memberData);

      console.log(`👁️ [VerPerfilCommand] Perfil exibido para ${context.senderJid}`);

    } catch (error) {
      console.error('❌ [VerPerfilCommand] Erro ao visualizar perfil:', error);
      await this.sendError(context, 'Erro interno ao visualizar perfil. Tente novamente.');
    }
  }

  /**
   * 🎯 Determina qual usuário visualizar
   */
  private async determineTargetUser(context: CommandContextV2): Promise<string | null> {
    const { args, senderJid, message } = context;

    // Se não tem argumentos, mostrar perfil próprio
    if (!args || args.length === 0) {
      return senderJid || null;
    }

    // 🎯 BAILEYS V7: Usar QuotedMessageUtils para extrair menções
    const mentions = QuotedMessageUtils.extractMentionsFromMessage(message);
    if (mentions && mentions.length > 0) {
      console.log('🎯 [VerPerfilCommand] Usando menção do contexto:', mentions[0]);
      return mentions[0];
    }

    // 🔧 PRIORIDADE 2: Tentar reconstruir menção com espaços dos argumentos
    const firstArg = args[0];
    if (firstArg.startsWith('@')) {
      // Se o primeiro argumento começa com @, tentar reconstruir a menção completa
      let reconstructedMention = firstArg;
      
      // Se há mais argumentos e o primeiro é uma menção parcial, juntar com os próximos
      if (args.length > 1 && !firstArg.includes('@s.whatsapp.net')) {
        // Procurar por argumentos adicionais que podem fazer parte do nome
        let i = 1;
        while (i < args.length && !args[i].match(/^\d+$/) && !args[i].includes('@s.whatsapp.net')) {
          reconstructedMention += ' ' + args[i];
          i++;
        }
      }
      
      console.log('🎯 [VerPerfilCommand] Menção reconstruída:', reconstructedMention);
      
      // Tentar extrair número da menção reconstruída
      const numberMatch = reconstructedMention.match(/@([0-9]+)/);
      if (numberMatch) {
        const number = numberMatch[1];
        return `${number}@s.whatsapp.net`;
      }
    }

    // 🔧 PRIORIDADE 3: Processamento tradicional (compatibilidade)
    const target = args[0];
    
    // Se é uma menção (@)
    if (target.startsWith('@')) {
      const number = target.substring(1);
      return `${number}@s.whatsapp.net`;
    }
    
    // Se é um número
    if (/^\d+$/.test(target)) {
      return `${target}@s.whatsapp.net`;
    }

    // Se é um JID completo
    if (target.includes('@s.whatsapp.net')) {
      return target;
    }

    return null;
  }

  /**
   * 📝 Constrói mensagem do perfil - MELHORADO COM MAIS INFORMAÇÕES
   */
  private async buildProfileMessage(memberData: any, userId: string): Promise<string> {
    const userName = memberData.pushName || userId.split('@')[0];
    const profileText = memberData.raw?.profile?.bio || 'Sem descrição';
    const profilePicUrl = memberData.raw?.profile?.imagePath || memberData.profilePicUrl;
    const createdAt = memberData.raw?.profile?.createdAt || memberData.createdAt;
    const updatedAt = memberData.raw?.profile?.updatedAt || memberData.updatedAt;

    let message = `👤 *PERFIL DE ${userName.toUpperCase()}*\n\n`;
    
    // 📋 INFORMAÇÕES BÁSICAS
    message += `📋 *INFORMAÇÕES:*\n`;
    message += `• Nome: ${userName}\n`;
    message += `• ID: ${userId}\n`;
    
    // 🏳️‍⚧️ Gênero
    const gender = memberData.raw?.profile?.gender || memberData.personalInfo?.gender || 'Não informado';
    message += `• Gênero: ${gender}\n`;
    
    // 📅 Datas
    message += `• Membro desde: ${createdAt ? new Date(createdAt).toLocaleDateString('pt-BR') : 'Desconhecido'}\n`;
    message += `• Última atualização: ${updatedAt ? new Date(updatedAt).toLocaleDateString('pt-BR') : 'Desconhecido'}\n\n`;

    // 📝 DESCRIÇÃO
    message += `📝 *DESCRIÇÃO:*\n`;
    message += `${profileText}\n\n`;

    // 🎂 INFORMAÇÕES PESSOAIS
    const birthDate = memberData.personalInfo?.birthDate || memberData.raw?.profile?.birthDate;
    const signo = memberData.personalInfo?.signo || memberData.raw?.profile?.signo;
    const cidade = memberData.personalInfo?.cidade || memberData.raw?.profile?.cidade;
    const estado = memberData.personalInfo?.estado || memberData.raw?.profile?.estado;
    
    if (birthDate || signo || cidade || estado) {
      message += `🎂 *INFORMAÇÕES PESSOAIS:*\n`;
      
      if (birthDate) {
        const age = this.calculateAge(birthDate);
        const birthdayFormatted = new Date(birthDate).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
        message += `• Aniversário: ${birthdayFormatted} (${age} anos)\n`;
      }
      
      if (signo) {
        message += `• Signo: ${signo}\n`;
      }
      
      if (cidade && estado) {
        message += `• Localização: ${cidade}, ${estado}\n`;
      } else if (cidade) {
        message += `• Cidade: ${cidade}\n`;
      }
      
      message += `\n`;
    }

    // 📱 REDES SOCIAIS
    const instagram = memberData.socialMedia?.instagram || memberData.raw?.profile?.instagram;
    const twitter = memberData.socialMedia?.twitter || memberData.raw?.profile?.twitter;
    const facebook = memberData.socialMedia?.facebook || memberData.raw?.profile?.facebook;
    
    if (instagram || twitter || facebook) {
      message += `📱 *REDES SOCIAIS:*\n`;
      
      if (instagram) {
        message += `• Instagram: @${instagram}\n`;
      }
      
      if (twitter) {
        message += `• Twitter: @${twitter}\n`;
      }
      
      if (facebook) {
        message += `• Facebook: ${facebook}\n`;
      }
      
      message += `\n`;
    }

    // 🖼️ IMAGEM
    message += `🖼️ *IMAGEM:*\n`;
    if (profilePicUrl && existsSync(profilePicUrl)) {
      message += `• Status: ✅ Com imagem\n\n`;
    } else {
      message += `• Status: ❌ Sem imagem\n\n`;
    }

    // 📊 ESTATÍSTICAS
    message += `📊 *ESTATÍSTICAS:*\n`;
    const totalMessages = memberData.stats?.totalMessages || memberData.totalMessages || 0;
    const totalCommands = memberData.stats?.totalCommands || memberData.totalCommands || 0;
    const totalGroups = memberData.stats?.totalGroups || memberData.totalGroups || 0;
    const lastActivity = memberData.stats?.lastActivity || memberData.lastActivity;
    
    message += `• Mensagens: ${totalMessages}\n`;
    message += `• Comandos: ${totalCommands}\n`;
    message += `• Grupos: ${totalGroups}\n`;
    message += `• Última atividade: ${lastActivity ? new Date(lastActivity).toLocaleDateString('pt-BR') : 'Desconhecido'}\n`;

    return message;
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
      console.error('❌ [VerPerfilCommand] Erro ao calcular idade:', error);
      return 0;
    }
  }

  /**
   * 📤 Envia mensagem do perfil - MELHORADO PARA ENVIAR TEXTO JUNTO COM FOTO
   */
  private async sendProfileMessage(context: CommandContextV2, message: string, memberData: any): Promise<void> {
    try {
      const imagePath = memberData.raw?.profile?.imagePath || memberData.profilePicUrl;
      
      // 🚀 NOVA FUNCIONALIDADE: Enviar texto junto com a imagem
      if (imagePath && existsSync(imagePath)) {
        try {
          // Usar fs.readFileSync para enviar arquivo local
          const fs = require('fs');
          const imageBuffer = fs.readFileSync(imagePath);
          
          await context.sock.sendMessage(context.chatId || '', { 
            image: imageBuffer,
            caption: message // Texto completo do perfil como legenda
          });
          
          console.log(`📷 [VerPerfilCommand] Perfil completo enviado com imagem: ${imagePath}`);
        } catch (imageError) {
          console.error('❌ [VerPerfilCommand] Erro ao enviar perfil com imagem:', imageError);
          // Fallback: enviar apenas o texto
          await this.sendMessage(context, message);
          await this.sendMessage(context, '⚠️ Erro ao carregar imagem do perfil.');
        }
      } else {
        // Enviar apenas o texto se não tiver imagem
        await this.sendMessage(context, message);
        console.log(`📝 [VerPerfilCommand] Perfil enviado sem imagem`);
      }

      // Reagir com 👤
      await this.reactMessage(context, '👤');

    } catch (error) {
      console.error('[VerPerfilCommand] Erro ao enviar perfil:', error);
      throw error;
    }
  }
}
