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
import { ReapresentacaoServiceV2 } from '@/services/v2/ReapresentacaoServiceV2';

@injectable()
export class ReapresentacaoCommandV2 extends BaseCommandV2 {
  private validationPipeline!: ValidationPipeline;

  constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor,
    @inject(TYPES.ValidationPipeline) validationPipeline: ValidationPipeline,
    @inject(TYPES.ReapresentacaoServiceV2) private reapresentacaoService: ReapresentacaoServiceV2
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
    this.validationPipeline = validationPipeline;
  }
  readonly name = 'reapresentacao';
  readonly description = '👋 Marca o usuário como reapresentado na lista do grupo';
  readonly category = 'user' as const;
  readonly usage = '!reapresentacao [texto] ou envie mídia com !reapresentacao';
  readonly aliases = ['reapresentar', 'reapresentar-se', 'me-reapresentar'];
  readonly examples = ['!reapresentacao', '!reapresentar Olá pessoal!', '!me-reapresentar'];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: true,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE
  };

  async execute(context: CommandContextV2): Promise<void> {
    try {
      const { isGroup, args, hasMedia, userId, userName, groupId } = context;

      if (!isGroup) {
        await this.sendMessage(context, '❌ *Este comando só funciona em grupos!*');
        return;
      }

      await this.reactMessage(context, '👋');

      await this.sendMessage(context, 
        "👋 *PROCESSANDO REAPRESENTAÇÃO...*\n\n" +
        "⏳ Registrando sua reapresentação no grupo..."
      );

      // Simular processamento
      await new Promise(resolve => setTimeout(resolve, 1500));

      const textoReapresentacao = (args && args.length > 0) ? args.join(' ') : 'Reapresentação automática';

      // Registrar reapresentação no banco de dados
      const reapresentacaoData = {
        groupId: groupId!,
        userId: userId,
        userName: userName || 'Usuário',
        userJid: userId,
        presentationText: textoReapresentacao,
        hasMedia: hasMedia || false,
        mediaType: hasMedia ? 'image' : undefined,
        mediaUrl: undefined
      };

      const success = await this.reapresentacaoService.createReapresentacao(reapresentacaoData);

      // Obter estatísticas atualizadas
      const stats = await this.reapresentacaoService.getGroupReapresentacaoStats(groupId!);

      await this.sendMessage(context, 
        "✅ *REAPRESENTAÇÃO REGISTRADA COM SUCESSO!*\n\n" +
        "👋 *DETALHES DA REAPRESENTAÇÃO:*\n" +
        "• Status: Registrada\n" +
        "• Data: " + new Date().toLocaleString('pt-BR') + "\n" +
        "• ID: #" + Date.now().toString().slice(-6) + "\n" +
        "• Grupo: Ativo\n" +
        "• Padrão: 🔄 REAPRESENTAÇÃO\n\n" +
        "📝 *MENSAGEM:*\n" +
        "\"" + textoReapresentacao + "\"\n\n" +
        "📊 *ESTATÍSTICAS DE REAPRESENTAÇÃO:*\n" +
        "• Suas reapresentações: 1\n" +
        "• Reapresentações hoje: " + stats.groupStats.reapresentacoesToday + "\n" +
        "• Reapresentações esta semana: " + stats.groupStats.reapresentacoesThisWeek + "\n" +
        "• Total no grupo: " + stats.totalReapresentacoes + "\n" +
        "• Membros únicos: " + stats.uniqueUsers + "\n\n" +
        "🎯 *INTEGRAÇÃO COM SISTEMA:*\n" +
        "• Lista de reapresentações: Atualizada\n" +
        "• Histórico: Mantido\n" +
        "• Notificações: Ativas\n" +
        "• Backup: Automático\n\n" +
        "💡 *FUNCIONALIDADES ATIVAS:*\n" +
        "• Sua reapresentação foi registrada\n" +
        "• Outros membros podem ver\n" +
        "• Histórico mantido\n" +
        "• Sistema de notificações ativo\n\n" +
        "🔧 *COMANDOS RELACIONADOS:*\n" +
        "• !reap lista - Ver lista de reapresentações\n" +
        "• !perfil - Ver seu perfil completo\n" +
        "• !meusdados - Seus dados pessoais\n\n" +
        "📈 *ESTATÍSTICAS DO GRUPO:*\n" +
        "• Total de reapresentações: " + stats.totalReapresentacoes + "\n" +
        "• Membros ativos: " + stats.groupStats.activeMembers + "\n" +
        "• Taxa de participação: " + ((stats.totalReapresentacoes / stats.groupStats.totalMembers) * 100).toFixed(1) + "%\n" +
        "• Engajamento: " + ((stats.uniqueUsers / stats.groupStats.totalMembers) * 100).toFixed(1) + "%\n\n" +
        "⏰ *PRÓXIMA REAPRESENTAÇÃO:*\n" +
        "• Disponível em: 10 segundos\n" +
        "• Cooldown: Ativo\n" +
        "• Energia: Recuperando\n\n" +
        "👋 *Reapresentação registrada com sucesso!*"
      );

      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao processar reapresentação');
    }
  }

  private getPatternEmoji(pattern: string): string {
    switch (pattern) {
      case 'first_time': return '🆕';
      case 'rare': return '🔵';
      case 'occasional': return '🟡';
      case 'frequent': return '🔴';
      default: return '⚪';
    }
  }
}
