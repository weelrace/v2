import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';

/**
 * 🎧 COMANDO OUVIR - VERSÃO REFATORADA
 * 
 * Reproduz música a partir de link ou busca.
 * Integração com YouTube e Spotify para reprodução.
 */
@injectable()
export class OuvirCommandV2 extends BaseCommandV2 {
  readonly name = 'ouvir';
  readonly description = 'Reproduz música a partir de link ou busca no YouTube/Spotify';
  readonly category = 'music' as const;
  readonly usage = '!ouvir [link ou nome da música]';
  readonly aliases = ['music', 'song'];
  readonly examples = [
    '!ouvir bohemian rhapsody queen',
    '!ouvir https://youtube.com/watch?v=...',
    '!ouvir https://open.spotify.com/track/...'
  ];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: false,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 5 segundos de cooldown
  };

  async execute(context: CommandContextV2): Promise<void> {
    try {
      const { sock, messageInfo, args } = context;
      const remoteJid = messageInfo.key.remoteJid!;

      // Verificar se música está habilitada no grupo
      if (context.isGroup && context.groupId) {
        try {
          const { GroupUnified, GroupV2 } = await import('@/database/models/v2');
          // ✅ NOVO: Buscar primeiro em groups_unified (sistema principal)
          let grupo = await GroupUnified.findOne({ groupId: context.groupId });
          
          if (!grupo) {
            // Fallback: buscar em groups_v2
            grupo = await GroupV2.findOne({ groupId: context.groupId });
          }
          
          if (grupo && grupo.settings && grupo.settings.musicEnabled === false) {
            await sock.sendMessage(remoteJid, {
              text: "🎵 *COMANDO DE MÚSICA DESABILITADO*\n\n" +
                    "❌ O comando de música está desabilitado neste grupo.\n" +
                    "🔧 Peça a um administrador para ativar usando:\n" +
                    "• !configurar música on\n" +
                    "• Ou contate o dono do bot"
            });
            return;
          }
        } catch (error) {
          console.log('⚠️ [OuvirCommand] Erro ao verificar configuração de música, continuando...');
        }
      }

      // Verificar argumentos
      if (!args || args.length === 0) {
        await sock.sendMessage(remoteJid, {
          text: this.getHelpMessage()
        });
        return;
      }

      const query = (args || []).join(' ').trim();

      // 🎯 SISTEMA DE REAÇÕES INTELIGENTE - COMANDO OUVIR
      await this.sendIntelligentReactions(context, 'searching');

      // Determinar tipo de busca
      const isUrl = this.isUrl(query);
      let musicInfo;

      if (isUrl) {
        // Buscar por URL
        musicInfo = await this.getMusicFromUrl(query);
      } else {
        // Buscar por nome
        musicInfo = await this.searchMusic(query);
      }

      if (!musicInfo) {
        await this.sendIntelligentReactions(context, 'not_found');
        
        await sock.sendMessage(remoteJid, {
          text: "❌ *Música não encontrada!*\n\n" +
                "Não foi possível encontrar a música solicitada.\n\n" +
                "*Possíveis causas:*\n" +
                "• Nome da música incorreto\n" +
                "• Link inválido ou privado\n" +
                "• Música não disponível na região\n\n" +
                "💡 *Sugestões:*\n" +
                "• Verifique a ortografia\n" +
                "• Tente usar o nome completo do artista\n" +
                "• Use links públicos do YouTube ou Spotify"
        });
        return;
      }

      // Reação de sucesso
      await this.sendIntelligentReactions(context, 'found');

      // Enviar resultado
      await this.sendMusicInfo(context, musicInfo);

      console.log(`[OuvirCommandV2] ✅ Música encontrada: ${musicInfo.title} - ${musicInfo.artist}`);

    } catch (error) {
      console.error('[OuvirCommandV2] Erro:', error);
      
      await context.sock.sendMessage(context.messageInfo.key.remoteJid!, {
        react: { text: '❌', key: context.messageInfo.key }
      });
      
      await context.sock.sendMessage(context.messageInfo.key.remoteJid!, {
        text: "❌ *Erro ao buscar música!*\n\n" +
              "Ocorreu um erro interno durante a busca.\n\n" +
              "Tente novamente mais tarde.\n\n" +
              "🔧 Se o problema persistir, chama o meu criador: +55 21 6723-3931"
      });
    }
  }

  /**
   * 🎯 SISTEMA DE REAÇÕES INTELIGENTE PARA COMANDO OUVIR
   * 
   * Envia sequências de reações baseadas no contexto da operação,
   * proporcionando feedback visual mais expressivo para reprodução de música.
   */
  private async sendIntelligentReactions(context: CommandContextV2, phase: string): Promise<void> {
    const reactions: { [key: string]: string[] } = {
      // 🔍 Fase de busca
      'searching': ['👁️', '🎧', '🔍', '🎵'],
      
      // ❌ Não encontrado
      'not_found': ['❌', '🔍', '🤔'],
      
      // ✅ Encontrado
      'found': ['✅', '🎉', '🎧'],
      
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
        const delay = phase === 'searching' ? 600 : 500;
        await new Promise(resolve => setTimeout(resolve, delay));
      } catch (error) {
        console.error('❌ [OuvirCommandV2] Erro ao enviar reação:', error);
      }
    }
  }

  private isUrl(text: string): boolean {
    try {
      new URL(text);
      return true;
    } catch {
      return false;
    }
  }

  private async getMusicFromUrl(url: string): Promise<{
    title: string;
    artist: string;
    duration?: number;
    thumbnail?: string;
    source: string;
    url: string;
  } | null> {
    try {
      if (url.includes('youtube.com') || url.includes('youtu.be')) {
        return await this.getYouTubeInfo(url);
      } else if (url.includes('spotify.com')) {
        return await this.getSpotifyInfo(url);
      } else {
        return null;
      }
    } catch (error) {
      console.error('[OuvirCommandV2] Erro ao processar URL:', error);
      return null;
    }
  }

  private async searchMusic(query: string): Promise<{
    title: string;
    artist: string;
    duration?: number;
    thumbnail?: string;
    source: string;
    url: string;
  } | null> {
    try {
      // Buscar no YouTube primeiro
      const youtubeResult = await this.searchYouTube(query);
      if (youtubeResult) {
        return youtubeResult;
      }
      
      // Fallback: buscar no Spotify
      const spotifyResult = await this.searchSpotify(query);
      if (spotifyResult) {
        return spotifyResult;
      }
      
      return null;
    } catch (error) {
      console.error('[OuvirCommandV2] Erro na busca:', error);
      return null;
    }
  }

  private async sendMusicInfo(context: CommandContextV2, musicInfo: any): Promise<void> {
    const { sock, messageInfo } = context;
    const remoteJid = messageInfo.key.remoteJid!;

    let resultMessage = "🎧 *MÚSICA ENCONTRADA!*\n\n";
    
    resultMessage += `🎶 *Título:* ${musicInfo.title}\n`;
    resultMessage += `👤 *Artista:* ${musicInfo.artist}\n`;
    resultMessage += `📺 *Fonte:* ${musicInfo.source}\n`;
    
    if (musicInfo.duration) {
      const minutes = Math.floor(musicInfo.duration / 60);
      const seconds = musicInfo.duration % 60;
      resultMessage += `⏱️ *Duração:* ${minutes}:${seconds.toString().padStart(2, '0')}\n`;
    }
    
    resultMessage += `\n🔗 *Link:* [Ouvir aqui](${musicInfo.url})\n\n`;
    
    // Adicionar informações específicas da fonte
    if (musicInfo.source === 'YouTube') {
      resultMessage += "📺 *YouTube:*\n";
      resultMessage += "• Qualidade HD disponível\n";
      resultMessage += "• Legendas automáticas\n";
      resultMessage += "• Controle de velocidade\n\n";
    } else if (musicInfo.source === 'Spotify') {
      resultMessage += "🎵 *Spotify:*\n";
      resultMessage += "• Qualidade premium\n";
      resultMessage += "• Sem anúncios\n";
      resultMessage += "• Sincronização entre dispositivos\n\n";
    }
    
    resultMessage += "✅ *Pronto para ouvir!*\n\n";
    resultMessage += "💡 *Dica:* Use o comando !letra para ver a letra da música!";

    await sock.sendMessage(remoteJid, { text: resultMessage });
  }

  private getHelpMessage(): string {
    return "🎧 *COMANDO OUVIR (!ouvir)*\n\n" +
           "❌ Você precisa fornecer um link ou nome da música!\n\n" +
           "*Como usar:*\n" +
           "• !ouvir bohemian rhapsody queen\n" +
           "• !ouvir https://youtube.com/watch?v=...\n" +
           "• !ouvir https://open.spotify.com/track/...\n\n" +
           "*Funcionalidades:*\n" +
           "• Busca no YouTube e Spotify\n" +
           "• Reprodução de links diretos\n" +
           "• Informações detalhadas da música\n" +
           "• Qualidade otimizada\n\n" +
           "*Fontes suportadas:*\n" +
           "• YouTube (vídeos e playlists)\n" +
           "• Spotify (músicas e álbuns)\n" +
           "• Busca por nome e artista\n\n" +
           "💡 *Dica:* Use links públicos para melhor compatibilidade!";
  }

  private async getYouTubeInfo(url: string): Promise<{
    title: string;
    artist: string;
    duration?: number;
    thumbnail?: string;
    source: string;
    url: string;
  } | null> {
    try {
      const ytSearch = require('yt-search');
      
      // Extrair ID do vídeo
      const videoId = this.extractYouTubeId(url);
      if (!videoId) {
        return null;
      }
      
      const video = await ytSearch({ videoId });
      
      if (video) {
        return {
          title: video.title,
          artist: video.author.name,
          duration: video.duration?.seconds,
          thumbnail: video.thumbnail,
          source: 'YouTube',
          url: video.url
        };
      }
      
      return null;
    } catch (error) {
      console.error('[OuvirCommandV2] Erro ao obter info do YouTube:', error);
      return null;
    }
  }

  private async getSpotifyInfo(url: string): Promise<{
    title: string;
    artist: string;
    duration?: number;
    thumbnail?: string;
    source: string;
    url: string;
  } | null> {
    try {
      const axios = require('axios');
      
      // Extrair ID da track do Spotify
      const trackId = this.extractSpotifyId(url);
      if (!trackId) {
        return null;
      }
      
      const response = await axios.get(`https://api.spotify.com/v1/tracks/${trackId}`, {
        headers: {
          'Authorization': `Bearer ${process.env.SPOTIFY_ACCESS_TOKEN || 'your-token'}`
        },
        timeout: 10000
      });
      
      if (response.data) {
        const track = response.data;
        return {
          title: track.name,
          artist: track.artists.map((a: any) => a.name).join(', '),
          duration: Math.floor(track.duration_ms / 1000),
          thumbnail: track.album?.images?.[0]?.url,
          source: 'Spotify',
          url: track.external_urls?.spotify || url
        };
      }
      
      return null;
    } catch (error) {
      console.error('[OuvirCommandV2] Erro ao obter info do Spotify:', error);
      return null;
    }
  }

  private async searchYouTube(query: string): Promise<{
    title: string;
    artist: string;
    duration?: number;
    thumbnail?: string;
    source: string;
    url: string;
  } | null> {
    try {
      const ytSearch = require('yt-search');
      
      const results = await ytSearch(query);
      
      if (results?.videos?.[0]) {
        const video = results.videos[0];
        return {
          title: video.title,
          artist: video.author.name,
          duration: video.duration?.seconds,
          thumbnail: video.thumbnail,
          source: 'YouTube',
          url: video.url
        };
      }
      
      return null;
    } catch (error) {
      console.error('[OuvirCommandV2] Erro na busca do YouTube:', error);
      return null;
    }
  }

  private async searchSpotify(query: string): Promise<{
    title: string;
    artist: string;
    duration?: number;
    thumbnail?: string;
    source: string;
    url: string;
  } | null> {
    try {
      const axios = require('axios');
      
      const searchQuery = encodeURIComponent(query);
      const response = await axios.get(`https://api.spotify.com/v1/search?q=${searchQuery}&type=track&limit=1`, {
        headers: {
          'Authorization': `Bearer ${process.env.SPOTIFY_ACCESS_TOKEN || 'your-token'}`
        },
        timeout: 10000
      });
      
      if (response.data?.tracks?.items?.[0]) {
        const track = response.data.tracks.items[0];
        return {
          title: track.name,
          artist: track.artists.map((a: any) => a.name).join(', '),
          duration: Math.floor(track.duration_ms / 1000),
          thumbnail: track.album?.images?.[0]?.url,
          source: 'Spotify',
          url: track.external_urls?.spotify
        };
      }
      
      return null;
    } catch (error) {
      console.error('[OuvirCommandV2] Erro na busca do Spotify:', error);
      return null;
    }
  }

  private extractYouTubeId(url: string): string | null {
    const regex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
    const match = url.match(regex);
    return match ? match[1] : null;
  }

  private extractSpotifyId(url: string): string | null {
    const regex = /spotify\.com\/track\/([a-zA-Z0-9]+)/;
    const match = url.match(regex);
    return match ? match[1] : null;
  }
}
