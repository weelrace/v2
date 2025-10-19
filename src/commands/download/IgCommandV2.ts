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
import { instagramMedia } from '@/utils/download.util';
import { InstagramMedia } from '@/interfaces/download.interface';
import axios from 'axios';
import fs from 'fs-extra';
import path from 'path';

/**
 * 📷 COMANDO IG - VERSÃO REFATORADA
 * 
 * Download de fotos e vídeos do Instagram com suporte a posts múltiplos.
 * Inclui informações do autor, likes e download automático de todas as mídias.
 */
@injectable()
export class IgCommandV2 extends BaseCommandV2 {
  readonly name = 'ig';
  readonly description = 'Baixa fotos e vídeos do Instagram';
  readonly category = 'download' as const;
  readonly usage = '!ig <link_instagram>';
  readonly aliases = ['instagram'];
  readonly examples = [
    '!ig https://instagram.com/p/ABC123/',
    '!ig https://instagram.com/reel/XYZ789/',
    '!ig https://instagram.com/tv/DEF456/'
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
        command: 'igcommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [IgCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [IgCommandV2] Validação centralizada aprovada');
      const { message, args, sock, groupJid } = context;

      // Verificar argumentos
      if (!args || args.length === 0) {
        await this.sendUsage(context);
        return;
      }

      const url = (args || []).join(' ').trim();

      // Verificar se é uma URL válida do Instagram
      if (!this.isInstagramUrl(url)) {
        await sock.sendMessage(groupJid || '', {
          text: "❌ *Link inválido!*\n\n" +
                "Por favor, forneça um link válido do Instagram:\n" +
                "• https://instagram.com/p/...\n" +
                "• https://instagram.com/reel/...\n" +
                "• https://instagram.com/tv/..."
        });
        return;
      }

      // Enviar reação de processamento
      await this.reactMessage(context, '🔍');

      // Enviar mensagem de processamento
      await sock.sendMessage(groupJid || '', {
        text: "📷 *Baixando mídia do Instagram...*\n\n" +
              "🔗 Link: " + url + "\n" +
              "⏱️ Aguarde alguns segundos..."
      });

