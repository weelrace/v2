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
 * 📝 COMANDO MUDAR NOME - VERSÃO REFATORADA
 * 
 * Muda o nome do grupo.
 * Sistema de alteração de nome com validações.
 */
@injectable()
export class MudarNomeCommandV2 extends BaseCommandV2 {
  readonly name = 'mudarnome';
  readonly description = '📝 Muda o nome do grupo';
  readonly category = 'admin' as const;
  readonly usage = '!mudarnome [novo nome]';
  readonly aliases = ['mudarnome', 'setname', 'changename', 'renomear'];
  readonly examples = [
    '!mudarnome Novo Nome do Grupo',
    '!setname Meu Grupo',
    '!renomear Grupo Atualizado'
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
        command: 'mudarnome'
      });

      if (!validation.ok) {
        console.log(`❌ [MudarNomeCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [MudarNomeCommandV2] Validação centralizada aprovada');
      
      
      const { args, isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, 
          '❌ *Este comando só funciona em grupos!*'
        );
        return;
      }

      // Verificar se forneceu novo nome
      if (!args || args.length === 0) {
        await this.sendMessage(context, 
          '❌ *Nome não fornecido!*\n\n' +
          '📝 *Como usar:*\n' +
          '• !mudarnome [novo nome]\n' +
          '• !setname [novo nome]\n\n' +
          '💡 *Exemplos:*\n' +
          '• !mudarnome Meu Grupo Novo\n' +
          '• !setname Grupo Atualizado'
        );
        return;
      }

      const novoNome = (args || []).join(' ').trim();

      // Validar nome
      if (novoNome.length < 3 || novoNome.length > 30) {
        await this.sendMessage(context, 
          '❌ *Nome inválido!*\n\n' +
          '📝 *Requisitos:*\n' +
          '• Mínimo: 3 caracteres\n' +
          '• Máximo: 30 caracteres\n\n' +
          '💡 *Exemplo:*\n' +
          '• !mudarnome Meu Grupo Super Legal'
        );
        return;
      }

      // Enviar reação de processamento
      await this.reactMessage(context, '📝');

      // Alterar nome do grupo via API do WhatsApp
      const { sock, groupJid } = context;
      try {
        await sock.groupUpdateSubject(groupJid || '', novoNome);
        
        // Reação de sucesso
        await this.reactMessage(context, '✅');
        console.log(`📝 [MudarNomeCommand] Nome do grupo ${groupJid} alterado para: ${novoNome}`);
      } catch (error) {
        await this.reactMessage(context, '❌');
        console.error('[MudarNomeCommandV2] Erro ao alterar nome do grupo:', error);
      }

    } catch (error) {
      await this.handleError(context, error, 'Erro ao alterar nome do grupo');
    }
  }
}
