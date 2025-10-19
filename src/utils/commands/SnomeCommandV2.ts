import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { downloadMediaMessage } from '@whiskeysockets/baileys';
import { SimpleStickerUtil } from '@/utils/SimpleStickerUtil';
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
 * 🏷️ COMANDO SNOME - RENOMEAR STICKER
 * 
 * Renomeia o pack e autor de um sticker
 * Personaliza metadados do sticker
 * 
 * Uso: !snome Nome do Pack, Nome do Autor (respondendo a sticker)
 */
@injectable()
export class SnomeCommandV2 extends BaseCommandV2 {
  readonly name = 'snome';
  readonly description = '🏷️ Renomeia pack e autor de sticker';
  readonly category = 'utils' as const;
  readonly usage = '!snome Nome do Pack, Nome do Autor (respondendo a sticker)';
  readonly aliases = ['stickerrename', 'renamesticker', 'stickername'];
  readonly examples = [
    '!snome Meus Stickers, João (respondendo a sticker)',
    '!snome Pack do Bot, Amanda (respondendo a sticker)'
  ];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: false,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 0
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
        command: 'snomecommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [SnomeCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [SnomeCommandV2] Validação centralizada aprovada');
      const { args } = context;

      // Verificar se está respondendo a uma mensagem
      if (!context.quotedMessage) {
        await this.sendMessage(context, 
          '❌ *Sticker não encontrado!*\n\n' +
          '📝 *Como usar:*\n' +
          '• Responda a um sticker\n' +
          '• Use !snome Nome do Pack, Nome do Autor\n\n' +
          '💡 *Exemplos:*\n' +
          '• !snome Meus Stickers, João\n' +
          '• !snome Pack do Bot, Amanda\n' +
          '• !snome Stickers Legais, Maria\n\n' +
          '🏷️ *FUNCIONALIDADES:*\n' +
          '• Renomeia pack do sticker\n' +
          '• Renomeia autor do sticker\n' +
          '• Personaliza metadados\n' +
          '• Mantém qualidade original\n\n' +
          '📝 *FORMATO:*\n' +
          '• Nome do Pack, Nome do Autor\n' +
          '• Use vírgula para separar\n' +
          '• Máximo 30 caracteres cada\n' +
          '• Sem caracteres especiais'
        );
        return;
      }

      // Verificar se é um sticker
      if (!context.quotedMessage.message?.stickerMessage) {
        await this.sendMessage(context, 
          '❌ *Não é um sticker!*\n\n' +
          '📝 *Como usar:*\n' +
          '• Este comando funciona apenas com stickers\n' +
          '• Responda a um sticker primeiro\n' +
          '• Depois use !snome\n\n' +
          '💡 *O que são stickers:*\n' +
          '• Arquivos WebP especiais\n' +
          '• Enviados como sticker no WhatsApp\n' +
          '• Podem ser estáticos ou animados\n\n' +
          '🎯 *Como identificar:*\n' +
          '• Stickers aparecem com ícone especial\n' +
          '• Não são fotos normais\n' +
          '• Têm fundo transparente'
        );
        return;
      }

      if (!args || args.length === 0) {
        await this.sendMessage(context, 
          '❌ *Nome não especificado!*\n\n' +
          '📝 *Como usar:*\n' +
          '• !snome Nome do Pack, Nome do Autor\n\n' +
          '💡 *Exemplos:*\n' +
          '• !snome Meus Stickers, João\n' +
          '• !snome Pack do Bot, Amanda\n' +
          '• !snome Stickers Legais, Maria\n\n' +
          '📝 *FORMATO:*\n' +
          '• Nome do Pack, Nome do Autor\n' +
          '• Use vírgula para separar\n' +
          '• Máximo 30 caracteres cada\n' +
          '• Sem caracteres especiais'
        );
        return;
      }

      const inputText = args.join(' ');
      
      // Verificar se contém vírgula
      if (!inputText.includes(',')) {
        await this.sendMessage(context, 
          '❌ *Formato inválido!*\n\n' +
          '📝 *Como usar:*\n' +
          '• !snome Nome do Pack, Nome do Autor\n' +
          '• Use vírgula para separar\n\n' +
          '💡 *Exemplos:*\n' +
          '• !snome Meus Stickers, João\n' +
          '• !snome Pack do Bot, Amanda\n' +
          '• !snome Stickers Legais, Maria'
        );
        return;
      }

      // Separar pack e autor
      const [pack, author] = inputText.split(',').map(s => s.trim());

      if (!pack || !author) {
        await this.sendMessage(context, 
          '❌ *Nome inválido!*\n\n' +
          '📝 *Como usar:*\n' +
          '• !snome Nome do Pack, Nome do Autor\n' +
          '• Certifique-se de ter ambos os nomes\n\n' +
          '💡 *Exemplo correto:*\n' +
          '• !snome Meus Stickers, João\n' +
          '• !snome Pack do Bot, Amanda'
        );
        return;
      }

      // Validar tamanho dos nomes
      if (pack.length > 30 || author.length > 30) {
        await this.sendMessage(context, 
          '❌ *Nome muito longo!*\n\n' +
          '📝 *Limites:*\n' +
          '• Pack: máximo 30 caracteres\n' +
          '• Autor: máximo 30 caracteres\n\n' +
          '💡 *Seus nomes:*\n' +
          `• Pack: ${pack.length} caracteres\n` +
          `• Autor: ${author.length} caracteres\n\n` +
          '🔧 *Soluções:*\n' +
          '• Use nomes mais curtos\n' +
          '• Abrevie se necessário'
        );
        return;
      }

      // Reação de processamento
      await this.sendReaction(context, '🏷️');

      await this.sendMessage(context, 
        "🏷️ *RENOMEANDO STICKER...*\n\n" +
        "⏳ Alterando metadados do sticker..."
      );

      try {
        // Baixar sticker
        const stickerBuffer = await downloadMediaMessage(
          context.quotedMessage.wa_message, 
          "buffer", 
          {}
        );

        if (!stickerBuffer) {
          throw new Error('Erro ao baixar sticker');
        }

        // Renomear sticker
        const renamedStickerBuffer = await SimpleStickerUtil.renameSticker(
          stickerBuffer, 
          pack, 
          author
        );

        // Enviar sticker renomeado
        await context.sock.sendMessage(context.chatId || '', {
          sticker: renamedStickerBuffer
        });

        // Reação de sucesso
        await this.sendReaction(context, '✅');

        await this.sendMessage(context, 
          "✅ *STICKER RENOMEADO COM SUCESSO!*\n\n" +
          "🏷️ *Novos metadados:*\n" +
          `• Pack: ${pack}\n` +
          `• Autor: ${author}\n\n` +
          "💡 *Informações:*\n" +
          "• Qualidade mantida\n" +
          "• Formato preservado\n" +
          "• Metadados atualizados"
        );

        console.log(`🏷️ [SnomeCommandV2] Sticker renomeado: "${pack}" por "${author}" - ${context.senderJid}`);

      } catch (processingError) {
        console.error('[SnomeCommandV2] Erro no processamento:', processingError);
        await this.sendReaction(context, '❌');
        await this.sendMessage(context, 
          '❌ *Erro ao renomear sticker!*\n\n' +
          '🔧 *Possíveis causas:*\n' +
          '• Sticker corrompido\n' +
          '• Formato não suportado\n' +
          '• Erro de processamento\n\n' +
          '💡 *Soluções:*\n' +
          '• Tente com outro sticker\n' +
          '• Verifique se é um sticker válido\n' +
          '• Aguarde e tente novamente'
        );
      }

    } catch (error) {
      console.error('❌ [SnomeCommandV2] Erro geral:', error);
      await this.sendReaction(context, '❌');
      
      let errorMessage = '❌ *Erro ao processar comando!*';
      
      if (error instanceof Error) {
        if (error.message.includes('sticker')) {
          errorMessage += '\n\n⚠️ *Problema com o sticker:*\n' + error.message;
        } else if (error.message.includes('nome')) {
          errorMessage += '\n\n⚠️ *Problema com o nome:*\n' + error.message;
        } else {
          errorMessage += '\n\n🔧 *Erro técnico:* ' + error.message;
        }
      }
      
      await this.sendMessage(context, errorMessage);
    }
  }
}
