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
 * 👑 COMANDO ADMS - VERSÃO REFATORADA
 * 
 * Marca apenas os administradores do grupo.
 * Comando privado para uso exclusivo de administradores.
 */
@injectable()
export class AdmsCommandV2 extends BaseCommandV2 {
  readonly name = 'adms';
  readonly description = '👑 Marca apenas os administradores do grupo (comando privado)';
  readonly category = 'admin' as const;
  readonly usage = '!adms [mensagem]';
  readonly aliases = ['admins', 'administradores'];
  readonly examples = [
    '!adms',
    '!adms Reunião de administradores!',
    '!admins Atenção!'
  ];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: true,
    requiresUserAdmin: true,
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
        command: 'adms'
      });

      if (!validation.ok) {
        console.log(`❌ [AdmsCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [AdmsCommandV2] Validação centralizada aprovada');
      
      
      const { args, isGroup, sock, groupJid } = context;

      if (!isGroup) {
        await this.sendMessage(context, '❌ *Este comando só funciona em grupos!*');
        return;
      }

      await this.reactMessage(context, '👑');

      // Extrair mensagem personalizada
      const message = context.args && context.args.length > 0 ? (context.args || []).join(' ') : 'Atenção administradores!';

      // Obter participantes reais do grupo
      const groupMeta = await sock.groupMetadata(groupJid);
      const admins = groupMeta.participants.filter((p: any) => p.admin === 'admin' || p.admin === 'superadmin');
      
      if (admins.length === 0) {
        await this.sendMessage(context, 
          '❌ *Não há administradores para marcar neste grupo!*'
        );
        return;
      }

      // Enviar mensagem com menções reais
      await sock.sendMessage(groupJid || '', {
        text: `👑 *MENSAGEM PARA ADMINISTRADORES*\n\n💬 *Mensagem:* ${message}\n\n👑 *${admins.length} administradores marcados!*`,
        mentions: admins.map((p: any) => p.id)
      });

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao marcar administradores');
    }
  }
}