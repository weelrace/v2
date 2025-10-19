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
import { tiktokMedia } from '@/utils/download.util';
import { TiktokMedia } from '@/interfaces/download.interface';
import axios from 'axios';
import fs from 'fs-extra';
import path from 'path';

/**
 * 🎵 COMANDO TK - VERSÃO REFATORADA
 * 
 * Download de vídeos do TikTok com informações detalhadas.
 * Suporte para vídeos, músicas e informações do criador.
 */
@injectable()
export class TkCommandV2 extends BaseCommandV2 {
  readonly name = 'tk';
  readonly description = 'Baixa vídeos do TikTok';
  readonly category = 'download' as const;
  readonly usage = '!tk <link_tiktok>';
  readonly aliases = ['tiktok', 'tiktokvideo'];
  readonly examples = [
    '!tk https://tiktok.com/@usuario/video/123456789',
    '!tk https://vm.tiktok.com/ABC123/',
    '!tk https://www.tiktok.com/t/ABC123/'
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
        command: 'tkcommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [TkCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [TkCommandV2] Validação centralizada aprovada');
      const { message, args, sock, groupJid } = context;

      // Verificar argumentos
      if (!args || args.length === 0) {
        await this.sendUsage(context);
        return;
      }

      const url = (args || []).join(' ').trim();

      // Verificar se é uma URL válida do TikTok
      if (!this.isTikTokUrl(url)) {
        await sock.sendMessage(groupJid || '', {
          text: "❌ *Link inválido!*\n\n" +
                "Por favor, forneça um link válido do TikTok:\n" +
                "• https://tiktok.com/@usuario/video/...\n" +
                "• https://vm.tiktok.com/...\n" +
                "• https://www.tiktok.com/t/..."
        });
        return;
      }

      // Enviar reação de processamento
      await this.reactMessage(context, '🔍');

      // Enviar mensagem de processamento
      await sock.sendMessage(groupJid || '', {
        text: "🎵 *Baixando vídeo do TikTok...*\n\n" +
              "🔗 Link: " + url + "\n" +
              "⏱️ Aguarde alguns segundos..."
      });

