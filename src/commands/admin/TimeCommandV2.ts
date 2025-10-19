import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';

@injectable()
export class TimeCommandV2 extends BaseCommandV2 {
  readonly name = 'time';
  readonly description = '⏰ Exibe informações de tempo e data';
  readonly category = 'admin' as const;
  readonly usage = '!time [fuso]';
  readonly aliases = ['tempo', 'hora', 'data'];
  readonly examples = ['!time', '!time utc', '!time america/sao_paulo'];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: false,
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
        command: 'time'
      });

      if (!validation.ok) {
        console.log(`❌ [TimeCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [TimeCommandV2] Validação centralizada aprovada');
      
      
      const { args } = context;
      const timezone = (args && args[0]) || 'America/Sao_Paulo';

      await this.reactMessage(context, '⏰');

      const now = new Date();
      const utc = new Date(now.getTime() + (now.getTimezoneOffset() * 60000));

      await this.sendMessage(context, 
        "⏰ *INFORMAÇÕES DE TEMPO E DATA*\n\n" +
        "🌍 *Fuso horário:* " + timezone + "\n" +
        "📅 *Data atual:* " + now.toLocaleDateString('pt-BR') + "\n" +
        "🕐 *Hora atual:* " + now.toLocaleTimeString('pt-BR') + "\n" +
        "🌐 *UTC:* " + utc.toISOString() + "\n\n" +
        "📊 *Informações adicionais:*\n" +
        "• Dia da semana: " + now.toLocaleDateString('pt-BR', { weekday: 'long' }) + "\n" +
        "• Mês: " + now.toLocaleDateString('pt-BR', { month: 'long' }) + "\n" +
        "• Ano: " + now.getFullYear() + "\n" +
        "• Dia do ano: " + Math.ceil((now.getTime() - new Date(now.getFullYear(), 0, 1).getTime()) / 86400000) + "\n\n" +
        "🕐 *Outros fusos horários:*\n" +
        "• Nova York: " + now.toLocaleString('pt-BR', { timeZone: 'America/New_York' }) + "\n" +
        "• Londres: " + now.toLocaleString('pt-BR', { timeZone: 'Europe/London' }) + "\n" +
        "• Tóquio: " + now.toLocaleString('pt-BR', { timeZone: 'Asia/Tokyo' }) + "\n" +
        "• Sydney: " + now.toLocaleString('pt-BR', { timeZone: 'Australia/Sydney' }) + "\n\n" +
        "💡 *Comandos disponíveis:*\n" +
        "• !time utc - Horário UTC\n" +
        "• !time america/sao_paulo - Horário de SP\n" +
        "• !time europe/london - Horário de Londres"
      );

      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao exibir informações de tempo');
    }
  }
}
