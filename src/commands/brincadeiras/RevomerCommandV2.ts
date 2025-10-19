import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { normalizeJid } from '@/utils/jidUtils';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';

/**
 * 🔄 COMANDO REVOMER - VERSÃO REFATORADA
 * 
 * Comando de brincadeira que "remove" e "adiciona" usuários.
 * Simula remoção e readição instantânea para efeito cômico.
 */
@injectable()
export class RevomerCommandV2 extends BaseCommandV2 {
  // Propriedades obrigatórias da BaseCommandV2
  protected readonly name = 'revomer';
  protected readonly description = 'Comando de brincadeira que "remove" e "adiciona" usuários';
  protected readonly usage = '!revomer @usuario';
  protected readonly category = 'brincadeiras';
  protected readonly permissions = { 
    level: 'admin' as const, 
    requiresGroup: true, 
    requiresUserAdmin: true, 
    requiresBotAdmin: true, 
    cooldown: 0 
  };
  protected readonly aliases = ['revomer', 'revom'];

  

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
        command: 'revomer'
      });

      if (!validation.ok) {
        console.log(`❌ [RevomerCommand] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [RevomerCommand] Validação centralizada aprovada');

      const { message, sock, groupJid } = context;

      // Verificar se há menções
      const mentionedJids = message.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
      
      if (mentionedJids.length === 0) {
        await this.sendMessage(context, 
          "🔄 *COMANDO REVOMER*\n\n" +
          "❌ Você precisa marcar alguém!\n\n" +
          "*Como usar:*\n" +
          "• !revomer @usuario\n" +
          "• !revomer @amigo\n\n" +
          "*O que faz:*\n" +
          "• Remove e adiciona o usuário instantaneamente\n" +
          "• É apenas uma brincadeira!\n" +
          "• Não causa danos reais"
        );
        return;
      }

      // Pegar a primeira menção
      const targetJid = mentionedJids[0];
      const targetNumber = targetJid.split('@')[0];

      // ✅ IMPLEMENTAÇÃO BASEADA NO SISTEMA DE BOAS-VINDAS
      // Usar a mesma lógica de marcação do WelcomeServiceV2
      
      // Normalizar JID (priorizar @s.whatsapp.net, fallback para @lid)
      const normalizedJid = targetJid.includes('@s.whatsapp.net') ? targetJid : targetJid;
      
      // Extrair número para menção (igual ao sistema de boas-vindas)
      const numero = normalizedJid.split('@')[0];
      
      // Obter nome do participante
      let nome = numero;
      try {
        const groupMeta = await sock.groupMetadata(groupJid);
        const participant = groupMeta.participants.find((p: any) => p.id === targetJid);
        if (participant?.name) {
          nome = participant.name;
        }
      } catch (error) {
        console.log('⚠️ [RevomerCommandV2] Não foi possível obter nome do usuário, usando número');
      }

      // Enviar reação de processamento
      await this.reactMessage(context, '🔄');

      // Primeira mensagem - remoção
      await sock.sendMessage(groupJid, {
        text: `🚫 *@${numero} foi removido do grupo!*`,
        mentions: [normalizedJid]
      });

      // Simular delay
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Segunda mensagem - readição
      await sock.sendMessage(groupJid, {
        text: `✅ *@${numero} foi adicionado de volta ao grupo!*`,
        mentions: [normalizedJid]
      });

      // Delay final
      await new Promise(resolve => setTimeout(resolve, 500));

      // Mensagem final
      await sock.sendMessage(groupJid, {
        text: `🔄 *REVOMER CONCLUÍDO!*\n\n✅ Operação de remoção realizada com sucesso.`,
        mentions: [normalizedJid]
      });

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao executar comando revomer');
    }
  }
}
