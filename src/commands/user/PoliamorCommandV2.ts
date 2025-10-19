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
export class PoliamorCommandV2 extends BaseCommandV2 {
  readonly name = 'poliamor';
  readonly description = '💕 Forma um trio poliamoroso aleatório no grupo (de brincadeira)';
  readonly category = 'user' as const;
  readonly usage = '!poliamor';
  readonly aliases = ['trio', 'threesome', 'triangulo'];
  readonly examples = ['!poliamor'];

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
    @inject(TYPES.ValidationPipeline) validationPipeline: ValidationPipeline
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
    this.validationPipeline = validationPipeline;
  }

  private validationPipeline!: ValidationPipeline;


  async execute(context: CommandContextV2): Promise<void> {
    try {
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'poliamorcommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [PoliamorCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [PoliamorCommandV2] Validação centralizada aprovada');
      const { isGroup, groupJid, sock } = context;

      if (!isGroup) {
        await this.sendMessage(context, '❌ *Este comando só funciona em grupos!*');
        return;
      }

      await this.reactMessage(context, '💕');

      // Obter participantes reais do grupo
      const groupMeta = await sock.groupMetadata(groupJid);
      const participants = groupMeta.participants.filter((p: any) => p.admin !== 'superadmin');
      
      if (participants.length < 3) {
        await this.sendMessage(context, '❌ *Precisa de pelo menos 3 membros no grupo para formar trio!*');
        return;
      }

      // Simular formação
      await new Promise(resolve => setTimeout(resolve, 1500));

      // Selecionar 3 participantes aleatórios
      const shuffled = participants.sort(() => 0.5 - Math.random());
      const pessoa1 = shuffled[0];
      const pessoa2 = shuffled[1];
      const pessoa3 = shuffled[2];

      // Gerar compatibilidade aleatória
      const compatibilidade = Math.floor(Math.random() * 30) + 70; // 70-99%

      // 🔧 CORREÇÃO: Usar nomes ao invés de IDs
      const nome1 = pessoa1.pushName || pessoa1.id.split('@')[0];
      const nome2 = pessoa2.pushName || pessoa2.id.split('@')[0];
      const nome3 = pessoa3.pushName || pessoa3.id.split('@')[0];

      await this.sendMessage(context, 
        `💕 *TRIO POLIAMOROSO FORMADO!* 🔥\n\n${nome1} + ${nome2} + ${nome3}\n💖 Compatibilidade: ${compatibilidade}%`,
        [pessoa1.id, pessoa2.id, pessoa3.id]
      );

      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao formar trio poliamoroso');
    }
  }
}
