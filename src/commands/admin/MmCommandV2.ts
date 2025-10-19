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

/**
 * 👥 COMANDO MM - VERSÃO REFATORADA
 * 
 * Marca apenas os membros comuns do grupo.
 * Exclui administradores da marcação.
 */
@injectable()
export class MmCommandV2 extends BaseCommandV2 {
  readonly name = 'mm';
  readonly description = '👥 Marca apenas os membros comuns do grupo (exclui administradores)';
  readonly category = 'admin' as const;
  readonly usage = '!mm [mensagem] | !mm (responder mensagem)';
  readonly aliases = ['marcarmembros', 'membros', 'members', 'marcar'];
  readonly examples = [
    '!mm',
    '!mm Atenção todos!',
    '!mm (respondendo mensagem)',
    '!marcarmembros Nova regra'
  ];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: true,
    requiresUserAdmin: true,
    requiresBotAdmin: true,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 30 segundos de cooldown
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
        command: 'mm'
      });

      if (!validation.ok) {
        console.log(`❌ [MmCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [MmCommandV2] Validação centralizada aprovada');
      
      
      const { text, isGroup, sock, groupJid } = context;

      if (!isGroup) {
        await this.sendMessage(context, 
          '❌ *Este comando só funciona em grupos!*'
        );
        return;
      }

      // Enviar reação de processamento
      await this.reactMessage(context, '👥');

      // Extrair mensagem personalizada
      const customMessage = (context.text || '').replace(/^!mm\s+/, '').trim();
      const message = customMessage || 'Atenção todos os membros!';

      // Obter participantes reais do grupo
      const groupMeta = await sock.groupMetadata(groupJid);
      const members = groupMeta.participants.filter((p: any) => !p.admin);
      
      if (members.length === 0) {
        await this.sendMessage(context, 
          '❌ *Não há membros comuns para marcar neste grupo!*'
        );
        return;
      }

      // Enviar mensagem com menções reais
      await sock.sendMessage(groupJid || '', {
        text: `📢 *MENSAGEM PARA MEMBROS COMUNS*\n\n💬 *Mensagem:* ${message}\n\n👥 *${members.length} membros marcados!*`,
        mentions: members.map((p: any) => p.id)
      });

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao marcar membros');
    }
  }
}
