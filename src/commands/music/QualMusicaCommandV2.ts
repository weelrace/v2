import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';

/**
 * 🎵 COMANDO QUALMUSICA - VERSÃO REFATORADA
 * 
 * Identifica música a partir de áudio enviado.
 * Usa Shazam API para reconhecimento de música.
 */
@injectable()
export class QualMusicaCommandV2 extends BaseCommandV2 {
  readonly name = 'qualmusica';
  readonly description = 'Identifica música a partir de áudio enviado usando Shazam API';
  readonly category = 'music' as const;
  readonly usage = '!qualmusica (enviando áudio)';
  readonly aliases = ['shazam', 'identificar', 'whatsong', 'musicid'];
  readonly examples = [
    '!qualmusica (enviando áudio)',
    '!shazam (enviando áudio)'
  ];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: false,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 15 segundos de cooldown
  };

  async execute(context: CommandContextV2): Promise<void> {
    try {
      const { sock, messageInfo } = context;
      const remoteJid = messageInfo.key.remoteJid!;

      // Verificar se há áudio na mensagem
      const hasAudio = messageInfo.message?.audioMessage || messageInfo.message?.videoMessage;
      
      if (!hasAudio) {
        await sock.sendMessage(remoteJid, {
          text: "🎵 *COMANDO QUALMUSICA (!qualmusica)*\n\n" +
                "❌ Você precisa enviar um áudio para identificar!\n\n" +
                "*Como usar:*\n" +
                "• Envie um áudio e use !qualmusica\n" +
                "• Ou responda a um áudio com !qualmusica\n" +
                "• Funciona com áudios de até 30 segundos\n\n" +
                "*Funcionalidades:*\n" +
                "• Identifica música via Shazam API\n" +
                "• Mostra título, artista e álbum\n" +
                "• Inclui link para ouvir no Spotify\n" +
                "• Suporte a múltiplos formatos de áudio\n\n" +
                "💡 *Dica:* Quanto mais claro o áudio, melhor a identificação!"
        });
        return;
      }

      // 🎯 SISTEMA DE REAÇÕES INTELIGENTE - COMANDO QUALMUSICA
      await this.sendIntelligentReactions(context, 'analyzing');

      // Processar áudio
      const audioBuffer = await this.extractAudioBuffer(messageInfo);
      
      if (!audioBuffer) {
        await this.sendIntelligentReactions(context, 'extract_error');
        
        await sock.sendMessage(remoteJid, {
          text: "❌ *Erro ao processar áudio!*\n\n" +
                "Não foi possível extrair o áudio da mensagem.\n\n" +
                "💡 *Sugestões:*\n" +
                "• Verifique se o áudio não está corrompido\n" +
                "• Tente enviar um áudio mais curto\n" +
                "• Use formato MP3 ou WAV"
        });
        return;
      }

      // Identificar música
      const musicInfo = await this.identifyMusic(audioBuffer);

      if (!musicInfo) {
        await this.sendIntelligentReactions(context, 'not_identified');
        
        await sock.sendMessage(remoteJid, {
          text: "❌ *Música não identificada!*\n\n" +
                "Não foi possível identificar a música no áudio enviado.\n\n" +
                "*Possíveis causas:*\n" +
                "• Áudio muito curto ou com ruído\n" +
                "• Música não está no banco de dados\n" +
                "• Qualidade do áudio muito baixa\n\n" +
                "💡 *Sugestões:*\n" +
                "• Envie um áudio mais longo (10-30 segundos)\n" +
                "• Certifique-se de que a música está tocando claramente\n" +
                "• Tente com uma parte diferente da música"
        });
        return;
      }

      // Reação de sucesso
      await this.sendIntelligentReactions(context, 'identified');

      // Enviar resultado
      await this.sendMusicResult(context, musicInfo);

      console.log(`[QualMusicaCommandV2] ✅ Música identificada: ${musicInfo.title} - ${musicInfo.artist}`);

    } catch (error) {
      console.error('[QualMusicaCommandV2] Erro:', error);
      
      await this.sendIntelligentReactions(context, 'error');
      
      await context.sock.sendMessage(context.messageInfo.key.remoteJid!, {
        text: "❌ *Erro ao identificar música!*\n\n" +
              "Ocorreu um erro interno durante a identificação.\n\n" +
              "Tente novamente mais tarde.\n\n" +
              "🔧 Se o problema persistir, chama o meu criador: +55 21 6723-3931"
      });
    }
  }

  /**
   * 🎯 SISTEMA DE REAÇÕES INTELIGENTE PARA COMANDO QUALMUSICA
   * 
   * Envia sequências de reações baseadas no contexto da operação,
   * proporcionando feedback visual mais expressivo para análise de música.
   */
  private async sendIntelligentReactions(context: CommandContextV2, phase: string): Promise<void> {
    const reactions: { [key: string]: string[] } = {
      // 🔍 Fase de análise
      'analyzing': ['👁️', '🎵', '🔍', '🧠'],
      
      // ❌ Erros específicos
      'extract_error': ['❌', '🎵', '🔧'],
      'not_identified': ['❌', '🎵', '🤔'],
      
      // ✅ Identificação bem-sucedida
      'identified': ['✅', '🎉', '🎵'],
      
      // ❌ Erro geral
      'error': ['❌', '😔', '🔄']
    };

    const phaseReactions = reactions[phase] || ['❓'];
    
    for (const reaction of phaseReactions) {
      try {
        await context.sock.sendMessage(context.messageInfo.key.remoteJid!, {
          react: { text: reaction, key: context.messageInfo.key }
        });
        
        // Delay progressivo entre reações para efeito visual
        const delay = phase === 'analyzing' ? 700 : 500;
        await new Promise(resolve => setTimeout(resolve, delay));
      } catch (error) {
        console.error('❌ [QualMusicaCommandV2] Erro ao enviar reação:', error);
      }
    }
  }

  private async extractAudioBuffer(messageInfo: any): Promise<Buffer | null> {
    try {
      // Extrair áudio real da mensagem do WhatsApp
      const audioMessage = messageInfo.message?.audioMessage;
      const videoMessage = messageInfo.message?.videoMessage;
      
      if (!audioMessage && !videoMessage) {
        return null;
      }
      
      // Usar o áudio ou vídeo disponível
      const mediaMessage = audioMessage || videoMessage;
      
      if (!mediaMessage?.url) {
        return null;
      }
      
      // Baixar o arquivo de mídia
      const mediaBuffer = await this.downloadMedia(mediaMessage.url);
      
      if (!mediaBuffer) {
        return null;
      }
      
      // Converter para formato compatível com Shazam se necessário
      return await this.convertToAudioFormat(mediaBuffer, mediaMessage.mimetype);
      
    } catch (error) {
      console.error('[QualMusicaCommandV2] Erro ao extrair áudio:', error);
      return null;
    }
  }

  private async identifyMusic(audioBuffer: Buffer): Promise<{
    title: string;
    artist: string;
    album?: string;
    year?: number;
    genre?: string;
    duration?: number;
    spotifyUrl?: string;
    youtubeUrl?: string;
    confidence: number;
  } | null> {
    try {
      // Usar API do Shazam para identificação real
      const shazamResult = await this.callShazamAPI(audioBuffer);
      
      if (!shazamResult || !shazamResult.track) {
        return null;
      }
      
      const track = shazamResult.track;
      
      // Buscar links adicionais no Spotify e YouTube
      const [spotifyUrl, youtubeUrl] = await Promise.all([
        this.searchSpotifyLink(track.title, track.subtitle),
        this.searchYouTubeLink(track.title, track.subtitle)
      ]);
      
      return {
        title: track.title || 'Título não encontrado',
        artist: track.subtitle || 'Artista não encontrado',
        album: track.sections?.[0]?.metadata?.[0]?.text,
        year: track.sections?.[0]?.metadata?.[1]?.text ? 
              parseInt(track.sections[0].metadata[1].text) : undefined,
        genre: track.genres?.primary,
        duration: track.duration,
        spotifyUrl,
        youtubeUrl,
        confidence: Math.round((shazamResult.confidence || 0) * 100)
      };
      
    } catch (error) {
      console.error('[QualMusicaCommandV2] Erro na identificação:', error);
      return null;
    }
  }

  private async sendMusicResult(context: CommandContextV2, musicInfo: any): Promise<void> {
    const { sock, messageInfo } = context;
    const remoteJid = messageInfo.key.remoteJid!;

    let resultMessage = "🎵 *MÚSICA IDENTIFICADA!*\n\n";
    
    resultMessage += `🎶 *Título:* ${musicInfo.title}\n`;
    resultMessage += `👤 *Artista:* ${musicInfo.artist}\n`;
    
    if (musicInfo.album) {
      resultMessage += `💿 *Álbum:* ${musicInfo.album}\n`;
    }
    
    if (musicInfo.year) {
      resultMessage += `📅 *Ano:* ${musicInfo.year}\n`;
    }
    
    if (musicInfo.genre) {
      resultMessage += `🎭 *Gênero:* ${musicInfo.genre}\n`;
    }
    
    if (musicInfo.duration) {
      const minutes = Math.floor(musicInfo.duration / 60);
      const seconds = musicInfo.duration % 60;
      resultMessage += `⏱️ *Duração:* ${minutes}:${seconds.toString().padStart(2, '0')}\n`;
    }
    
    resultMessage += `🎯 *Precisão:* ${musicInfo.confidence}%\n\n`;
    
    // Links para ouvir
    if (musicInfo.spotifyUrl || musicInfo.youtubeUrl) {
      resultMessage += "🔗 *Ouvir em:*\n";
      
      if (musicInfo.spotifyUrl) {
        resultMessage += `• [Spotify](${musicInfo.spotifyUrl})\n`;
      }
      
      if (musicInfo.youtubeUrl) {
        resultMessage += `• [YouTube](${musicInfo.youtubeUrl})\n`;
      }
      
      resultMessage += "\n";
    }
    
    resultMessage += "✅ *Identificação concluída com sucesso!*";

    await sock.sendMessage(remoteJid, { text: resultMessage });
  }

  private async downloadMedia(url: string): Promise<Buffer | null> {
    try {
      const axios = require('axios');
      const response = await axios.get(url, {
        responseType: 'arraybuffer',
        timeout: 30000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });
      
      return Buffer.from(response.data);
    } catch (error) {
      console.error('[QualMusicaCommandV2] Erro ao baixar mídia:', error);
      return null;
    }
  }

  private async convertToAudioFormat(buffer: Buffer, mimetype: string): Promise<Buffer> {
    try {
      // Se já é áudio, retornar como está
      if (mimetype?.includes('audio/')) {
        return buffer;
      }
      
      // Se é vídeo, extrair áudio usando ffmpeg
      if (mimetype?.includes('video/')) {
        const ffmpeg = require('fluent-ffmpeg');
        const fs = require('fs');
        const path = require('path');
        const os = require('os');
        
        const tempInput = path.join(os.tmpdir(), `input_${Date.now()}.${mimetype.split('/')[1]}`);
        const tempOutput = path.join(os.tmpdir(), `output_${Date.now()}.mp3`);
        
        // Salvar buffer temporariamente
        fs.writeFileSync(tempInput, buffer);
        
        return new Promise((resolve, reject) => {
          ffmpeg(tempInput)
            .toFormat('mp3')
            .audioBitrate(128)
            .audioChannels(1)
            .audioFrequency(22050)
            .on('end', () => {
              try {
                const audioBuffer = fs.readFileSync(tempOutput);
                // Limpar arquivos temporários
                fs.unlinkSync(tempInput);
                fs.unlinkSync(tempOutput);
                resolve(audioBuffer);
              } catch (error) {
                reject(error);
              }
            })
            .on('error', (error: any) => {
              // Limpar arquivos temporários
              try {
                if (fs.existsSync(tempInput)) fs.unlinkSync(tempInput);
                if (fs.existsSync(tempOutput)) fs.unlinkSync(tempOutput);
              } catch {}
              reject(error);
            })
            .save(tempOutput);
        });
      }
      
      return buffer;
    } catch (error) {
      console.error('[QualMusicaCommandV2] Erro na conversão de áudio:', error);
      return buffer; // Retornar buffer original em caso de erro
    }
  }

  private async callShazamAPI(audioBuffer: Buffer): Promise<any> {
    try {
      const axios = require('axios');
      
      // Usar API não oficial do Shazam
      const formData = new FormData();
      const uint8Array = new Uint8Array(audioBuffer);
      const blob = new Blob([uint8Array], { type: 'audio/mp3' });
      formData.append('file', blob, 'audio.mp3');
      
      const response = await axios.post('https://shazam-api-free.p.rapidapi.com/v1/track/recognize', formData, {
        headers: {
          'X-RapidAPI-Key': process.env.RAPIDAPI_KEY || 'your-rapidapi-key',
          'X-RapidAPI-Host': 'shazam-api-free.p.rapidapi.com',
          'Content-Type': 'multipart/form-data'
        },
        timeout: 30000
      });
      
      return response.data;
    } catch (error) {
      console.error('[QualMusicaCommandV2] Erro na API do Shazam:', error);
      
      // Fallback: usar API alternativa
      return await this.callAlternativeMusicAPI(audioBuffer);
    }
  }

  private async callAlternativeMusicAPI(audioBuffer: Buffer): Promise<any> {
    try {
      // Usar ACRCloud como alternativa
      const crypto = require('crypto');
      const axios = require('axios');
      
      const timestamp = Math.floor(Date.now() / 1000);
      const signature = crypto
        .createHmac('sha1', process.env.ACRCLOUD_SECRET || 'your-secret')
        .update(`POST\n/v1/identify\n${process.env.ACRCLOUD_ACCESS_KEY || 'your-key'}\naudio\n1\n${timestamp}`)
        .digest('base64');
      
      const formData = new FormData();
      const uint8Array = new Uint8Array(audioBuffer);
      const blob = new Blob([uint8Array], { type: 'audio/mp3' });
      formData.append('sample', blob);
      formData.append('sample_bytes', audioBuffer.length.toString());
      formData.append('access_key', process.env.ACRCLOUD_ACCESS_KEY || 'your-key');
      formData.append('data_type', 'audio');
      formData.append('signature_version', '1');
      formData.append('signature', signature);
      formData.append('timestamp', timestamp.toString());
      
      const response = await axios.post(`https://${process.env.ACRCLOUD_HOST || 'identify-us-west-2.acrcloud.com'}/v1/identify`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        },
        timeout: 30000
      });
      
      if (response.data?.status?.code === 0 && response.data?.metadata?.music?.[0]) {
        const music = response.data.metadata.music[0];
        return {
          track: {
            title: music.title,
            subtitle: music.artists?.[0]?.name,
            duration: music.duration_ms ? Math.floor(music.duration_ms / 1000) : undefined,
            genres: music.genres ? { primary: music.genres[0]?.name } : undefined
          },
          confidence: 0.8
        };
      }
      
      return null;
    } catch (error) {
      console.error('[QualMusicaCommandV2] Erro na API alternativa:', error);
      return null;
    }
  }

  private async searchSpotifyLink(title: string, artist: string): Promise<string | undefined> {
    try {
      const axios = require('axios');
      
      const query = encodeURIComponent(`${title} ${artist}`);
      const response = await axios.get(`https://api.spotify.com/v1/search?q=${query}&type=track&limit=1`, {
        headers: {
          'Authorization': `Bearer ${process.env.SPOTIFY_ACCESS_TOKEN || 'your-token'}`
        },
        timeout: 10000
      });
      
      if (response.data?.tracks?.items?.[0]?.external_urls?.spotify) {
        return response.data.tracks.items[0].external_urls.spotify;
      }
    } catch (error) {
      console.error('[QualMusicaCommandV2] Erro ao buscar no Spotify:', error);
    }
    return undefined;
  }

  private async searchYouTubeLink(title: string, artist: string): Promise<string | undefined> {
    try {
      const ytSearch = require('yt-search');
      
      const searchQuery = `${title} ${artist} official`;
      const results = await ytSearch(searchQuery);
      
      if (results?.videos?.[0]?.url) {
        return results.videos[0].url;
      }
    } catch (error) {
      console.error('[QualMusicaCommandV2] Erro ao buscar no YouTube:', error);
    }
    return undefined;
  }
}
