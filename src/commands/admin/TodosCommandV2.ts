import { BaseCommandV2, CommandContextV2 } from '@/core/v2/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { normalizeJid } from '@/utils/jidUtils';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { UserServiceV2 } from '@/services/v2/UserServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { MentionUtils } from '@/utils/MentionUtils';

@injectable()
export class TodosCommandV2 extends BaseCommandV2 {
  readonly name = 'todos';
  readonly description = '📢 Marca todos os membros do grupo com mensagem personalizada';
  readonly category = 'admin' as const;
  readonly usage = '!todos [mensagem] | !todos mm [mensagem]';
  readonly aliases = ['mt', 'marcartodos', 'all', 'marcar', 'cornos', 'todes', 'toddy', 'nescal'];
  readonly examples = ['!todos', '!todos Atenção!', '!todos mm', '!cornos', '!todes'];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: true,
    requiresUserAdmin: true,
    requiresBotAdmin: false,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE
  };
  constructor(
    @inject(TYPES.UserServiceV2) userService: UserServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor,
    @inject(TYPES.ValidationPipeline) validationPipeline: ValidationPipeline
  ) {
    super('todos', ['mt', 'marcartodos', 'all', 'marcar', 'cornos', 'todes', 'toddy', 'nescal'], '📢 Marca todos os membros do grupo com mensagem personalizada', userService, messageService, commandLogService, statsService, performanceMonitor);
    this.validationPipeline = validationPipeline;
  }

  private validationPipeline: ValidationPipeline;


  async execute(context: CommandContextV2): Promise<void> {
    try {
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'todos'
      });

      if (!validation.ok) {
        console.log(`❌ [TodosCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [TodosCommandV2] Validação centralizada aprovada');
      
      
      const { args, isGroup, sock, chatId } = context;

      if (!isGroup) {
        await this.sendMessage(context, '❌ *Este comando só funciona em grupos!*');
        return;
      }

      await this.reactMessage(context, '📢');

      // Determinar tipo de marcação baseado no comando usado
      const commandUsed = context.commandName.toLowerCase();
      let message = context.args && context.args.length > 0 ? (context.args || []).join(' ') : 'Atenção!';
      let mentionType = '';

      // Obter participantes reais do grupo
      const groupMeta = await sock.groupMetadata(chatId);
      const allParticipants = groupMeta.participants;
      const admins = allParticipants.filter((p: any) => p.admin === 'admin' || p.admin === 'superadmin');
      const members = allParticipants.filter((p: any) => !p.admin);

      let participantsToMention: string[] = [];

      // Lógica baseada no comando usado
      if (commandUsed === 'mm' || (args && args[0])?.toLowerCase() === 'mm' || (args && args[0])?.toLowerCase() === 'membros') {
        participantsToMention = members.map((p: any) => normalizeJid(p.id));
        mentionType = 'Membros';
        message = args && args.length > 1 ? (args || []).slice(1).join(' ') : 'Atenção todos os membros!';
      } else {
        // Comandos como 'todos', 'cornos', 'todes', 'toddy', 'nescal', 'all'
        participantsToMention = allParticipants.map((p: any) => normalizeJid(p.id));
        mentionType = 'Todos os membros';
        
        // Mensagens personalizadas para cada comando
        if (commandUsed === 'cornos') {
          message = context.args && context.args.length > 0 ? (context.args || []).join(' ') : 'Atenção todos os cornos! 😏';
        } else if (commandUsed === 'todes') {
          message = context.args && context.args.length > 0 ? (context.args || []).join(' ') : 'Atenção todes!';
        } else if (commandUsed === 'toddy') {
          message = context.args && context.args.length > 0 ? (context.args || []).join(' ') : 'Atenção seus toddy!';
        } else if (commandUsed === 'nescal') {
          message = context.args && context.args.length > 0 ? (context.args || []).join(' ') : 'Atenção seus nescal!';
        } else {
          message = context.args && context.args.length > 0 ? (context.args || []).join(' ') : 'Atenção!';
        }
      }

      // ✅ IMPLEMENTAÇÃO BASEADA NO SISTEMA DE BOAS-VINDAS
      // Usar a mesma lógica de marcação do WelcomeServiceV2
      
      // Construir mensagem com marcação igual ao sistema de boas-vindas
      const finalMessage = `🚨 Atenção ${mentionType.toLowerCase()}!\n\n${message}`;
      
      // 🎯 BAILEYS V7: Usar MentionUtils com fallback para LIDs
      await MentionUtils.sendMultipleMentionMessage(
        sock,
        chatId,
        finalMessage,
        participantsToMention
      );

      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao marcar membros');
    }
  }
}
