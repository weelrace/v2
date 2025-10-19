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
import { xMedia } from '@/utils/download.util';
import { XMedia } from '@/interfaces/download.interface';
import axios from 'axios';
import fs from 'fs-extra';
import path from 'path';

/**
 * 🐦 COMANDO X - VERSÃO REFATORADA
 * 
 * Download de vídeos e mídias do X (Twitter) com informações detalhadas.
 * Suporte para tweets com vídeos, imagens e threads.
 */
@injectable()
export class XCommandV2 extends BaseCommandV2 {
  readonly name = 'x';
  readonly description = 'Baixa vídeos e mídias do X (Twitter)';
  readonly category = 'download' as const;
  readonly usage = '!x <link_twitter>';
  readonly aliases = ['twitter', 'tw'];
  readonly examples = [
    '!x https://twitter.com/usuario/status/123456789',
    '!x https://x.com/usuario/status/123456789',
    '!x https://t.co/ABC123'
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
        command: 'xcommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [XCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [XCommandV2] Validação centralizada aprovada');
      const { message, args, sock, groupJid } = context;

      // Verificar argumentos
      if (!args || args.length === 0) {
        await this.sendUsage(context);
        return;
      }

      const url = (args || []).join(' ').trim();

      // Verificar se é uma URL válida do X/Twitter
      if (!this.isXUrl(url)) {
        await sock.sendMessage(groupJid || '', {
          text: "❌ *Link inválido!*\n\n" +
                "Por favor, forneça um link válido do X (Twitter):\n" +
                "• https://twitter.com/usuario/status/...\n" +
                "• https://x.com/usuario/status/...\n" +
                "• https://t.co/..."
        });
        return;
      }

      // Enviar reação de processamento
      await this.reactMessage(context, '🔍');

      // Enviar mensagem de processamento
      await sock.sendMessage(groupJid || '', {
        text: "🐦 *Baixando mídia do X (Twitter)...*\n\n" +
              "🔗 Link: " + url + "\n" +
              "⏱️ Aguarde alguns segundos..."
      });

      try {
        // Baixar informações e mídia do X/Twitter
        console.log(`🐦 [XCommandV2] Iniciando download do X: ${url}`);
        const mediaData = await xMedia(url);

        if (!mediaData) {
          await sock.sendMessage(groupJid || '', {
            text: "❌ *Erro ao baixar mídia!*\n\n" +
                  "Não foi possível obter a mídia do X (Twitter).\n" +
                  "Verifique se o link está correto e se o tweet é público."
          });
          await this.reactMessage(context, '❌');
          return;
        }

        console.log(`🐦 [XCommandV2] Dados obtidos:`, {
          type: mediaData.type,
          author: mediaData.author,
          hasUrl: !!mediaData.url,
          hasMultiple: !!mediaData.multiple
        });

        // Enviar informações do tweet
        await sock.sendMessage(groupJid || '', {
          text: "✅ *Download concluído!*\n\n" +
                "👤 *Autor:* " + (mediaData.author || "Desconhecido") + "\n" +
                "📝 *Texto:* " + (mediaData.description || "Sem descrição") + "\n" +
                "📊 *Tipo de Mídia:* " + (mediaData.type === 'video' ? 'Vídeo' : 'Imagem') + "\n" +
                "📁 *Arquivos:* " + (mediaData.multiple ? mediaData.multiple.length : 1) + " arquivo(s)\n\n" +
                "🎬 *Enviando mídia...*"
        });

        // Baixar e enviar a mídia
        const mediaUrls = mediaData.multiple || [mediaData.url];
        let successCount = 0;

        for (let i = 0; i < mediaUrls.length; i++) {
          const mediaUrl = mediaUrls[i];
          if (!mediaUrl) continue;

          try {
            console.log(`🐦 [XCommandV2] Baixando mídia ${i + 1}/${mediaUrls.length}: ${mediaUrl}`);
            
            // Baixar o arquivo
            const response = await axios.get(mediaUrl, {
              responseType: 'arraybuffer',
              timeout: 60000, // 60 segundos
              headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
              }
            });

            const buffer = Buffer.from(response.data);
            const fileExtension = mediaData.type === 'video' ? '.mp4' : '.jpg';
            const fileName = `x_media_${Date.now()}_${i}${fileExtension}`;
            const filePath = path.join(process.cwd(), 'media', fileName);

            // Salvar arquivo temporariamente
            await fs.ensureDir(path.dirname(filePath));
            await fs.writeFile(filePath, buffer);

            console.log(`🐦 [XCommandV2] Arquivo salvo: ${filePath} (${buffer.length} bytes)`);

            // Enviar mídia para o WhatsApp
            if (mediaData.type === 'video') {
              await sock.sendMessage(groupJid || '', {
                video: { url: `file://${filePath}` },
                caption: `🐦 *Mídia do X (Twitter)*\n\n` +
                        `👤 *Autor:* ${mediaData.author || "Desconhecido"}\n` +
                        `📝 *Texto:* ${mediaData.description || "Sem descrição"}\n` +
                        `📊 *Tipo:* Vídeo\n` +
                        `📁 *Arquivo:* ${i + 1}/${mediaUrls.length}`
              });
            } else {
              await sock.sendMessage(groupJid || '', {
                image: { url: `file://${filePath}` },
                caption: `🐦 *Mídia do X (Twitter)*\n\n` +
                        `👤 *Autor:* ${mediaData.author || "Desconhecido"}\n` +
                        `📝 *Texto:* ${mediaData.description || "Sem descrição"}\n` +
                        `📊 *Tipo:* Imagem\n` +
                        `📁 *Arquivo:* ${i + 1}/${mediaUrls.length}`
              });
            }

            successCount++;

            // Limpar arquivo temporário
            try {
              await fs.remove(filePath);
            } catch (cleanupError) {
              console.warn(`🐦 [XCommandV2] Erro ao limpar arquivo temporário: ${cleanupError}`);
            }

          } catch (mediaError) {
            console.error(`🐦 [XCommandV2] Erro ao baixar/enviar mídia ${i + 1}:`, mediaError);
          }
        }

