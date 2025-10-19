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
 * 📄 COMANDO MUDAR DESCRIÇÃO - VERSÃO REFATORADA
 * 
 * Muda a descrição do grupo.
 * Sistema de alteração de descrição com validações.
 */
@injectable()
export class MudarDescCommandV2 extends BaseCommandV2 {
  readonly name = 'mudardesc';
  readonly description = '📄 Muda a descrição do grupo';
  readonly category = 'admin' as const;
  readonly usage = '!mudardesc [nova descrição]';
  readonly aliases = ['mudardesc', 'setdesc', 'changedesc', 'descricao'];
  readonly examples = [
    '!mudardesc Nova descrição do grupo',
    '!setdesc Descrição atualizada',
    '!descricao Informações do grupo'
  ];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: true,
    requiresUserAdmin: true,
    requiresBotAdmin: false,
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
        command: 'mudardesc'
      });

      if (!validation.ok) {
        console.log(`❌ [MudarDescCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [MudarDescCommandV2] Validação centralizada aprovada');
      
      
      const { args, isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, 
          '❌ *Este comando só funciona em grupos!*'
        );
        return;
      }

      // Verificar se forneceu nova descrição
      if (!args || args.length === 0) {
        await this.sendMessage(context, 
          '❌ *Descrição não fornecida!*\n\n' +
          '📝 *Como usar:*\n' +
          '• !mudardesc [nova descrição]\n' +
          '• !setdesc [nova descrição]\n\n' +
          '💡 *Exemplos:*\n' +
          '• !mudardesc Grupo para discussões\n' +
          '• !setdesc Comunidade ativa'
        );
        return;
      }

      const novaDescricao = (args || []).join(' ').trim();

      // Validar descrição
      if (novaDescricao.length < 5 || novaDescricao.length > 512) {
        await this.sendMessage(context, 
          '❌ *Descrição inválida!*\n\n' +
          '📝 *Requisitos:*\n' +
          '• Mínimo: 5 caracteres\n' +
          '• Máximo: 512 caracteres\n\n' +
          '💡 *Exemplo:*\n' +
          '• !mudardesc Grupo para discussões e interação'
        );
        return;
      }

      // Enviar reação de processamento
      await this.reactMessage(context, '📄');

      await this.sendMessage(context, 
        "📄 *ALTERANDO DESCRIÇÃO DO GRUPO...*\n\n" +
        "⏳ Aplicando nova descrição..."
      );

      // Obter descrição atual
      const groupMeta = await context.sock.groupMetadata(context.groupJid || context.chatId || '' || '');
      const descricaoAnterior = groupMeta.desc || "Sem descrição";

      // Alterar descrição real do grupo
      await context.sock.groupUpdateDescription(context.groupJid || context.chatId || '' || '', novaDescricao);

      await this.sendMessage(context, 
        "✅ *DESCRIÇÃO ALTERADA COM SUCESSO!*\n\n" +
        `📄 *Descrição anterior:* ${descricaoAnterior}\n` +
        `📄 *Descrição atual:* ${novaDescricao}\n\n` +
        "🎉 *Alteração concluída:*\n" +
        "• Descrição do grupo atualizada\n" +
        "• Alteração aplicada imediatamente\n" +
        "• Todos os membros verão a nova descrição\n\n" +
        "💡 *Dica:* Use descrições claras e informativas!"
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao alterar descrição do grupo');
    }
  }
}
