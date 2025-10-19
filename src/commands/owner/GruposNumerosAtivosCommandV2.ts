/**
 * 🏢 GRUPOS NÚMEROS ATIVOS COMMAND V2
 * 
 * Comando para listar todos os grupos ativos com número do bot e link de convite.
 */

import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { ValidationPipeline } from '@/validators/ValidationPipeline';

@injectable()
export class GruposNumerosAtivosCommandV2 extends BaseCommandV2 {
  protected readonly name = 'gruposnumerosativos';
  protected readonly description = 'Lista todos os grupos ativos com número do bot e link de convite';
  protected readonly usage = '!gruposnumerosativos';
  protected readonly category = 'owner';
  protected readonly permissions = {
    level: 'owner' as const,
    requiresGroup: false,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 0
  };

  // Números dos bots conhecidos
  private readonly BOT_NUMBERS = [
    '5521979030021',
    '5521986127009',
    '5521971589071',
    '5521984430010',
    '5521971200821'
  ];

  constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor,
    @inject(TYPES.ValidationPipeline) validationPipeline: ValidationPipeline
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
    this.validationPipeline = validationPipeline;
  }

  private validationPipeline!: ValidationPipeline;

  protected readonly aliases = ['gruposnumerosativos', 'gruposativos', 'listargrupos'];

  async execute(context: CommandContextV2): Promise<void> {
    try {
      const { sock, messageInfo } = context;
      const remoteJid = messageInfo.key.remoteJid!;

      // Enviar mensagem de início
      await this.sendMessage(context, '🔍 *Buscando grupos ativos...*\n\nAguarde, isso pode levar alguns segundos...');

      // Buscar todos os grupos do banco de dados
      console.log('📋 [GruposNumerosAtivos] Buscando grupos no banco...');
      const allGroups = await this.groupService.getAllGroups();
      
      // Filtrar apenas grupos ativos (pelo menos uma das flags deve ser true)
      const activeGroups = allGroups.filter(group => {
        const isActiveMain = group.isActive === true;
        const isActiveStats = group.stats?.isActive === true;
        return isActiveMain || isActiveStats;
      });

      console.log(`📊 [GruposNumerosAtivos] ${activeGroups.length} grupos ativos encontrados de ${allGroups.length} totais`);

      if (activeGroups.length === 0) {
        await this.sendMessage(context, '⚠️ Nenhum grupo ativo encontrado no banco de dados.');
        return;
      }

      // Identificar o bot atual
      const currentBotJid = sock.user?.id || '';
      const currentBotNumber = currentBotJid.replace(/:[0-9]+/g, '').replace('@s.whatsapp.net', '');
      
      console.log(`🤖 [GruposNumerosAtivos] Bot atual: ${currentBotNumber}`);

      // Obter grupos do WhatsApp onde o bot está
      let whatsappGroups: any = {};
      try {
        whatsappGroups = await sock.groupFetchAllParticipating();
        console.log(`📱 [GruposNumerosAtivos] Bot está em ${Object.keys(whatsappGroups).length} grupos no WhatsApp`);
      } catch (error) {
        console.error('❌ [GruposNumerosAtivos] Erro ao buscar grupos do WhatsApp:', error);
      }

      // Processar cada grupo
      let message = `📊 *GRUPOS ATIVOS E NÚMEROS DOS BOTS*\n\n`;
      message += `🤖 *Bot Atual:* +${this.formatPhoneNumber(currentBotNumber)}\n`;
      message += `📱 *Total de Grupos Ativos:* ${activeGroups.length}\n`;
      message += `✅ *Bot está em:* ${Object.keys(whatsappGroups).length} grupos\n\n`;
      message += `━━━━━━━━━━━━━━━━━━━━\n\n`;

      let processedCount = 0;
      const batchSize = 10; // Enviar em lotes de 10 grupos

      for (const group of activeGroups) {
        processedCount++;
        
        // Informações básicas do grupo
        const groupName = group.name || group.subject || 'Sem nome';
        const groupId = group.groupId;
        const memberCount = group.participantCount || group.participants?.total || 0;

        message += `📌 *${processedCount}. ${groupName}*\n`;
        message += `👥 Membros: ${memberCount}\n`;

        // Verificar se o bot atual está neste grupo
        const isInGroup = whatsappGroups[groupId] !== undefined;
        
        if (isInGroup) {
          message += `🤖 Bot: +${this.formatPhoneNumber(currentBotNumber)} ✅\n`;
          
          // Tentar obter link de convite
          try {
            const inviteCode = await sock.groupInviteCode(groupId);
            const inviteLink = `https://chat.whatsapp.com/${inviteCode}`;
            message += `🔗 Link: ${inviteLink}\n`;
          } catch (error) {
            message += `🔗 Link: ❌ Não disponível (bot não é admin)\n`;
          }
        } else {
          message += `🤖 Bot: ⚠️ Não está neste grupo\n`;
          message += `🔗 Link: ❌ Bot não presente\n`;
        }

        message += `\n`;

        // Enviar em lotes para evitar mensagens muito longas
        if (processedCount % batchSize === 0 || processedCount === activeGroups.length) {
          await this.sendMessage(context, message);
          
          // Resetar mensagem para próximo lote
          if (processedCount < activeGroups.length) {
            message = `━━━━━━━━━━━━━━━━━━━━\n\n`;
          }
        }
      }

      // Resumo final
      const summary = `\n━━━━━━━━━━━━━━━━━━━━\n\n` +
        `✅ *RESUMO FINAL*\n\n` +
        `📊 Total de Grupos Processados: ${processedCount}\n` +
        `🤖 Bot Atual: +${this.formatPhoneNumber(currentBotNumber)}\n` +
        `📱 Grupos onde bot está presente: ${Object.keys(whatsappGroups).length}\n\n` +
        `💡 *Dica:* Grupos onde o bot não está presente podem ter sido removidos ou o bot saiu.\n` +
        `🔐 Links não disponíveis significam que o bot não é admin no grupo.`;

      await this.sendMessage(context, summary);

      // Reação de sucesso
      await this.reactMessage(context, '✅');
      console.log(`✅ [GruposNumerosAtivos] Comando executado com sucesso - ${processedCount} grupos processados`);

    } catch (error) {
      console.error('❌ [GruposNumerosAtivos] Erro ao executar comando:', error);
      await this.reactMessage(context, '❌');
      await this.handleError(context, error, 'Erro ao listar grupos');
    }
  }

  /**
   * Formata número de telefone para exibição
   */
  private formatPhoneNumber(number: string): string {
    // Remove caracteres especiais
    const cleaned = number.replace(/\D/g, '');
    
    // Formato: +55 21 97903-0021
    if (cleaned.length >= 12) {
      const countryCode = cleaned.substring(0, 2);
      const areaCode = cleaned.substring(2, 4);
      const firstPart = cleaned.substring(4, 9);
      const secondPart = cleaned.substring(9);
      return `${countryCode} ${areaCode} ${firstPart}-${secondPart}`;
    }
    
    return cleaned;
  }
}

