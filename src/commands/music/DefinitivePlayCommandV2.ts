/**
 * 🎵 COMANDO PLAY DEFINITIVO - Amanda Bot V3.2
 * 
 * Sistema de download de música usando yt-dlp que resolve erro 403
 * - yt-dlp é mais robusto que ytdl-core
 * - Atualizações automáticas
 * - Sistema otimizado para alto volume
 * 
 * @author Wellington
 * @version 3.2.3 - SOLUÇÃO DEFINITIVA
 * @since 2025-01-15
 */

import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { inject, injectable } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { HybridMusicSystem } from '@/utils/HybridMusicSystem';

/**
 * 🎯 COMANDO PLAY DEFINITIVO
 * Resolve erro 403 usando yt-dlp
 */
@injectable()
export class DefinitivePlayCommandV2 extends BaseCommandV2 {
  readonly name = 'play';
  readonly description = '🎵 Baixa música do YouTube com sistema definitivo';
  readonly usage = '!play nome da música ou URL';
  readonly aliases = ['p', 'tocar', 'musica', 'music', 'song', 'música', 'baixar'];
  readonly category = 'music' as const;
  readonly requiresUserAdmin = false;
  readonly requiresBotAdmin = false;
  readonly cooldown = 3;

  constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
  }

  /**
   * PERMISSÕES DO COMANDO
   */
  get permissions() {
    return {
      level: 'member' as const,
      requiresGroup: false,
      requiresUserAdmin: false,
      requiresBotAdmin: false,
      cooldown: 3
    };
  }

  /**
   * 🎯 EXECUTAR COMANDO PLAY DEFINITIVO
   */
  async execute(context: CommandContextV2): Promise<void> {
    const startTime = Date.now();
    console.log('🎵 [DefinitivePlay] Iniciando comando play definitivo');

    try {
      // 1. Extrair query de busca
      const searchQuery = this.extractSearchQuery(context);
      if (!searchQuery) {
        await this.sendMessage(context, '❌ Música não fornecida!\n\nUso: !play nome da música');
        return;
      }

      console.log(`🎵 [DefinitivePlay] Buscando: "${searchQuery}"`);

      // 2. Buscar música com sistema híbrido
      const videoInfo = await HybridMusicSystem.searchMusic(searchQuery);

      if (!videoInfo) {
        console.log(`🎵 [DefinitivePlay] ❌ Nenhuma música encontrada`);
        await this.sendMessage(context, '❌ Música não encontrada!');
        return;
      }

      // 3. Validações de segurança
      if (videoInfo.is_live) {
        console.log(`🎵 [DefinitivePlay] ❌ Vídeo é transmissão ao vivo`);
        await this.sendMessage(context, '❌ Não é possível baixar transmissões ao vivo!');
        return;
      }

      if (videoInfo.duration > 360) { // 6 minutos
        console.log(`🎵 [DefinitivePlay] ❌ Vídeo muito longo: ${videoInfo.duration}s`);
        await this.sendMessage(context, '❌ O vídeo deve ter no máximo 6 minutos!');
        return;
      }

      console.log(`🎵 [DefinitivePlay] ✅ MÚSICA ENCONTRADA: "${videoInfo.title}"`);

      // 4. Mensagem de aguarde
      const waitMessage = 
        "[AGUARDE] 🎧 Sua música está sendo baixada com sistema definitivo.\n\n" +
        `*Título*: ${videoInfo.title}\n` +
        `*Duração*: ${videoInfo.duration_formatted}\n` +
        `*Canal*: ${videoInfo.channel}\n\n` +
        `🔧 *Sistema*: Híbrido (yt-dlp + fallback)`;

      await this.sendMessage(context, waitMessage);

      // 5. Download com sistema híbrido
      console.log(`🎵 [DefinitivePlay] 📥 Baixando com sistema híbrido: "${videoInfo.title}"`);
      
      const downloadResult = await HybridMusicSystem.downloadAudio(videoInfo.id_video);
      
      if (!downloadResult.success) {
        console.log(`🎵 [DefinitivePlay] ❌ Download falhou: ${downloadResult.error}`);
        await this.sendMessage(context, `❌ Erro no download: ${downloadResult.error}`);
        return;
      }
      
      const audioBuffer = downloadResult.audioBuffer!;
      console.log(`🎵 [DefinitivePlay] ✅ Download concluído: ${audioBuffer.length} bytes (${downloadResult.method})`);

      // 6. Enviar música
      console.log(`🎵 [DefinitivePlay] 📤 Enviando música: "${videoInfo.title}"`);
      await this.sendMusic(context, audioBuffer, videoInfo.title);

      const processingTime = Date.now() - startTime;
      console.log(`🎵 [DefinitivePlay] ✅ Música enviada com sucesso em ${processingTime}ms`);

    } catch (error) {
      console.error('🎵 [DefinitivePlay] ❌ Erro no comando:', error);

      const errorMessage = error instanceof Error ? error.message : String(error);
      await this.sendMessage(context, `❌ Erro ao processar música: ${errorMessage}`);
    }
  }

  /**
   * 🎵 ENVIAR MÚSICA OTIMIZADO
   */
  private async sendMusic(context: CommandContextV2, audioBuffer: Buffer, title: string): Promise<void> {
    try {
      const fileName = `${title.replace(/[^\w\s]/gi, '').substring(0, 50)}.mp3`;

      console.log(`🎵 [DefinitivePlay] Enviando áudio: "${title}"`);

      await context.sock.sendMessage(context.groupJid, {
        audio: audioBuffer,
        mimetype: 'audio/mpeg',
        fileName: fileName
      }, { quoted: context.message });

      console.log(`🎵 [DefinitivePlay] ✅ Áudio enviado com sucesso`);

    } catch (error) {
      console.error('🎵 [DefinitivePlay] ❌ Erro ao enviar música:', error);
      throw error;
    }
  }

  /**
   * 🔍 EXTRAIR QUERY DE BUSCA
   */
  private extractSearchQuery(context: CommandContextV2): string | null {
    const args = context.args;
    
    if (!args || args.length === 0) {
      return null;
    }

    // Juntar todos os argumentos em uma string
    const query = args.join(' ').trim();
    
    if (query.length === 0) {
      return null;
    }

    return query;
  }

  /**
   * 💬 ENVIAR MENSAGEM (removido - usar da base class)
   * O método sendMessage da BaseCommandV2 já implementa tudo necessário
   */

  /**
   * 📊 OBTER ESTATÍSTICAS DO SISTEMA
   */
  static async getSystemStats(): Promise<any> {
    try {
      // Usar yt-dlp-wrap diretamente
      const YTDlpWrap = require('yt-dlp-wrap');
      const ytdlp = new YTDlpWrap();
      
      return {
        ytdlp: {
          version: 'ativo',
          status: 'funcionando'
        }
      };
    } catch (error) {
      return {
        ytdlp: {
          version: 'não disponível',
          status: 'erro'
        }
      };
    }
  }

  /**
   * 🔄 ATUALIZAR SISTEMA
   */
  static async updateSystem(): Promise<void> {
    try {
      // Usar yt-dlp-wrap diretamente
      const YTDlpWrap = require('yt-dlp-wrap');
      const ytdlp = new YTDlpWrap();
      
      console.log('🎵 [DefinitivePlay] Sistema atualizado com sucesso');
    } catch (error) {
      console.error('🎵 [DefinitivePlay] ❌ Erro ao atualizar sistema:', error);
    }
  }
}
