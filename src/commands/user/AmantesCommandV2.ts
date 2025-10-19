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
export class AmantesCommandV2 extends BaseCommandV2 {
  readonly name = 'amantes';
  readonly description = '💕 Amanda "revela" aleatoriamente dois membros do grupo como "amantes secretos" (para fins de diversão)';
  readonly category = 'user' as const;
  readonly usage = '!amantes';
  readonly aliases = ['affair', 'secreto', 'forbidden'];
  readonly examples = ['!amantes', '!affair', '!secreto'];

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
        command: 'amantescommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [AmantesCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [AmantesCommandV2] Validação centralizada aprovada');
      const { isGroup, groupJid, sock } = context;

      if (!isGroup) {
        await this.sendMessage(context, '❌ *Este comando só funciona em grupos!*');
        return;
      }

      await this.reactMessage(context, '💕');

      // Obter participantes reais do grupo
      const groupMeta = await sock.groupMetadata(groupJid);
      const participants = groupMeta.participants.filter((p: any) => p.admin !== 'superadmin');
      
      if (participants.length < 2) {
        await this.sendMessage(context, '❌ *Precisa de pelo menos 2 membros no grupo para revelar amantes!*');
        return;
      }

      // Simular investigação
      await new Promise(resolve => setTimeout(resolve, 1500));

      // Selecionar 2 participantes aleatórios
      const shuffled = participants.sort(() => 0.5 - Math.random());
      const pessoa1 = shuffled[0];
      const pessoa2 = shuffled[1];

      // Gerar intensidade aleatória
      const intensidade = Math.floor(Math.random() * 30) + 70; // 70-99%

      // 🔧 CORREÇÃO: Usar nomes ao invés de IDs
      const nome1 = pessoa1.pushName || pessoa1.id.split('@')[0];
      const nome2 = pessoa2.pushName || pessoa2.id.split('@')[0];

      await this.sendMessage(context, 
        `💕 *AMANTES SECRETOS REVELADOS!* 🔥\n\n${nome1} + ${nome2}\n💖 Intensidade: ${intensidade}%`,
        [pessoa1.id, pessoa2.id]
      );

      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao revelar amantes secretos');
    }
  }
}
