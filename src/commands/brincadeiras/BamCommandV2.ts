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
import { QuotedMessageUtils } from '@/utils/QuotedMessageUtils';
import { MentionUtils } from '@/utils/MentionUtils';

/**
 * 🚫 COMANDO BAM - VERSÃO REFATORADA COM BAILEYS V7
 * 
 * Dá um ban falso para alguém (não remove do grupo).
 * Comando de brincadeira para simular remoção de usuários.
 * 
 * Demonstra o uso das boas práticas do Baileys v7:
 * - Mensagens quoted (respostas)
 * - Menções com fallback para LIDs
 * - Identificação correta de participantes
 */
@injectable()
export class BamCommandV2 extends BaseCommandV2 {
  readonly name = 'bam';
  readonly description = 'Dá um ban falso para alguém (não remove do grupo) - Baileys V7 Demo';
  readonly category = 'brincadeiras' as const;
  readonly usage = '!bam @usuario';
  readonly aliases = ['bam'];
  readonly examples = [
    '!bam @usuario1',
    '!bam @amigo'
  ];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: true,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 0
  };
  constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor,
    @inject(TYPES.ValidationPipeline) private validationPipeline: ValidationPipeline
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
    
  }

  


  async execute(context: CommandContextV2): Promise<void> {
    try {
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'bamcommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [BamCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [BamCommandV2] Validação centralizada aprovada');
      
      // 🎯 BAILEYS V7: Usar QuotedMessageUtils para extrair menções
      const mentionedJids = QuotedMessageUtils.extractMentionsFromMessage(context.message);
      
      if (mentionedJids.length === 0) {
        // 🎯 BAILEYS V7: Usar mensagem quoted para resposta
        await QuotedMessageUtils.sendQuotedMessageWithSenderMention(
          context.sock,
          context.chatId,
          "❌ *Você precisa marcar alguém!*\n\n" +
          "*Uso:* `!bam @usuario`\n" +
          "*Exemplo:* `!bam @amigo`",
          context.message,
          context.userName
        );
        return;
      }

      // Pegar a primeira menção
      const targetJid = mentionedJids[0];

      // Enviar reação de processamento
      await this.reactMessage(context, '🚫');

      // 🎯 BAILEYS V7: Usar MentionUtils para processar comando com menção
      const bamMessage = `🚫 *@usr foi removido com sucesso!*\n\n💥 *BAM!* O usuário foi banido do grupo.\n✅ Operação concluída com sucesso.`;
      
      // Usar MentionUtils com fallback para LIDs
      await MentionUtils.sendMentionMessage(
        context.sock,
        context.chatId,
        bamMessage,
        targetJid
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao executar comando bam');
    }
  }
}