      try {
        // Baixar informações e mídia do TikTok
        console.log(`🎵 [TkCommandV2] Iniciando download do TikTok: ${url}`);
        const mediaData = await tiktokMedia(url);

        if (!mediaData) {
          await sock.sendMessage(groupJid || '', {
            text: "❌ *Erro ao baixar vídeo!*\n\n" +
                  "Não foi possível obter o vídeo do TikTok.\n" +
                  "Verifique se o link está correto e se o vídeo é público."
          });
          await this.reactMessage(context, '❌');
          return;
        }

        console.log(`🎵 [TkCommandV2] Dados obtidos:`, {
          type: mediaData.type,
          author: mediaData.author,
          hasUrl: !!mediaData.url,
          hasProfile: !!mediaData.profile
        });

        // Enviar informações do vídeo
        await sock.sendMessage(groupJid || '', {
          text: "✅ *Download concluído!*\n\n" +
                "👤 *Criador:* " + (mediaData.author || "Desconhecido") + "\n" +
                "📝 *Descrição:* " + (mediaData.description || "Sem descrição") + "\n" +
                "📊 *Tipo:* " + (mediaData.type === 'video' ? 'Vídeo' : 'Imagem') + "\n" +
                "🔗 *Perfil:* " + (mediaData.profile || "Não disponível") + "\n\n" +
                "🎬 *Enviando vídeo...*"
        });

        // Baixar e enviar o vídeo
        try {
          console.log(`🎵 [TkCommandV2] Baixando vídeo: ${mediaData.url}`);
          
          // Baixar o arquivo
          const response = await axios.get(mediaData.url, {
            responseType: 'arraybuffer',
            timeout: 60000, // 60 segundos
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
          });

          const buffer = Buffer.from(response.data);
          const fileExtension = mediaData.type === 'video' ? '.mp4' : '.jpg';
          const fileName = `tk_video_${Date.now()}${fileExtension}`;
          const filePath = path.join(process.cwd(), 'media', fileName);

          // Salvar arquivo temporariamente
          await fs.ensureDir(path.dirname(filePath));
          await fs.writeFile(filePath, buffer);

          console.log(`🎵 [TkCommandV2] Arquivo salvo: ${filePath} (${buffer.length} bytes)`);

          // Enviar vídeo para o WhatsApp
          if (mediaData.type === 'video') {
            await sock.sendMessage(groupJid || '', {
              video: { url: `file://${filePath}` },
              caption: `🎵 *Vídeo do TikTok*\n\n` +
                      `👤 *Criador:* ${mediaData.author || "Desconhecido"}\n` +
                      `📝 *Descrição:* ${mediaData.description || "Sem descrição"}\n` +
                      `🔗 *Perfil:* ${mediaData.profile || "Não disponível"}\n` +
                      `📊 *Tipo:* Vídeo`
            });
          } else {
            await sock.sendMessage(groupJid || '', {
              image: { url: `file://${filePath}` },
              caption: `🎵 *Mídia do TikTok*\n\n` +
                      `👤 *Criador:* ${mediaData.author || "Desconhecido"}\n` +
                      `📝 *Descrição:* ${mediaData.description || "Sem descrição"}\n` +
                      `🔗 *Perfil:* ${mediaData.profile || "Não disponível"}\n` +
                      `📊 *Tipo:* Imagem`
            });
          }

          // Limpar arquivo temporário
          try {
            await fs.remove(filePath);
          } catch (cleanupError) {
            console.warn(`🎵 [TkCommandV2] Erro ao limpar arquivo temporário: ${cleanupError}`);
          }

          await sock.sendMessage(groupJid || '', {
            text: "🎉 *Vídeo enviado com sucesso!*\n\n" +
                  "🎵 Download do TikTok concluído!"
          });
          await this.reactMessage(context, '✅');

        } catch (mediaError) {
          console.error(`🎵 [TkCommandV2] Erro ao baixar/enviar vídeo:`, mediaError);
          await sock.sendMessage(groupJid || '', {
            text: "❌ *Erro ao enviar vídeo!*\n\n" +
                  "Não foi possível baixar ou enviar o vídeo.\n" +
                  "Verifique se o link está correto e se o vídeo é público."
          });
          await this.reactMessage(context, '❌');
        }

      } catch (downloadError) {
        console.error(`🎵 [TkCommandV2] Erro no download:`, downloadError);
        await sock.sendMessage(groupJid || '', {
          text: "❌ *Erro ao baixar vídeo!*\n\n" +
                "Ocorreu um erro durante o download.\n" +
                "Verifique se o link está correto e tente novamente."
        });
        await this.reactMessage(context, '❌');
      }

    } catch (error) {
      await this.handleError(context, error, 'Erro ao baixar vídeo do TikTok');
    }
  }

  private async sendUsage(context: CommandContextV2): Promise<void> {
    const { sock, groupJid } = context;
    
    await sock.sendMessage(groupJid || '', {
      text: "🎵 *COMANDO TK (!tk)*\n\n" +
            "❌ Você precisa fornecer o link do TikTok!\n\n" +
            "*Como usar:*\n" +
            "• !tk https://tiktok.com/@usuario/video/...\n" +
            "• !tk https://vm.tiktok.com/...\n" +
            "• !tk https://www.tiktok.com/t/...\n\n" +
            "*Funcionalidades:*\n" +
            "• Download de vídeos do TikTok\n" +
            "• Informações do criador e estatísticas\n" +
            "• Detalhes da música utilizada\n" +
            "• Conversão automática para WhatsApp\n\n" +
            "*Limitações:*\n" +
            "• Apenas vídeos públicos\n" +
            "• Cooldown de 15 segundos"
    });
  }

  private isTikTokUrl(url: string): boolean {
    const tiktokPatterns = [
      /^https?:\/\/(www\.)?tiktok\.com\/@[A-Za-z0-9_.-]+\/video\/[0-9]+/,
      /^https?:\/\/(www\.)?vm\.tiktok\.com\/[A-Za-z0-9]+/,
      /^https?:\/\/(www\.)?tiktok\.com\/t\/[A-Za-z0-9]+/,
      /^https?:\/\/(www\.)?t\.tiktok\.com\/[A-Za-z0-9]+/
    ];

    return tiktokPatterns.some(pattern => pattern.test(url));
  }
}
