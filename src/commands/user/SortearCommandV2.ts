import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { TYPES } from '@/config/container-v2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { UserServiceV2 } from '@/services/v2/UserServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { injectable, inject } from 'inversify';
import { MentionUtils } from '@/utils/MentionUtils';

/**
 * 🎲 COMANDO SORTEAR - VERSÃO V2
 * 
 * Sistema de sorteio de membros do grupo com marcação automática.
 * Suporte para diferentes quantidades e contextos de sorteio.
 */
@injectable()
export class SortearCommandV2 extends BaseCommandV2 {
  // Propriedades obrigatórias da BaseCommandV2
  protected readonly name = 'sortear';
  protected readonly description = 'Sorteia e marca membros do grupo aleatoriamente';
  protected readonly usage = '!sortear [número] [motivo]';
  protected readonly category = 'user';
  protected readonly permissions = { 
    level: 'member' as const, 
    requiresGroup: true, 
    requiresUserAdmin: false, 
    requiresBotAdmin: false, 
    cooldown: 5 
  };
  protected readonly aliases = ['sortear', 'sorteio', 'random', 'escolher'];
  protected readonly examples = [
    '!sortear 5',
    '!sortear 10 para pagar a pizza',
    '!sortear 3 para limpar a casa',
    '!sortear 1 para escolher o líder'
  ];

  private validationPipeline!: ValidationPipeline;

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

  async execute(context: CommandContextV2): Promise<void> {
    try {
      console.log(`🎲 [SortearCommand] Comando executado por ${context.senderJid}`);
      
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: false,
        blacklist: true,
        command: 'sortear'
      });

