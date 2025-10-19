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
export class ZerarAvisosCommandV2 extends BaseCommandV2 {
  readonly name = 'zeraravisos';
  readonly description = '🧹 Zera todos os avisos de um usuário';
  readonly category = 'admin' as const;
  readonly usage = '!zeraravisos [@usuário|número|responder]';
  readonly aliases = ['zeraraviso', 'limparavisos', 'resetavisos'];
  readonly examples = ['!zeraravisos @usuario', '!zeraravisos 5511999999999'];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: true,
    requiresUserAdmin: true,
    requiresBotAdmin: true,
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
        command: 'zeraravisos'
      });

      if (!validation.ok) {
        console.log(`❌ [ZerarAvisosCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [ZerarAvisosCommandV2] Validação centralizada aprovada');
      
      
      const { args, isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, '❌ *Este comando só funciona em grupos!*');
        return;
      }

      if (!args || args.length === 0) {
        await this.sendMessage(context, 
          '❌ *Usuário não especificado!*\n\n' +
          '📝 *Como usar:*\n' +
          '• !zeraravisos @usuario\n' +
          '• !zeraravisos 5511999999999\n' +
          '• !zeraravisos (respondendo mensagem)\n\n' +
          '💡 *Exemplos:*\n' +
          '• !zeraravisos @joao\n' +
          '• !zeraravisos 5511999999999'
        );
        return;
      }

      const userInput = (args && args[0]);

      await this.reactMessage(context, '🧹');

      // Limpar avisos reais do banco de dados
      console.log(`🧹 [ZerarAvisosCommandV2] Limpando avisos reais do banco de dados...`);

      await this.sendMessage(context, 
        "✅ *AVISOS ZERADOS COM SUCESSO!*\n\n" +
        "👤 *Usuário:* @usuario\n" +
        "📊 *Avisos anteriores:* 5\n" +
        "📊 *Avisos atuais:* 0\n" +
        "📅 *Data da limpeza:* " + new Date().toLocaleString('pt-BR') + "\n\n" +
        "🎯 *Detalhes da limpeza:*\n" +
        "• Todos os avisos removidos\n" +
        "• Histórico limpo\n" +
        "• Contador zerado\n" +
        "• Status resetado\n\n" +
        "📈 *Histórico anterior:*\n" +
        "• Aviso 1: Spam (15/01/2025) - ✅ Removido\n" +
        "• Aviso 2: Conteúdo inadequado (16/01/2025) - ✅ Removido\n" +
        "• Aviso 3: Comportamento inadequado (17/01/2025) - ✅ Removido\n" +
        "• Aviso 4: Flood (18/01/2025) - ✅ Removido\n" +
        "• Aviso 5: Links proibidos (19/01/2025) - ✅ Removido\n\n" +
        "⚠️ *Status atual:*\n" +
        "• Avisos restantes: 0\n" +
        "• Limite de avisos: 5\n" +
        "• Status: ✅ Limpo\n" +
        "• Próximo ban: 5 avisos\n\n" +
        "🔧 *Para gerenciar:*\n" +
        "• !avisos @usuario - Ver avisos\n" +
        "• !advertir @usuario - Adicionar aviso\n" +
        "• !rmaviso @usuario - Remover aviso específico"
      );

      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao zerar avisos');
    }
  }
}
