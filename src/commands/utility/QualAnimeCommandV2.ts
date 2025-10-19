import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { recognizeAnime } from '@/utils/entertainment.util';
import { downloadMediaMessage } from '@whiskeysockets/baileys';
import { inject, injectable } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { ValidationPipeline } from '@/validators/ValidationPipeline';

/**
 * 🔍 COMANDO QUAL ANIME - VERSÃO REFATORADA
 * 
 * Identifica anime pela imagem enviada usando a API Trace.moe.
 * Sistema de reconhecimento de anime por screenshot ou imagem.
 */
@injectable()
export class QualAnimeCommandV2 extends BaseCommandV2 {
  readonly name = 'qualanime';
  readonly description = 'Identifica anime pela imagem enviada';
  readonly category = 'utility' as const;
  readonly usage = '!qualanime [imagem]';
  readonly aliases = ['qualanime', 'animeid', 'animeidentify'];
  readonly examples = [
    '!qualanime (com imagem)',
    '!animeid (com imagem)'
  ];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: false,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 30 // 30 segundos de cooldown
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

  private validationPipeline: ValidationPipeline;


  async execute(context: CommandContextV2): Promise<void> {
    try {
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'qualanimecommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [QualAnimeCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [QualAnimeCommandV2] Validação centralizada aprovada');
      const { message, messageInfo, hasMedia, mediaType } = context;
      
      // Verificar se há uma imagem na mensagem
      if (!hasMedia || mediaType !== 'image') {
        await this.sendMessage(context, 
          '❌ *Erro: Imagem não encontrada!*\n\n' +
          '📸 *Como usar:*\n' +
          '1. Envie uma imagem de um anime\n' +
          '2. Use o comando !qualanime\n' +
          '3. Aguarde a identificação\n\n' +
          '💡 *Dica:* Funciona melhor com screenshots de episódios!'
        );
        return;
      }

      // Enviar reação de processamento
      await this.reactMessage(context, '🔍');

      // Enviar mensagem de carregamento
      await this.sendMessage(context, 
        "🔍 *IDENTIFICANDO ANIME...*\n\n" +
        "⏳ Analisando imagem com Trace.moe API..."
      );

      // Baixar a imagem
      const imageBuffer = await downloadMediaMessage(
        messageInfo,
        'buffer',
        {}
      );

      if (!imageBuffer) {
        await this.sendMessage(context, 
          '❌ *Erro ao baixar imagem!*\n\n' +
          'Tente novamente com uma imagem válida.'
        );
        return;
      }

      // Reconhecer anime
      const animeInfo = await recognizeAnime(imageBuffer as Buffer);

      if (!animeInfo) {
        await this.sendMessage(context, 
          '❌ *Anime não encontrado!*\n\n' +
          '🔍 *Possíveis motivos:*\n' +
          '• Imagem não é de um anime\n' +
          '• Qualidade da imagem muito baixa\n' +
          '• Anime não está no banco de dados\n\n' +
          '💡 *Dica:* Tente com uma imagem mais clara de um episódio!'
        );
        return;
      }

      // Verificar similaridade mínima
      if (animeInfo.similarity < 87) {
        await this.sendMessage(context, 
          `❌ *Similaridade muito baixa!*\n\n` +
          `📊 Similaridade encontrada: ${animeInfo.similarity}%\n` +
          `🎯 Mínimo necessário: 87%\n\n` +
          `💡 *Dica:* Tente com uma imagem mais clara e específica!`
        );
        return;
      }

      // Enviar resultado
      let replyText = '🎌 *ANIME IDENTIFICADO!*\n\n';
      replyText += `📺 *Título:* ${animeInfo.title}\n`;
      
      if (animeInfo.episode) {
        replyText += `🎬 *Episódio:* ${animeInfo.episode}\n`;
      }
      
      replyText += `⏰ *Tempo:* ${animeInfo.initial_time} - ${animeInfo.final_time}\n`;
      replyText += `📊 *Similaridade:* ${animeInfo.similarity}%\n`;
      replyText += `🔗 *Preview:* ${animeInfo.preview_url}\n\n`;
      
      replyText += '✅ *Identificação concluída com sucesso!*';

      await this.sendMessage(context, replyText);

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao identificar anime');
    }
  }
}
