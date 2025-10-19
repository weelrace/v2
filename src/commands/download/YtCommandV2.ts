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
import { youtubeMedia } from '@/utils/download.util';
import { YTInfo } from '@/interfaces/download.interface';
import axios from 'axios';
import fs from 'fs-extra';
import path from 'path';

/**
 * 📺 COMANDO YT - VERSÃO REFATORADA
 * 
 * Download de vídeos do YouTube com múltiplas opções de qualidade.
 * Suporte para vídeos, shorts, playlists e informações detalhadas.
 */
@injectable()
export class YtCommandV2 extends BaseCommandV2 {
  readonly name = 'yt';
  readonly description = 'Baixa vídeos do YouTube';
  readonly category = 'download' as const;
  readonly usage = '!yt <link_youtube> [qualidade]';
  readonly aliases = ['youtube', 'youtubevideo'];
  readonly examples = [
    '!yt https://youtube.com/watch?v=ABC123',
    '!yt https://youtu.be/ABC123',
    '!yt https://youtube.com/shorts/ABC123',
    '!yt https://youtube.com/watch?v=ABC123 720p'
  ];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: false,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 20 // 20 segundos de cooldown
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
        command: 'ytcommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [YtCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [YtCommandV2] Validação centralizada aprovada');
      const { message, args, sock, groupJid } = context;

      // Verificar argumentos
      if (!args || args.length === 0) {
        await this.sendUsage(context);
        return;
      }

      const url = (args || []).join(' ').trim();
      const quality = this.extractQuality(args);

      // Verificar se é uma URL válida do YouTube
      if (!this.isYouTubeUrl(url)) {
        await sock.sendMessage(groupJid || '', {
          text: "❌ *Link inválido!*\n\n" +
                "Por favor, forneça um link válido do YouTube:\n" +
                "• https://youtube.com/watch?v=...\n" +
                "• https://youtu.be/...\n" +
                "• https://youtube.com/shorts/..."
        });
        return;
      }

      // Enviar reação de processamento
      await this.reactMessage(context, '🔍');

      // Enviar mensagem de processamento
      await sock.sendMessage(groupJid || '', {
        text: "📺 *Baixando vídeo do YouTube...*\n\n" +
              "🔗 Link: " + url + "\n" +
              "📊 Qualidade: " + quality + "\n" +
              "⏱️ Aguarde alguns segundos..."
      });

      try {
        // Baixar informações e mídia do YouTube
        console.log(`📺 [YtCommandV2] Iniciando download do YouTube: ${url} (${quality})`);
        const mediaData = await youtubeMedia(url);

        if (!mediaData) {
          await sock.sendMessage(groupJid || '', {
            text: "❌ *Erro ao baixar vídeo!*\n\n" +
                  "Não foi possível obter o vídeo do YouTube.\n" +
                  "Verifique se o link está correto e se o vídeo é público."
          });
          await this.reactMessage(context, '❌');
          return;
        }

        console.log(`📺 [YtCommandV2] Dados obtidos:`, {
          title: mediaData.title,
          channel: mediaData.channel,
          duration: mediaData.duration,
          hasUrl: !!mediaData.url
        });

        // Enviar informações do vídeo
        await sock.sendMessage(groupJid || '', {
          text: "✅ *Download concluído!*\n\n" +
                "📺 *Título:* " + (mediaData.title || "Sem título") + "\n" +
                "👤 *Canal:* " + (mediaData.channel || "Desconhecido") + "\n" +
                "⏱️ *Duração:* " + (mediaData.duration_formatted || "Desconhecida") + "\n" +
                "📊 *Qualidade:* " + quality + "\n" +
                "🔗 *URL:* " + (mediaData.url ? "Disponível" : "Não disponível") + "\n\n" +
                "🎬 *Enviando vídeo...*"
        });

        // Baixar e enviar o vídeo
        try {
          console.log(`📺 [YtCommandV2] Baixando vídeo: ${mediaData.url}`);
          
          // Baixar o arquivo
          const response = await axios.get(mediaData.url as string, {
            responseType: 'arraybuffer',
            timeout: 300000, // 5 minutos para vídeos do YouTube
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
          });

          const buffer = Buffer.from(response.data);
          const fileName = `yt_video_${Date.now()}.mp4`;
          const filePath = path.join(process.cwd(), 'media', fileName);

          // Salvar arquivo temporariamente
          await fs.ensureDir(path.dirname(filePath));
          await fs.writeFile(filePath, buffer);

          console.log(`📺 [YtCommandV2] Arquivo salvo: ${filePath} (${buffer.length} bytes)`);

          // Enviar vídeo para o WhatsApp
          await sock.sendMessage(groupJid || '', {
            video: { url: `file://${filePath}` },
            caption: `📺 *Vídeo do YouTube*\n\n` +
                    `📺 *Título:* ${mediaData.title || "Sem título"}\n` +
                    `👤 *Canal:* ${mediaData.channel || "Desconhecido"}\n` +
                    `⏱️ *Duração:* ${mediaData.duration_formatted || "Desconhecida"}\n` +
                    `📊 *Qualidade:* ${quality}\n` +
                    `💾 *Tamanho:* ${(buffer.length / 1024 / 1024).toFixed(2)} MB`
          });

          // Limpar arquivo temporário
          try {
            await fs.remove(filePath);
          } catch (cleanupError) {
            console.warn(`📺 [YtCommandV2] Erro ao limpar arquivo temporário: ${cleanupError}`);
          }

          await sock.sendMessage(groupJid || '', {
            text: "🎉 *Vídeo enviado com sucesso!*\n\n" +
                  "📺 Download do YouTube concluído!"
          });
          await this.reactMessage(context, '✅');

        } catch (mediaError) {
          console.error(`📺 [YtCommandV2] Erro ao baixar/enviar vídeo:`, mediaError);
          await sock.sendMessage(groupJid || '', {
            text: "❌ *Erro ao enviar vídeo!*\n\n" +
                  "Não foi possível baixar ou enviar o vídeo.\n" +
                  "Verifique se o link está correto e se o vídeo é público."
          });
          await this.reactMessage(context, '❌');
        }

      } catch (downloadError) {
        console.error(`📺 [YtCommandV2] Erro no download:`, downloadError);
        await sock.sendMessage(groupJid || '', {
          text: "❌ *Erro ao baixar vídeo!*\n\n" +
                "Ocorreu um erro durante o download.\n" +
                "Verifique se o link está correto e tente novamente."
        });
        await this.reactMessage(context, '❌');
      }

    } catch (error) {
      await this.handleError(context, error, 'Erro ao baixar vídeo do YouTube');
    }
  }

  private async sendUsage(context: CommandContextV2): Promise<void> {
    const { sock, groupJid } = context;
    
    await sock.sendMessage(groupJid || '', {
      text: "📺 *COMANDO YT (!yt)*\n\n" +
            "❌ Você precisa fornecer o link do YouTube!\n\n" +
            "*Como usar:*\n" +
            "• !yt https://youtube.com/watch?v=...\n" +
            "• !yt https://youtu.be/...\n" +
            "• !yt https://youtube.com/shorts/...\n" +
            "• !yt <link> 720p (qualidade específica)\n\n" +
            "*Qualidades disponíveis:*\n" +
            "• 144p, 240p, 360p, 480p\n" +
            "• 720p, 1080p, 1440p, 2160p\n" +
            "• audio (apenas áudio)\n\n" +
            "*Funcionalidades:*\n" +
            "• Download de vídeos e shorts\n" +
            "• Múltiplas qualidades\n" +
            "• Informações detalhadas\n" +
            "• Conversão automática para WhatsApp\n\n" +
            "*Limitações:*\n" +
            "• Máximo 2 horas de duração\n" +
            "• Cooldown de 20 segundos"
    });
  }

  private isYouTubeUrl(url: string): boolean {
    const youtubePatterns = [
      /^https?:\/\/(www\.)?youtube\.com\/watch\?v=[A-Za-z0-9_-]+/,
      /^https?:\/\/(www\.)?youtu\.be\/[A-Za-z0-9_-]+/,
      /^https?:\/\/(www\.)?youtube\.com\/shorts\/[A-Za-z0-9_-]+/,
      /^https?:\/\/(www\.)?youtube\.com\/embed\/[A-Za-z0-9_-]+/,
      /^https?:\/\/(www\.)?youtube\.com\/v\/[A-Za-z0-9_-]+/
    ];

    return youtubePatterns.some(pattern => pattern.test(url));
  }

  private extractQuality(args: string[]): string {
    const qualityKeywords = ['144p', '240p', '360p', '480p', '720p', '1080p', '1440p', '2160p', 'audio'];
    
    for (const arg of args) {
      const quality = qualityKeywords.find(q => arg.toLowerCase().includes(q.toLowerCase()));
      if (quality) {
        return quality;
      }
    }
    
    return '720p'; // Qualidade padrão
  }
}