        if (successCount > 0) {
          await sock.sendMessage(groupJid || '', {
            text: "🎉 *Mídia enviada com sucesso!*\n\n" +
                  "🐦 Download do X (Twitter) concluído!\n" +
                  `✅ ${successCount}/${mediaUrls.length} arquivo(s) enviado(s)`
          });
          await this.reactMessage(context, '✅');
        } else {
          await sock.sendMessage(groupJid || '', {
            text: "❌ *Erro ao enviar mídia!*\n\n" +
                  "Não foi possível baixar ou enviar nenhuma mídia.\n" +
                  "Verifique se o link está correto e se o tweet é público."
          });
          await this.reactMessage(context, '❌');
        }

      } catch (downloadError) {
        console.error(`🐦 [XCommandV2] Erro no download:`, downloadError);
        await sock.sendMessage(groupJid || '', {
          text: "❌ *Erro ao baixar mídia!*\n\n" +
                "Ocorreu um erro durante o download.\n" +
                "Verifique se o link está correto e tente novamente."
        });
        await this.reactMessage(context, '❌');
      }

    } catch (error) {
      await this.handleError(context, error, 'Erro ao baixar mídia do X (Twitter)');
    }
  }

  private async sendUsage(context: CommandContextV2): Promise<void> {
    const { sock, groupJid } = context;
    
    await sock.sendMessage(groupJid || '', {
      text: "🐦 *COMANDO X (!x)*\n\n" +
            "❌ Você precisa fornecer o link do X (Twitter)!\n\n" +
            "*Como usar:*\n" +
            "• !x https://twitter.com/usuario/status/...\n" +
            "• !x https://x.com/usuario/status/...\n" +
            "• !x https://t.co/...\n\n" +
            "*Funcionalidades:*\n" +
            "• Download de vídeos e imagens\n" +
            "• Informações do tweet e autor\n" +
            "• Estatísticas (likes, retweets, respostas)\n" +
            "• Suporte a threads e GIFs\n\n" +
            "*Limitações:*\n" +
            "• Apenas tweets públicos\n" +
            "• Cooldown de 15 segundos"
    });
  }

  private isXUrl(url: string): boolean {
    const xPatterns = [
      /^https?:\/\/(www\.)?twitter\.com\/[A-Za-z0-9_.-]+\/status\/[0-9]+/,
      /^https?:\/\/(www\.)?x\.com\/[A-Za-z0-9_.-]+\/status\/[0-9]+/,
      /^https?:\/\/(www\.)?t\.co\/[A-Za-z0-9]+/,
      /^https?:\/\/(www\.)?mobile\.twitter\.com\/[A-Za-z0-9_.-]+\/status\/[0-9]+/
    ];

    return xPatterns.some(pattern => pattern.test(url));
  }
}
