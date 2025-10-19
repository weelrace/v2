import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { MentionUtils } from '@/utils/MentionUtils';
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
export class QuemCommandV2 extends BaseCommandV2 {
  readonly name = 'quem';
  readonly description = '🎲 Seleciona um ou mais membros aleatórios do grupo';
  readonly category = 'utils' as const;
  readonly usage = '!quem [número] [pergunta]';
  readonly aliases = ['quem', 'who', 'sorteio', 'random'];
  readonly examples = ['!quem', '!quem 1', '!sorteio 3', '!quem 2 quem vai pagar a conta?'];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: true,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE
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
        command: 'quemcommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [QuemCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [QuemCommandV2] Validação centralizada aprovada');
      const { isGroup, args, groupJid, sock } = context;

      if (!isGroup) {
        await this.sendMessage(context, '❌ *Este comando só funciona em grupos!*');
        return;
      }

      await this.reactMessage(context, '🎲');

      // Obter participantes reais do grupo
      const groupMeta = await sock.groupMetadata(groupJid);
      const participants = groupMeta.participants.filter((p: any) => p.admin !== 'superadmin');
      
      if (participants.length === 0) {
        await this.sendMessage(context, '❌ *Não há membros suficientes no grupo para o sorteio!*');
        return;
      }

      // Determinar quantas pessoas sortear
      let numeroPessoas = 1;
      let pergunta = 'quem foi selecionado?';
      
      if (args && args.length > 0) {
        const primeiroArg = parseInt((args && args[0]));
        if (!isNaN(primeiroArg) && primeiroArg > 0) {
          numeroPessoas = Math.min(primeiroArg, participants.length);
          pergunta = (args || []).slice(1).join(' ') || 'quem foi selecionado?';
        } else {
          pergunta = (args || []).join(' ');
        }
      }

      // Embaralhar participantes e selecionar
      const shuffled = participants.sort(() => 0.5 - Math.random());
      const selecionados = shuffled.slice(0, numeroPessoas);

      // Construir mensagem com menções
      let mensagem = "🎲 *SORTEIO REALIZADO!*\n\n";
      
      if (pergunta !== 'quem foi selecionado?') {
        mensagem += `❓ *Pergunta:* ${pergunta}\n\n`;
      }
      
      mensagem += `🎯 *Resultado:*\n`;
      
      if (numeroPessoas === 1) {
        // Usar MentionUtils para marcar uma pessoa
        mensagem += `• @usr`;
        await MentionUtils.sendMentionMessage(
          context.sock,
          context.groupJid || context.chatId || '',
          mensagem,
          selecionados[0].id,
          selecionados[0].name
        );
      } else {
        // Usar MentionUtils para marcar múltiplas pessoas
        selecionados.forEach((participante: any, index: any) => {
          mensagem += `• @usr${index + 1}\n`;
        });
        
        await MentionUtils.sendParticipantMentionMessage(
          context.sock,
          context.groupJid || context.chatId || '',
          mensagem,
          selecionados.map((p: any) => ({ id: p.id, name: p.name }))
        );
      }
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro no sorteio');
    }
  }
}