      try {
        // Baixar informações e mídia do Instagram
        console.log(`📷 [IgCommandV2] Iniciando download do Instagram: ${url}`);
        const mediaData = await instagramMedia(url);

        if (!mediaData) {
          await sock.sendMessage(groupJid || '', {
            text: "❌ *Erro ao baixar mídia!*\n\n" +
                  "Não foi possível obter a mídia do Instagram.\n" +
                  "Verifique se o link está correto e se o post é público."
          });
          await this.reactMessage(context, '❌');
          return;
        }

        console.log(`📷 [IgCommandV2] Dados obtidos:`, {
          type: mediaData.type,
          author: mediaData.author,
          hasUrl: !!mediaData.url,
          hasMultiple: !!mediaData.multiple,
          likes: mediaData.likes
        });

        // Enviar informações do post
        await sock.sendMessage(groupJid || '', {
          text: "✅ *Download concluído!*\n\n" +
                "👤 *Autor:* " + (mediaData.author || "Desconhecido") + "\n" +
                "📝 *Legenda:* " + (mediaData.description || "Sem legenda") + "\n" +
                "❤️ *Likes:* " + (mediaData.likes || 0) + "\n" +
                "📊 *Tipo:* " + (mediaData.type === 'video' ? 'Vídeo' : 'Imagem') + "\n" +
                "📁 *Mídias:* " + (mediaData.multiple ? mediaData.multiple.length : 1) + " arquivo(s)\n\n" +
                "🎬 *Enviando mídias...*"
        });

        // Baixar e enviar a mídia
        const mediaUrls = mediaData.multiple || [mediaData.url];
        let successCount = 0;

        for (let i = 0; i < mediaUrls.length; i++) {
          const mediaUrl = mediaUrls[i];
          if (!mediaUrl) continue;

          try {
            console.log(`📷 [IgCommandV2] Baixando mídia ${i + 1}/${mediaUrls.length}: ${mediaUrl}`);
            
            // Enviar mensagem de progresso
            await sock.sendMessage(groupJid || '', {
              text: `📷 *Enviando mídia ${i + 1}/${mediaUrls.length}...*`
            });
            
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
            const fileName = `ig_media_${Date.now()}_${i}${fileExtension}`;
            const filePath = path.join(process.cwd(), 'media', fileName);

            // Salvar arquivo temporariamente
            await fs.ensureDir(path.dirname(filePath));
            await fs.writeFile(filePath, buffer);

            console.log(`📷 [IgCommandV2] Arquivo salvo: ${filePath} (${buffer.length} bytes)`);

            // Enviar mídia para o WhatsApp
            if (mediaData.type === 'video') {
              await sock.sendMessage(groupJid || '', {
                video: { url: `file://${filePath}` },
                caption: `📷 *Mídia do Instagram*\n\n` +
                        `👤 *Autor:* ${mediaData.author || "Desconhecido"}\n` +
                        `📝 *Legenda:* ${mediaData.description || "Sem legenda"}\n` +
                        `❤️ *Likes:* ${mediaData.likes || 0}\n` +
                        `📊 *Tipo:* Vídeo\n` +
                        `📁 *Arquivo:* ${i + 1}/${mediaUrls.length}`
              });
            } else {
              await sock.sendMessage(groupJid || '', {
                image: { url: `file://${filePath}` },
                caption: `📷 *Mídia do Instagram*\n\n` +
                        `👤 *Autor:* ${mediaData.author || "Desconhecido"}\n` +
                        `📝 *Legenda:* ${mediaData.description || "Sem legenda"}\n` +
                        `❤️ *Likes:* ${mediaData.likes || 0}\n` +
                        `📊 *Tipo:* Imagem\n` +
                        `📁 *Arquivo:* ${i + 1}/${mediaUrls.length}`
              });
            }

            successCount++;

            // Limpar arquivo temporário
            try {
              await fs.remove(filePath);
            } catch (cleanupError) {
              console.warn(`📷 [IgCommandV2] Erro ao limpar arquivo temporário: ${cleanupError}`);
            }

          } catch (mediaError) {
            console.error(`📷 [IgCommandV2] Erro ao baixar/enviar mídia ${i + 1}:`, mediaError);
          }
        }

        if (successCount > 0) {
          await sock.sendMessage(groupJid || '', {
            text: "🎉 *Todas as mídias enviadas com sucesso!*\n\n" +
                  "📷 Download do Instagram concluído!\n" +
                  `✅ ${successCount}/${mediaUrls.length} arquivo(s) enviado(s)`
          });
          await this.reactMessage(context, '✅');
        } else {
          await sock.sendMessage(groupJid || '', {
            text: "❌ *Erro ao enviar mídia!*\n\n" +
                  "Não foi possível baixar ou enviar nenhuma mídia.\n" +
                  "Verifique se o link está correto e se o post é público."
          });
          await this.reactMessage(context, '❌');
        }

      } catch (downloadError) {
        console.error(`📷 [IgCommandV2] Erro no download:`, downloadError);
        await sock.sendMessage(groupJid || '', {
          text: "❌ *Erro ao baixar mídia!*\n\n" +
                "Ocorreu um erro durante o download.\n" +
                "Verifique se o link está correto e tente novamente."
        });
        await this.reactMessage(context, '❌');
      }

    } catch (error) {
      await this.handleError(context, error, 'Erro ao baixar mídia do Instagram');
    }
  }

  private async sendUsage(context: CommandContextV2): Promise<void> {
    const { sock, groupJid } = context;
    
    await sock.sendMessage(groupJid || '', {
      text: "📷 *COMANDO IG (!ig)*\n\n" +
            "❌ Você precisa fornecer o link do Instagram!\n\n" +
            "*Como usar:*\n" +
            "• !ig https://instagram.com/p/...\n" +
            "• !ig https://instagram.com/reel/...\n" +
            "• !ig https://instagram.com/tv/...\n\n" +
            "*Funcionalidades:*\n" +
            "• Download de fotos e vídeos\n" +
            "• Suporte a posts com múltiplas mídias\n" +
            "• Informações do autor e likes\n" +
            "• Download automático de todas as mídias\n\n" +
            "*Limitações:*\n" +
            "• Apenas contas públicas\n" +
            "• Cooldown de 15 segundos"
    });
  }

  private isInstagramUrl(url: string): boolean {
    const instagramPatterns = [
      /^https?:\/\/(www\.)?instagram\.com\/p\/[A-Za-z0-9_-]+\/?/,
      /^https?:\/\/(www\.)?instagram\.com\/reel\/[A-Za-z0-9_-]+\/?/,
      /^https?:\/\/(www\.)?instagram\.com\/tv\/[A-Za-z0-9_-]+\/?/,
      /^https?:\/\/(www\.)?instagram\.com\/stories\/[A-Za-z0-9_.-]+\/[0-9]+\/?/
    ];

    return instagramPatterns.some(pattern => pattern.test(url));
  }
}
