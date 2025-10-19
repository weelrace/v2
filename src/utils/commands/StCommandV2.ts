import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { createTextToImage } from '@/utils/text-sticker.util';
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
export class StCommandV2 extends BaseCommandV2 {
  readonly name = 'st';
  readonly description = '📝 Cria sticker de texto';
  readonly category = 'utils' as const;
  readonly usage = '!st [texto]';
  readonly aliases = ['texto', 'tsticker', 'textsticker'];
  readonly examples = ['!st Olá mundo!', '!texto Amanda Bot', '!tsticker V4.0'];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: false,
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
        command: 'stcommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [StCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [StCommandV2] Validação centralizada aprovada');
      const { args } = context;

      if (!args || args.length === 0) {
        await this.sendMessage(context, 
          '❌ *Texto não especificado!*\n\n' +
          '📝 *Como usar:*\n' +
          '• !st [texto]\n' +
          '• !texto [texto]\n' +
          '• !tsticker [texto]\n\n' +
          '💡 *Exemplos:*\n' +
          '• !st Olá mundo!\n' +
          '• !texto Amanda Bot\n' +
          '• !tsticker V4.0\n' +
          '• !textsticker Sistema V2\n\n' +
          '📝 *FUNCIONALIDADES:*\n' +
          '• Cria sticker de texto\n' +
          '• Fonte personalizada\n' +
          '• Cores personalizáveis\n' +
          '• Qualidade otimizada\n\n' +
          '🎨 *OPÇÕES DE PERSONALIZAÇÃO:*\n' +
          '• Fonte: Arial, Times, Comic Sans\n' +
          '• Cores: RGB, HEX, Nomes\n' +
          '• Tamanho: Pequeno, Médio, Grande\n' +
          '• Estilo: Normal, Negrito, Itálico'
        );
        return;
      }

      const texto = (args || []).join(' ');

      await this.reactMessage(context, '📝');

      try {
        // Criar sticker de texto real
        const stickerBuffer = await createTextToImage(texto, 1);
        
        // Enviar o sticker
        const { safeMessageSender } = await import('@/utils/SafeMessageSender');
        const success = await safeMessageSender.sendSticker(context.sock as any, context.groupJid || context.chatId || '' || '' || context.chatId || '', stickerBuffer);
        
        if (success) {
          await this.reactMessage(context, '✅');
        } else {
          await this.reactMessage(context, '❌');
          await this.sendMessage(context, '❌ *Erro ao enviar sticker de texto!*');
        }
      } catch (error) {
        console.error('[StCommandV2] Erro ao criar sticker:', error);
        await this.reactMessage(context, '❌');
        await this.sendMessage(context, '❌ *Erro ao criar sticker de texto!*');
      }

    } catch (error) {
      await this.handleError(context, error, 'Erro ao criar sticker de texto');
    }
  }
}
