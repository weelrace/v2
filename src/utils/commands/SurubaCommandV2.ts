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
export class SurubaCommandV2 extends BaseCommandV2 {
  readonly name = 'suruba';
  readonly description = '🔥 Forma suruba';
  readonly category = 'utils' as const;
  readonly usage = '!suruba';
  readonly aliases = ['suruba'];
  readonly examples = ['!suruba'];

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
        command: 'surubacommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [SurubaCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [SurubaCommandV2] Validação centralizada aprovada');
      const { isGroup, groupJid, sock } = context;

      if (!isGroup) {
        await this.sendMessage(context, '❌ *Este comando só funciona em grupos!*');
        return;
      }

      await this.reactMessage(context, '🔥');

      // Obter participantes reais do grupo
      const groupMeta = await sock.groupMetadata(groupJid);
      const participants = groupMeta.participants.filter((p: any) => p.admin !== 'superadmin');
      
      if (participants.length < 4) {
        await this.sendMessage(context, '❌ *Precisa de pelo menos 4 membros no grupo para formar uma suruba!*');
        return;
      }

      // Simular seleção
      await new Promise(resolve => setTimeout(resolve, 1500));

      // Selecionar 4 participantes aleatórios
      const shuffled = participants.sort(() => 0.5 - Math.random());
      const pessoa1 = shuffled[0];
      const pessoa2 = shuffled[1];
      const pessoa3 = shuffled[2];
      const pessoa4 = shuffled[3];

      // Gerar compatibilidade aleatória
      const compatibilidade = Math.floor(Math.random() * 30) + 70; // 70-99%

      // ✅ IMPLEMENTAÇÃO BASEADA NO SISTEMA DE BOAS-VINDAS
      // Usar a mesma lógica de marcação do WelcomeServiceV2
      
      // Normalizar JIDs (priorizar @s.whatsapp.net, fallback para @lid)
      const normalizedJid1 = pessoa1.id.includes('@s.whatsapp.net') ? pessoa1.id : pessoa1.id;
      const normalizedJid2 = pessoa2.id.includes('@s.whatsapp.net') ? pessoa2.id : pessoa2.id;
      const normalizedJid3 = pessoa3.id.includes('@s.whatsapp.net') ? pessoa3.id : pessoa3.id;
      const normalizedJid4 = pessoa4.id.includes('@s.whatsapp.net') ? pessoa4.id : pessoa4.id;
      
      // Extrair números para menção (igual ao sistema de boas-vindas)
      const numero1 = normalizedJid1.split('@')[0];
      const numero2 = normalizedJid2.split('@')[0];
      const numero3 = normalizedJid3.split('@')[0];
      const numero4 = normalizedJid4.split('@')[0];
      
      // Obter nomes dos participantes
      const nome1 = pessoa1.name || numero1;
      const nome2 = pessoa2.name || numero2;
      const nome3 = pessoa3.name || numero3;
      const nome4 = pessoa4.name || numero4;
      
      // Construir mensagem com marcação igual ao sistema de boas-vindas
      const message = `🔥 *SURUBA FORMADA!* 💕\n\n@${numero1} + @${numero2} + @${numero3} + @${numero4}\n💕 Compatibilidade: ${compatibilidade}%`;
      
      // Enviar mensagem com menções usando a mesma lógica do sistema de boas-vindas
      await sock.sendMessage(groupJid, {
        text: message,
        mentions: [normalizedJid1, normalizedJid2, normalizedJid3, normalizedJid4]
      });

      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao formar suruba');
    }
  }
}
