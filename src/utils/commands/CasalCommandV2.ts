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
export class CasalCommandV2 extends BaseCommandV2 {
  readonly name = 'casal';
  readonly description = '💕 Forma casal aleatório';
  readonly category = 'utils' as const;
  readonly usage = '!casal';
  readonly aliases = ['casal'];
  readonly examples = ['!casal'];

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
        command: 'casalcommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [CasalCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [CasalCommandV2] Validação centralizada aprovada');
      const { isGroup, groupJid, sock } = context;

      if (!isGroup) {
        await this.sendMessage(context, '❌ *Este comando só funciona em grupos!*');
        return;
      }

      await this.reactMessage(context, '💕');

      // Obter participantes reais do grupo
      const groupMeta = await sock.groupMetadata(groupJid);
      const participants = groupMeta.participants.filter((p: { admin?: string; id: string; name?: string }) => p.admin !== 'superadmin');
      
      if (participants.length < 2) {
        await this.sendMessage(context, '❌ *Precisa de pelo menos 2 membros no grupo para formar um casal!*');
        return;
      }

      // Embaralhar participantes e selecionar 2
      const shuffled = participants.sort(() => 0.5 - Math.random());
      const casal = shuffled.slice(0, 2);
      
      const compatibilidade = Math.floor(Math.random() * 40 + 60); // 60-100%

      // ✅ IMPLEMENTAÇÃO BASEADA NO SISTEMA DE BOAS-VINDAS
      // Usar a mesma lógica de marcação do WelcomeServiceV2
      
      // Normalizar JIDs (priorizar @s.whatsapp.net, fallback para @lid)
      const normalizedJid1 = casal[0].id.includes('@s.whatsapp.net') ? casal[0].id : casal[0].id;
      const normalizedJid2 = casal[1].id.includes('@s.whatsapp.net') ? casal[1].id : casal[1].id;
      
      // Extrair números para menção (igual ao sistema de boas-vindas)
      const numero1 = normalizedJid1.split('@')[0];
      const numero2 = normalizedJid2.split('@')[0];
      
      // Obter nomes dos participantes
      const nome1 = casal[0].name || numero1;
      const nome2 = casal[1].name || numero2;
      
      // Construir mensagem com marcação igual ao sistema de boas-vindas
      const message = `💕 *CASAL FORMADO!* 💑\n\n@${numero1} 💕 @${numero2}\n💖 Compatibilidade: ${compatibilidade}%`;
      
      // Enviar mensagem com menções usando a mesma lógica do sistema de boas-vindas
      await sock.sendMessage(groupJid, {
        text: message,
        mentions: [normalizedJid1, normalizedJid2]
      });

      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao formar casal');
    }
  }
}
