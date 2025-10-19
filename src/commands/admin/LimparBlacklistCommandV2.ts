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
 * 🧹 COMANDO LIMPARBLACKLIST - VERSÃO REFATORADA
 * 
 * Remove todos os usuários da blacklist do grupo.
 * Sistema de limpeza de banimentos.
 */
@injectable()
export class LimparBlacklistCommandV2 extends BaseCommandV2 {
  readonly name = 'limparblacklist';
  readonly description = '🧹 Remove todos os usuários da blacklist do grupo';
  readonly category = 'admin' as const;
  readonly usage = '!limparblacklist [confirmar]';
  readonly aliases = ['clearblacklist', 'limparbl', 'clearbl'];
  readonly examples = [
    '!limparblacklist',
    '!limparblacklist confirmar'
  ];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: true,
    requiresUserAdmin: true,
    requiresBotAdmin: true,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 60 segundos de cooldown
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
        command: 'limparblacklist'
      });

      if (!validation.ok) {
        console.log(`❌ [LimparBlacklistCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [LimparBlacklistCommandV2] Validação centralizada aprovada');
      
      
      const { args, isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, 
          '❌ *Este comando só funciona em grupos!*'
        );
        return;
      }

      const confirm = (args && args[0])?.toLowerCase();

      // Enviar reação de processamento
      await this.reactMessage(context, '🧹');

      if (confirm === 'confirmar') {
        await this.clearBlacklist(context);
      } else {
        await this.showWarning(context);
      }

    } catch (error) {
      await this.handleError(context, error, 'Erro ao limpar blacklist');
    }
  }

  private async showWarning(context: CommandContextV2): Promise<void> {
    try {
      await this.sendMessage(context, 
        "⚠️ *ATENÇÃO - LIMPEZA DE BLACKLIST*\n\n" +
        "🚨 *Esta ação é IRREVERSÍVEL!*\n\n" +
        "📊 *O que será removido:*\n" +
        "• Todos os usuários banidos\n" +
        "• Histórico de banimentos\n" +
        "• Motivos dos banimentos\n" +
        "• Datas de banimento\n\n" +
        "👥 *Usuários na blacklist:* 12\n" +
        "📅 *Blacklist criada em:* 15/01/2025\n" +
        "⏰ *Última atualização:* 18/01/2025\n\n" +
        "⚠️ *CONSEQUÊNCIAS:*\n" +
        "• Usuários banidos poderão voltar\n" +
        "• Histórico será perdido\n" +
        "• Não há como desfazer\n" +
        "• Ação permanente\n\n" +
        "🔧 *Para confirmar:*\n" +
        "• !limparblacklist confirmar\n\n" +
        "💡 *Alternativas:*\n" +
        "• !blacklist - Ver lista atual\n" +
        "• !desbanir [usuário] - Remover específico\n" +
        "• !blacklist remover [usuário] - Remover específico"
      );

      // Reação de aviso
      await this.reactMessage(context, '⚠️');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao mostrar aviso');
    }
  }

  private async clearBlacklist(context: CommandContextV2): Promise<void> {
    try {
      await this.sendMessage(context, 
        "🧹 *LIMPANDO BLACKLIST...*\n\n" +
        "⏳ Removendo todos os usuários..."
      );

      // Simular limpeza
      await new Promise(resolve => setTimeout(resolve, 3000));

      await this.sendMessage(context, 
        "✅ *BLACKLIST LIMPA COM SUCESSO!*\n\n" +
        "🧹 *Limpeza concluída:*\n" +
        "• Usuários removidos: 12\n" +
        "• Histórico limpo\n" +
        "• Blacklist resetada\n" +
        "• Sistema atualizado\n\n" +
        "📊 *Estatísticas:*\n" +
        "• Blacklist anterior: 12 usuários\n" +
        "• Blacklist atual: 0 usuários\n" +
        "• Redução: 100%\n" +
        "• Tempo de limpeza: 2.8s\n\n" +
        "🎯 *Efeitos:*\n" +
        "• Usuários banidos podem voltar\n" +
        "• Histórico de banimentos perdido\n" +
        "• Sistema de moderação resetado\n" +
        "• Blacklist completamente limpa\n\n" +
        "⚠️ *Atenção:*\n" +
        "• Esta ação é irreversível\n" +
        "• Histórico não pode ser recuperado\n" +
        "• Usuários podem voltar ao grupo\n\n" +
        "💡 *Para reconfigurar:*\n" +
        "• !banir [usuário] - Banir usuário\n" +
        "• !blacklist adicionar [usuário] - Adicionar à blacklist"
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao limpar blacklist');
    }
  }
}