      if (!validation.ok) {
        console.log(`❌ [SortearCommand] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [SortearCommand] Validação centralizada aprovada');
      
      await this.reactMessage(context, '🎲');

      // Processar argumentos
      const { args } = context;
      
      if (!args || args.length === 0) {
        await this.sendMessage(context, 
          '🎲 *COMANDO SORTEAR*\n\n' +
          '📝 *Como usar:*\n' +
          '• `!sortear 5` - Sorteia 5 pessoas\n' +
          '• `!sortear 10 para pagar a pizza` - Sorteia 10 pessoas para pagar a pizza\n' +
          '• `!sortear 3 para limpar a casa` - Sorteia 3 pessoas para limpar a casa\n\n' +
          '💡 *Exemplos:*\n' +
          '• `!sortear 1` - Sorteia 1 pessoa\n' +
          '• `!sortear 5 para escolher o líder`\n' +
          '• `!sortear 20 para pagar a pizza`\n\n' +
          '🎯 *O comando irá marcar automaticamente os sorteados!*'
        );
        return;
      }

      // Validar número
      const quantity = parseInt(args[0]);
      if (isNaN(quantity) || quantity < 1 || quantity > 50) {
        await this.sendMessage(context, 
          '❌ *ERRO: Número inválido*\n\n' +
          '📝 *Use um número entre 1 e 50:*\n' +
          '• `!sortear 5` ✅\n' +
          '• `!sortear 0` ❌\n' +
          '• `!sortear 100` ❌\n\n' +
          '💡 *Exemplo correto:* `!sortear 10`'
        );
        return;
      }

      // Obter motivo (argumentos restantes)
      const reason = args.slice(1).join(' ').trim();
      
      // Obter membros do grupo
      const groupMembers = await this.getGroupMembers(context.groupJid!);
      
      if (!groupMembers || groupMembers.length === 0) {
        await this.sendMessage(context, 
          '❌ *ERRO: Nenhum membro encontrado*\n\n' +
          '🔍 Não foi possível obter a lista de membros do grupo.\n' +
          'Tente novamente em alguns segundos.'
        );
        return;
      }

      // Verificar se há membros suficientes
      if (groupMembers.length < quantity) {
        await this.sendMessage(context, 
          `❌ *ERRO: Membros insuficientes*\n\n` +
          `👥 *Membros no grupo:* ${groupMembers.length}\n` +
          `🎯 *Solicitado:* ${quantity}\n\n` +
          `💡 *Use um número menor:* ` +
          `!sortear ${Math.min(quantity, groupMembers.length)}`
        );
        return;
      }

      // Realizar sorteio
      const selectedMembers = this.performRandomSelection(groupMembers, quantity);
      
      // Gerar mensagem de resultado
      const resultMessage = this.generateResultMessage(selectedMembers, quantity, reason);
      
      // Enviar resultado com marcações
      await this.sendMessageWithMentions(context, resultMessage, selectedMembers);

      // Log da execução
      await this.commandLogService.logCommand({
        command: 'sortear',
        userId: context.senderJid,
        groupId: context.groupJid || context.chatId || '',
        success: true,
        executionTime: Date.now(),
        metadata: {
          quantity: quantity,
          totalMembers: groupMembers.length,
          reason: reason || 'Sem motivo específico'
        }
      });

    } catch (error) {
      console.error('❌ [SortearCommand] Erro na execução:', error);
      await this.handleError(context, error, 'Erro ao realizar sorteio');
    }
  }

  /**
   * 👥 OBTER MEMBROS DO GRUPO
   */
  private async getGroupMembers(groupJid: string): Promise<any[]> {
    try {
      console.log(`👥 [SortearCommand] Buscando membros do grupo ${groupJid}`);
      
      // Buscar membros ativos do grupo
      const members = await this.memberService.findMembers({
        groupId: groupJid,
        isActive: true
      });

      if (!members || members.length === 0) {
        console.log(`❌ [SortearCommand] Nenhum membro ativo encontrado no grupo ${groupJid}`);
        return [];
      }

      console.log(`✅ [SortearCommand] Encontrados ${members.length} membros ativos`);
      return members;

    } catch (error) {
      console.error(`❌ [SortearCommand] Erro ao buscar membros do grupo ${groupJid}:`, error);
      return [];
    }
  }

  /**
   * 🎲 REALIZAR SELEÇÃO ALEATÓRIA
   */
  private performRandomSelection(members: any[], quantity: number): any[] {
    console.log(`🎲 [SortearCommand] Realizando seleção aleatória de ${quantity} entre ${members.length} membros`);
    
    // Criar cópia do array para não modificar o original
    const availableMembers = [...members];
    const selectedMembers: any[] = [];

    // Algoritmo Fisher-Yates para embaralhamento
    for (let i = 0; i < quantity && availableMembers.length > 0; i++) {
      const randomIndex = Math.floor(Math.random() * availableMembers.length);
      const selectedMember = availableMembers.splice(randomIndex, 1)[0];
      selectedMembers.push(selectedMember);
    }

    console.log(`✅ [SortearCommand] Selecionados ${selectedMembers.length} membros`);
    return selectedMembers;
  }

  /**
   * 📝 GERAR MENSAGEM DE RESULTADO
   */
  private generateResultMessage(selectedMembers: any[], quantity: number, reason?: string): string {
    const timestamp = new Date().toLocaleString('pt-BR');
    const reasonText = reason ? ` para ${reason}` : '';
    
    let message = `🎲 *SORTEIO REALIZADO* 🎲\n\n`;
    message += `📅 *Data:* ${timestamp}\n`;
    message += `🎯 *Quantidade sorteada:* ${quantity} pessoa(s)\n`;
    if (reason) {
      message += `📝 *Motivo:* ${reason}\n`;
    }
    message += `\n🏆 *SORTEADOS:*\n\n`;

    // Listar sorteados
    selectedMembers.forEach((member, index) => {
      const displayName = member.pushName || member.name || member.displayName || 'Usuário';
      const number = member.number ? this.formatNumber(member.number) : 'N/A';
      
      message += `${index + 1}. 👤 *${displayName}*\n`;
      message += `   📞 ${number}\n\n`;
    });

    message += `━━━━━━━━━━━━━━━━━━━━━━\n\n`;
    message += `🎉 *Parabéns aos sorteados!*\n`;
    message += `💡 *Use !sortear [número] para outro sorteio*`;

    return message;
  }

  /**
   * 📤 ENVIAR MENSAGEM COM MARCAÇÕES
   */
  private async sendMessageWithMentions(context: CommandContextV2, message: string, selectedMembers: any[]): Promise<void> {
    try {
      // Primeiro enviar a mensagem principal
      await this.sendMessage(context, message);

      // Aguardar um pouco para evitar spam
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Enviar marcações dos sorteados
      if (selectedMembers.length > 0) {
        let mentionMessage = `🎯 *SORTEADOS MARCADOS:*\n\n`;
        
        selectedMembers.forEach((member, index) => {
          const displayName = member.pushName || member.name || member.displayName || 'Usuário';
          mentionMessage += `${index + 1}. @${member.id.split('@')[0]} (${displayName})\n`;
        });

        mentionMessage += `\n🎉 *Parabéns! Vocês foram sorteados!*`;

        // 🎯 BAILEYS V7: Usar MentionUtils com fallback para LIDs
        const selectedJids = selectedMembers.map(member => member.id);
        await MentionUtils.sendMultipleMentionMessage(
          context.sock,
          context.chatId,
          mentionMessage,
          selectedJids
        );
      }

    } catch (error) {
      console.error('❌ [SortearCommand] Erro ao enviar mensagem com marcações:', error);
      // Se falhar, pelo menos a mensagem principal foi enviada
    }
  }

  /**
   * 📞 FORMATAR NÚMERO PARA EXIBIÇÃO
   */
  private formatNumber(number: string): string {
    if (!number) return 'N/A';
    
    // Formatar número brasileiro
    if (number.length === 13 && number.startsWith('55')) {
      return `+55 ${number.substring(2, 4)} ${number.substring(4, 9)}-${number.substring(9)}`;
    } else if (number.length === 12 && number.startsWith('55')) {
      return `+55 ${number.substring(2, 4)} ${number.substring(4, 8)}-${number.substring(8)}`;
    } else {
      return `+${number}`;
    }
  }
}
