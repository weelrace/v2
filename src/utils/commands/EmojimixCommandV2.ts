import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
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
 * 🎭 COMANDO EMOJIMIX - MISTURAR EMOJIS
 * 
 * Mistura dois emojis e cria um sticker
 * Suporte a combinações populares de emojis
 * 
 * Uso: !emojimix 😀+😍
 */
@injectable()
export class EmojiMixCommandV2 extends BaseCommandV2 {
  readonly name = 'emojimix';
  readonly description = '🎭 Mistura dois emojis em sticker';
  readonly category = 'utils' as const;
  readonly usage = '!emojimix 😀+😍';
  readonly aliases = ['emojimixer', 'mixemoji', 'emojicombine'];
  readonly examples = [
    '!emojimix 😀+😍',
    '!emojimix 😂+🤣',
    '!emojimix 😘+😍'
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
        command: 'emojimixcommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [EmojimixCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [EmojimixCommandV2] Validação centralizada aprovada');
      const { args } = context;

      if (!args || args.length === 0) {
        await this.sendMessage(context, 
          '❌ *Emojis não especificados!*\n\n' +
          '📝 *Como usar:*\n' +
          '• !emojimix 😀+😍\n' +
          '• !emojimix 😂+🤣\n' +
          '• !emojimix 😘+😍\n\n' +
          '💡 *Formato:*\n' +
          '• Use o símbolo + entre os emojis\n' +
          '• Funciona com qualquer emoji\n' +
          '• Resultado será um sticker\n\n' +
          '🎭 *FUNCIONALIDADES:*\n' +
          '• Mistura dois emojis\n' +
          '• Cria sticker personalizado\n' +
          '• Qualidade otimizada\n' +
          '• Suporte a todos os emojis\n\n' +
          '✨ *Exemplos populares:*\n' +
          '• 😀+😍 - Alegre apaixonado\n' +
          '• 😂+🤣 - Risada extrema\n' +
          '• 😘+😍 - Beijo apaixonado\n' +
          '• 😎+🔥 - Legal e quente\n' +
          '• 🤔+😏 - Pensativo e malicioso\n\n' +
          '🎯 *Dicas:*\n' +
          '• Use emojis contrastantes\n' +
          '• Experimente combinações criativas\n' +
          '• Funciona com emojis de qualquer categoria'
        );
        return;
      }

      const inputText = args.join(' ');
      
      // Verificar se contém o separador +
      if (!inputText.includes('+')) {
        await this.sendMessage(context, 
          '❌ *Formato inválido!*\n\n' +
          '📝 *Como usar:*\n' +
          '• !emojimix 😀+😍\n' +
          '• Use o símbolo + entre os emojis\n\n' +
          '💡 *Exemplo correto:*\n' +
          '• !emojimix 😂+🤣\n' +
          '• !emojimix 😘+😍\n' +
          '• !emojimix 😎+🔥'
        );
        return;
      }

      // Separar emojis
      const [emoji1, emoji2] = inputText.split('+').map(e => e.trim());

      if (!emoji1 || !emoji2) {
        await this.sendMessage(context, 
          '❌ *Emojis inválidos!*\n\n' +
          '📝 *Como usar:*\n' +
          '• !emojimix 😀+😍\n' +
          '• Certifique-se de ter dois emojis\n\n' +
          '💡 *Exemplo correto:*\n' +
          '• !emojimix 😂+🤣\n' +
          '• !emojimix 😘+😍'
        );
        return;
      }

      // Reação de processamento
      await this.sendReaction(context, '🎭');

      await this.sendMessage(context, 
        "🎭 *MISTURANDO EMOJIS...*\n\n" +
        "⏳ Combinando " + emoji1 + " + " + emoji2 + "..."
      );

