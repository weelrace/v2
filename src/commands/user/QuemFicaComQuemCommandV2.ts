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
export class QuemFicaComQuemCommandV2 extends BaseCommandV2 {
  readonly name = 'quemficacomquem';
  readonly description = '💕 Amanda faz um sorteio completo, formando todos os pares possíveis dentro do grupo';
  readonly category = 'user' as const;
  readonly usage = '!quemficacomquem [número]';
  readonly aliases = ['quemcomquem', 'pares', 'matchmaking'];
  readonly examples = ['!quemficacomquem', '!quemficacomquem 3', '!pares 5'];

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
        command: 'quemficacomquemcommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [QuemFicaComQuemCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [QuemFicaComQuemCommandV2] Validação centralizada aprovada');
      const { isGroup, args, groupJid, sock } = context;

      if (!isGroup) {
        await this.sendMessage(context, '❌ *Este comando só funciona em grupos!*');
        return;
      }

      await this.reactMessage(context, '💕');

      // Obter participantes reais do grupo
      const groupMeta = await sock.groupMetadata(groupJid);
      const participants = groupMeta.participants.filter((p: { admin?: string; id: string; name?: string }) => p.admin !== 'superadmin');
      
      if (participants.length < 2) {
        await this.sendMessage(context, '❌ *Precisa de pelo menos 2 membros no grupo para formar pares!*');
        return;
      }

      const numeroPares = (args && args.length > 0) ? parseInt(args[0]) || 3 : 3;
      const maxPares = Math.floor(participants.length / 2);
      const paresAFormar = Math.min(numeroPares, maxPares);

      // Embaralhar participantes
      const shuffled = participants.sort(() => 0.5 - Math.random());
      const pares = [];

      for (let i = 0; i < paresAFormar; i++) {
        const pessoa1 = shuffled[i * 2];
        const pessoa2 = shuffled[i * 2 + 1];
        
        if (pessoa1 && pessoa2) {
          const nome1 = pessoa1.name || pessoa1.id.split('@')[0];
          const nome2 = pessoa2.name || pessoa2.id.split('@')[0];
          const compatibilidade = Math.floor(Math.random() * 50) + 50; // 50-99%
          
          pares.push({
            nome1,
            nome2,
            compatibilidade
          });
        }
      }

      // ✅ IMPLEMENTAÇÃO BASEADA NO SISTEMA DE BOAS-VINDAS
      // Usar a mesma lógica de marcação do WelcomeServiceV2
      
      let resultado = "💕 *PARES FORMADOS!*\n\n";
      const mentions: string[] = [];
      
      pares.forEach((par: { nome1: string; nome2: string; compatibilidade: number }, index: number) => {
        const pessoa1 = shuffled[index * 2];
        const pessoa2 = shuffled[index * 2 + 1];
        
        if (pessoa1 && pessoa2) {
          // Normalizar JIDs (priorizar @s.whatsapp.net, fallback para @lid)
          const normalizedJid1 = pessoa1.id.includes('@s.whatsapp.net') ? pessoa1.id : pessoa1.id;
          const normalizedJid2 = pessoa2.id.includes('@s.whatsapp.net') ? pessoa2.id : pessoa2.id;
          
          // Extrair números para menção (igual ao sistema de boas-vindas)
          const numero1 = normalizedJid1.split('@')[0];
          const numero2 = normalizedJid2.split('@')[0];
          
          resultado += `👫 @${numero1} + @${numero2} (${par.compatibilidade}%)\n`;
          mentions.push(normalizedJid1, normalizedJid2);
        }
      });

      if (pares.length === 0) {
        resultado += "❌ *Não foi possível formar pares com os membros disponíveis!*";
      }

      // Enviar mensagem com menções usando a mesma lógica do sistema de boas-vindas
      await sock.sendMessage(groupJid, {
        text: resultado,
        mentions: mentions
      });

      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao formar pares');
    }
  }
}
