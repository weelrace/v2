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

/**
 * 💭 COMANDO CONFISSÃO - VERSÃO REFATORADA
 * 
 * Sistema de confissões anônimas para grupos.
 * Permite que usuários enviem confissões sem revelar identidade.
 */
@injectable()
export class ConfissaoCommandV2 extends BaseCommandV2 {
  readonly name = 'confissao';
  readonly description = 'Envia uma confissão anônima para o grupo';
  readonly category = 'brincadeiras' as const;
  readonly usage = '!confissao <texto_da_confissão>';
  readonly aliases = ['confess', 'anonimo'];
  readonly examples = [
    '!confissao Tenho uma paixão secreta por alguém do grupo',
    '!confissao Sempre quis dizer que...',
    '!confissao Confesso que...'
  ];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: true,
    requiresUserAdmin: false,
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
        command: 'confissaocommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [ConfissaoCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [ConfissaoCommandV2] Validação centralizada aprovada');
      const { args, sock, groupJid } = context;

      // Verificar se há texto da confissão
      if (!args || args.length === 0) {
        await this.sendMessage(context, 
          "💭 *COMANDO CONFISSÃO*\n\n" +
          "❌ Você precisa escrever sua confissão!\n\n" +
          "*Como usar:*\n" +
          "• !confissao Tenho uma paixão secreta...\n" +
          "• !confissao Sempre quis dizer que...\n" +
          "• !confissao Confesso que...\n\n" +
          "*Regras:*\n" +
          "• Sua identidade será mantida anônima\n" +
          "• Seja respeitoso e educado\n" +
          "• Máximo 500 caracteres\n" +
          "• Cooldown de 30 segundos"
        );
        return;
      }

      const confessionText = (args || []).join(' ').trim();

      // Validar tamanho da confissão
      if (confessionText.length > 500) {
        await this.sendMessage(context, 
          "❌ *Confissão muito longa!*\n\n" +
          "Por favor, mantenha sua confissão em até 500 caracteres.\n" +
          `*Atual:* ${confessionText.length} caracteres`
        );
        return;
      }

      // Enviar reação de processamento
      await this.reactMessage(context, '💭');

      // Simular processamento
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Enviar confissão anônima
      await this.sendMessage(context, 
        "💭 *CONFISSÃO ANÔNIMA*\n\n" +
        `"${confessionText}"\n\n` +
        "🔒 *Enviado anonimamente*\n" +
        "💝 Obrigado por compartilhar!"
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao processar confissão');
    }
  }
}