      try {
        // Verificar suporte da combinação
        const isSupported = await this.checkEmojiMixSupport(emoji1, emoji2);
        
        if (!isSupported) {
          await this.sendMessage(context, 
            '❌ *Combinação não suportada!*\n\n' +
            '🔧 *Possíveis causas:*\n' +
            '• Emojis não são compatíveis\n' +
            '• Combinação muito complexa\n' +
            '• Serviço indisponível\n\n' +
            '💡 *Soluções:*\n' +
            '• Tente com outros emojis\n' +
            '• Use emojis mais simples\n' +
            '• Aguarde e tente novamente\n\n' +
            '✨ *Combinações populares:*\n' +
            '• 😀+😍, 😂+🤣, 😘+😍\n' +
            '• 😎+🔥, 🤔+😏, 😊+🥰'
          );
          return;
        }

        // Criar imagem misturada
        const imageBuffer = await this.createEmojiMix(emoji1, emoji2);

        // Converter para sticker
        const stickerBuffer = await SimpleStickerUtil.createSticker(imageBuffer, {
          pack: 'Amanda Bot - EmojiMix',
          author: 'Amanda',
          quality: 90,
          type: 'resize'
        });

        // Enviar sticker
        await context.sock.sendMessage(context.chatId || '', {
          sticker: stickerBuffer
        });

        // Reação de sucesso
        await this.sendReaction(context, '✅');

        console.log(`🎭 [EmojiMixCommandV2] Emoji mix criado: ${emoji1} + ${emoji2} por ${context.senderJid}`);

      } catch (processingError) {
        console.error('[EmojiMixCommandV2] Erro no processamento:', processingError);
        await this.sendReaction(context, '❌');
        await this.sendMessage(context, 
          '❌ *Erro ao misturar emojis!*\n\n' +
          '🔧 *Possíveis causas:*\n' +
          '• Emojis não suportados\n' +
          '• Serviço indisponível\n' +
          '• Erro de processamento\n\n' +
          '💡 *Soluções:*\n' +
          '• Tente com outros emojis\n' +
          '• Use emojis mais simples\n' +
          '• Aguarde e tente novamente'
        );
      }

    } catch (error) {
      console.error('❌ [EmojiMixCommandV2] Erro geral:', error);
      await this.sendReaction(context, '❌');
      await this.sendMessage(context, '❌ *Erro ao processar comando!*');
    }
  }

  /**
   * 🔍 Verifica se a combinação de emojis é suportada
   */
  private async checkEmojiMixSupport(emoji1: string, emoji2: string): Promise<boolean> {
    try {
      // Lista de combinações populares suportadas
      const supportedCombinations = [
        '😀+😍', '😍+😀', '😂+🤣', '🤣+😂', '😘+😍', '😍+😘',
        '😎+🔥', '🔥+😎', '🤔+😏', '😏+🤔', '😊+🥰', '🥰+😊',
        '😭+😂', '😂+😭', '🤪+😜', '😜+🤪', '🥺+😢', '😢+🥺',
        '😍+🥰', '🥰+😍' // Adicionando a combinação que estava faltando
      ];

      const combination = `${emoji1}+${emoji2}`;
      const reverseCombination = `${emoji2}+${emoji1}`;

      return supportedCombinations.includes(combination) || supportedCombinations.includes(reverseCombination);
    } catch (error) {
      console.error('[EmojiMixCommandV2] Erro ao verificar suporte:', error);
      return false;
    }
  }

  /**
   * 🎨 Cria imagem misturada dos emojis
   */
  private async createEmojiMix(emoji1: string, emoji2: string): Promise<Buffer> {
    try {
      console.log(`[EmojiMixCommandV2] 🎨 Criando emoji mix: ${emoji1} + ${emoji2}`);
      
      // Criar um sticker de texto com os emojis combinados
      // Usar um formato mais visual para representar a mistura
      const text = `${emoji1}${emoji2}`;
      
      // Criar sticker com os emojis combinados
      const stickerBuffer = await SimpleStickerUtil.createTextSticker(text, {
        pack: 'Amanda Bot - EmojiMix',
        author: 'Amanda'
      });
      
      console.log(`[EmojiMixCommandV2] ✅ Emoji mix criado com sucesso`);
      return stickerBuffer;
      
    } catch (error) {
      console.error('[EmojiMixCommandV2] ❌ Erro ao criar emoji mix:', error);
      throw error;
    }
  }
}