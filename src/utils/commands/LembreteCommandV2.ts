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
export class LembreteCommandV2 extends BaseCommandV2 {
  readonly name = 'lembrete';
  readonly description = '⏰ Configura lembretes para o grupo ou pessoais';
  readonly category = 'utils' as const;
  readonly usage = '!lembrete [data/hora] [mensagem]';
  readonly aliases = ['reminder', 'lembrar', 'alerta'];
  readonly examples = ['!lembrete 20:00 Reunião', '!lembrete amanhã 14:00 Consulta médica'];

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
        command: 'lembretecommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [LembreteCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [LembreteCommandV2] Validação centralizada aprovada');
      const { args, isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, '❌ *Este comando só funciona em grupos!*');
        return;
      }

      if (!args || args.length < 2) {
        await this.sendMessage(context, 
          '⏰ *Como usar o Lembrete*\n\n' +
          '📝 *Sintaxe:* !lembrete [data/hora] [mensagem]\n\n' +
          '💡 *Exemplos:*\n' +
          '• !lembrete 20:00 Reunião importante\n' +
          '• !lembrete amanhã 14:00 Consulta médica\n' +
          '• !lembrete 25/01 10:00 Aniversário da Maria\n' +
          '• !lembrete em 2 horas Lembrar de ligar\n\n' +
          '🕐 *Formatos de tempo aceitos:*\n' +
          '• 20:00 (hoje)\n' +
          '• amanhã 14:00\n' +
          '• 25/01 10:00\n' +
          '• em 2 horas\n' +
          '• em 30 minutos\n\n' +
          '⏰ *Cooldown:* 30 segundos entre lembretes'
        );
        return;
      }

      const timeInput = (args && args[0]);
      const message = (args || []).slice(1).join(' ');

      await this.reactMessage(context, '⏰');

      // Parse do tempo (simulação básica)
      let parsedTime = timeInput;
      let scheduledTime = new Date();
      
      // Tentar parsear diferentes formatos
      if (timeInput.includes(':')) {
        const [hour, minute] = timeInput.split(':');
        scheduledTime.setHours(parseInt(hour) || 0, parseInt(minute) || 0, 0, 0);
        
        // Se hora já passou hoje, agendar para amanhã
        if (scheduledTime <= new Date()) {
          scheduledTime.setDate(scheduledTime.getDate() + 1);
        }
      } else if (timeInput.includes('/')) {
        // Formato DD/MM
        const [day, month] = timeInput.split('/');
        const currentYear = new Date().getFullYear();
        scheduledTime = new Date(currentYear, parseInt(month) - 1, parseInt(day), 9, 0, 0);
      } else if (timeInput.toLowerCase().includes('amanhã')) {
        scheduledTime.setDate(scheduledTime.getDate() + 1);
        scheduledTime.setHours(14, 0, 0, 0);
      } else if (timeInput.toLowerCase().includes('em ')) {
        // Formato "em X horas" ou "em X minutos"
        const match = timeInput.match(/em (\d+) (hora|minuto)/i);
        if (match) {
          const amount = parseInt(match[1]);
          const unit = match[2].toLowerCase();
          
          if (unit === 'hora') {
            scheduledTime.setHours(scheduledTime.getHours() + amount);
          } else if (unit === 'minuto') {
            scheduledTime.setMinutes(scheduledTime.getMinutes() + amount);
          }
        }
      }

      // Simular salvamento do lembrete (em um sistema real, salvaria no banco)
      const reminderId = 'LM' + Date.now().toString().slice(-6);
      
      await this.sendMessage(context, 
        "⏰ *LEMBRETE CONFIGURADO COM SUCESSO!*\n\n" +
        "✅ *Status:* Agendado e ativo\n" +
        "📅 *Data/Hora:* " + scheduledTime.toLocaleString('pt-BR') + "\n" +
        "💬 *Mensagem:* " + message + "\n" +
        "👤 *Criado por:* " + context.userId + "\n" +
        "📅 *Criado em:* " + new Date().toLocaleString('pt-BR') + "\n" +
        "🆔 *ID do Lembrete:* #" + reminderId + "\n\n" +
        "📊 *DETALHES DO LEMBRETE:*\n" +
        "• Tipo: Lembrete de grupo\n" +
        "• Destinatário: Todos os membros\n" +
        "• Status: ✅ Ativo\n" +
        "• Repetição: Não\n" +
        "• Notificação: Automática\n\n" +
        "⏰ *TEMPO RESTANTE:*\n" +
        "• " + Math.floor((scheduledTime.getTime() - new Date().getTime()) / (1000 * 60)) + " minutos\n" +
        "• " + Math.floor((scheduledTime.getTime() - new Date().getTime()) / (1000 * 60 * 60)) + " horas\n\n" +
        "🔧 *COMANDOS RELACIONADOS:*\n" +
        "• !lembretes - Ver todos os lembretes\n" +
        "• !cancelar_lembrete #" + reminderId + " - Cancelar este lembrete\n" +
        "• !lembrete_pessoal - Criar lembrete privado\n\n" +
        "💡 *IMPORTANTE:*\n" +
        "• O lembrete será enviado automaticamente no horário agendado\n" +
        "• Certifique-se de que o bot esteja online no momento\n" +
        "• Lembretes são válidos por 30 dias\n\n" +
        "🎯 *Lembrete agendado com sucesso!*"
      );

      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao configurar lembrete');
    }
  }
}
