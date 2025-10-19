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
import { facebookMedia } from '@/utils/download.util';
import { FacebookMedia } from '@/interfaces/download.interface';
import axios from 'axios';
import fs from 'fs-extra';
import path from 'path';

/**
 * 📘 COMANDO FB - VERSÃO REFATORADA
 * 
 * Download de vídeos do Facebook com validações e otimizações.
 * Suporte para links do Facebook com conversão automática para WhatsApp.
 */
@injectable()
export class FbCommandV2 extends BaseCommandV2 {
  readonly name = 'fb';
  readonly description = 'Baixa vídeos do Facebook';
  readonly category = 'download' as const;
  readonly usage = '!fb <link_facebook>';
  readonly aliases = ['facebook', 'fbvideo'];
  readonly examples = [
    '!fb https://facebook.com/watch/?v=123456789',
    '!fb https://fb.com/watch/?v=123456789'
  ];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: false,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 15 // 15 segundos de cooldown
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
        command: 'fbcommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [FbCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [FbCommandV2] Validação centralizada aprovada');
      const { message, args, sock, groupJid } = context;

      // Verificar argumentos
      if (!args || args.length === 0) {
        await this.sendUsage(context);
        return;
      }

      const url = (args || []).join(' ').trim();

      // Verificar se é uma URL válida do Facebook
      if (!this.isFacebookUrl(url)) {
        await sock.sendMessage(groupJid || '', {
          text: "❌ *Link inválido!*\n\n" +
                "Por favor, forneça um link válido do Facebook:\n" +
                "• https://facebook.com/watch/?v=...\n" +
                "• https://fb.com/watch/?v=..."
        });
        return;
      }

      // Enviar reação de processamento
      await this.reactMessage(context, '🔍');

      // Enviar mensagem de processamento
      await sock.sendMessage(groupJid || '', {
        text: "📘 *Baixando vídeo do Facebook...*\n\n" +
              "🔗 Link: " + url + "\n" +
              "⏱️ Aguarde alguns segundos..."
      });

      try {
        // Baixar informações e mídia do Facebook
        console.log(`📘 [FbCommandV2] Iniciando download do Facebook: ${url}`);
        const mediaData = await facebookMedia(url);

        if (!mediaData) {
          await sock.sendMessage(groupJid || '', {
            text: "❌ *Erro ao baixar vídeo!*\n\n" +
                  "Não foi possível obter o vídeo do Facebook.\n" +
                  "Verifique se o link está correto e se o vídeo é público."
          });
          await this.reactMessage(context, '❌');
          return;
        }

        console.log(`📘 [FbCommandV2] Dados obtidos:`, {
          title: mediaData.title,
          duration: mediaData.duration,
          quality: mediaData.quality,
          hasUrl: !!mediaData.url
        });

        // Enviar informações do vídeo
        await sock.sendMessage(groupJid || '', {
          text: "✅ *Download concluído!*\n\n" +
                "📹 *Título:* " + (mediaData.title || "Sem título") + "\n" +
                "⏱️ *Duração:* " + (mediaData.duration || "Desconhecida") + "\n" +
                "📊 *Qualidade:* " + (mediaData.quality || "SD") + "\n" +
                "🔗 *URL:* " + (mediaData.url ? "Disponível" : "Não disponível") + "\n\n" +
                "🎬 *Enviando vídeo...*"
        });

        // Baixar e enviar o vídeo
        try {
          console.log(`📘 [FbCommandV2] Baixando vídeo: ${mediaData.url}`);
          
          // Baixar o arquivo
          const response = await axios.get(mediaData.url, {
            responseType: 'arraybuffer',
            timeout: 120000, // 120 segundos para vídeos do Facebook
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
          });

          const buffer = Buffer.from(response.data);
          const fileName = `fb_video_${Date.now()}.mp4`;
          const filePath = path.join(process.cwd(), 'media', fileName);

          // Salvar arquivo temporariamente
          await fs.ensureDir(path.dirname(filePath));
          await fs.writeFile(filePath, buffer);

          console.log(`📘 [FbCommandV2] Arquivo salvo: ${filePath} (${buffer.length} bytes)`);

          // Enviar vídeo para o WhatsApp
          await sock.sendMessage(groupJid || '', {
            video: { url: `file://${filePath}` },
            caption: `📘 *Vídeo do Facebook*\n\n` +
                    `📹 *Título:* ${mediaData.title || "Sem título"}\n` +
                    `⏱️ *Duração:* ${mediaData.duration || "Desconhecida"}\n` +
                    `📊 *Qualidade:* ${mediaData.quality || "SD"}\n` +
                    `💾 *Tamanho:* ${(buffer.length / 1024 / 1024).toFixed(2)} MB`
          });

          // Limpar arquivo temporário
          try {
            await fs.remove(filePath);
          } catch (cleanupError) {
            console.warn(`📘 [FbCommandV2] Erro ao limpar arquivo temporário: ${cleanupError}`);
          }

          await sock.sendMessage(groupJid || '', {
            text: "🎉 *Vídeo enviado com sucesso!*\n\n" +
                  "📘 Download do Facebook concluído!"
          });
          await this.reactMessage(context, '✅');

        } catch (mediaError) {
          console.error(`📘 [FbCommandV2] Erro ao baixar/enviar vídeo:`, mediaError);
          await sock.sendMessage(groupJid || '', {
            text: "❌ *Erro ao enviar vídeo!*\n\n" +
                  "Não foi possível baixar ou enviar o vídeo.\n" +
                  "Verifique se o link está correto e se o vídeo é público."
          });
          await this.reactMessage(context, '❌');
        }

      } catch (downloadError) {
        console.error(`📘 [FbCommandV2] Erro no download:`, downloadError);
        await sock.sendMessage(groupJid || '', {
          text: "❌ *Erro ao baixar vídeo!*\n\n" +
                "Ocorreu um erro durante o download.\n" +
                "Verifique se o link está correto e tente novamente."
        });
        await this.reactMessage(context, '❌');
      }

    } catch (error) {
      await this.handleError(context, error, 'Erro ao baixar vídeo do Facebook');
    }
  }

  private async sendUsage(context: CommandContextV2): Promise<void> {
    const { sock, groupJid } = context;
    
    await sock.sendMessage(groupJid || '', {
      text: "📘 *COMANDO FB (!fb)*\n\n" +
            "❌ Você precisa fornecer o link do Facebook!\n\n" +
            "*Como usar:*\n" +
            "• !fb https://facebook.com/watch/?v=...\n" +
            "• !fb https://fb.com/watch/?v=...\n\n" +
            "*Funcionalidades:*\n" +
            "• Download de vídeos do Facebook\n" +
            "• Conversão automática para WhatsApp\n" +
            "• Máximo 6 minutos de duração\n" +
            "• Qualidade SD otimizada\n\n" +
            "*Limitações:*\n" +
            "• Apenas links públicos\n" +
            "• Cooldown de 15 segundos"
    });
  }

  private isFacebookUrl(url: string): boolean {
    const facebookPatterns = [
      /^https?:\/\/(www\.)?facebook\.com\/watch\/\?v=/,
      /^https?:\/\/(www\.)?fb\.com\/watch\/\?v=/,
      /^https?:\/\/(www\.)?facebook\.com\/.*\/videos\//,
      /^https?:\/\/(www\.)?fb\.com\/.*\/videos\//
    ];

    return facebookPatterns.some(pattern => pattern.test(url));
  }
}
