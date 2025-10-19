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
 * 📋 COMANDO REGRAS - VERSÃO REFATORADA
 * 
 * Envia as regras do grupo e marca todos os membros.
 * Sistema de exibição de regras com menções automáticas.
 */
@injectable()
export class RegrasCommandV2 extends BaseCommandV2 {
  readonly name = 'regras';
  readonly description = 'Envia as regras do grupo e marca todos os membros';
  readonly category = 'admin' as const;
  readonly usage = '!regras';
  readonly aliases = ['rules', 'normas'];
  readonly examples = [
    '!regras'
  ];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: true,
    requiresUserAdmin: true,
    requiresBotAdmin: false,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 2 segundos de cooldown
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
        command: 'regras'
      });

      if (!validation.ok) {
        console.log(`❌ [RegrasCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [RegrasCommandV2] Validação centralizada aprovada');
      
      
      const { sock, groupJid, isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, 
          '❌ *Este comando só funciona em grupos!*'
        );
        return;
      }

      // Enviar reação de processamento
      await this.reactMessage(context, '📋');

      // Obter informações reais do grupo
      const groupMeta = await sock.groupMetadata(groupJid);
      const groupDescription = groupMeta.desc || "Este grupo não possui descrição definida.";

      // Preparar mensagem com regras
      const rulesMessage = `📋 *REGRAS DO GRUPO*\n\n` +
                          `${groupDescription}\n\n` +
                          `👥 *Membros:* ${groupMeta.participants.length}\n` +
                          `📅 *Criado em:* ${new Date(groupMeta.creation * 1000).toLocaleDateString('pt-BR')}\n\n` +
                          `⚠️ *Respeite as regras para manter um ambiente agradável!*`;

      // Enviar regras com menção de todos os membros
      await sock.sendMessage(groupJid || '', {
        text: rulesMessage,
        mentions: groupMeta.participants.map((p: any) => p.id)
      });

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao exibir regras do grupo');
    }
  }

}
