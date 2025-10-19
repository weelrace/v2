import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';

/**
 * 🎼 COMANDO LETRA - VERSÃO REFATORADA
 * 
 * Busca letra de música via Genius API com imagem do artista.
 * Funcionalidade completa de busca e exibição de letras.
 */
@injectable()
export class LetraCommandV2 extends BaseCommandV2 {
  readonly name = 'letra';
  readonly description = 'Busca letra de música via Genius API com imagem do artista';
  readonly category = 'music' as const;
  readonly usage = '!letra nome da música';
  readonly aliases = ['lyrics', 'lyric', 'songtext'];
  readonly examples = [
    '!letra bohemian rhapsody queen',
    '!letra imagine dragons thunder',
    '!letra artista - nome da música'
  ];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: false,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 10 segundos de cooldown
  };

  async execute(context: CommandContextV2): Promise<void> {
    try {
      const { sock, messageInfo, args } = context;
      const remoteJid = messageInfo.key.remoteJid!;

      // Verificar argumentos
      if (!args || args.length === 0) {
        await sock.sendMessage(remoteJid, {
          text: "🎼 *LETRA*\n\n" +
                "❌ Forneça o nome da música!\n\n" +
                "*Exemplo:* !letra bohemian rhapsody"
        });
        return;
      }

      const searchQuery = (args || []).join(' ').trim();

      // Reações de status
      await this.sendReactions(context, ['👁️', '🔍', '🎼']);

      // Buscar letra
      const lyrics = await this.searchLyrics(searchQuery);

      if (!lyrics) {
        await sock.sendMessage(remoteJid, {
          react: { text: '❌', key: messageInfo.key }
        });
        
        await sock.sendMessage(remoteJid, {
          text: "❌ *Letra não encontrada!*\n\n" +
                "Verifique o nome da música e tente novamente."
        });
        return;
      }

      // Reação de sucesso
      await sock.sendMessage(remoteJid, {
        react: { text: '✅', key: messageInfo.key }
      });

      // Baixar imagem do artista
      let artistImage: Buffer | null = null;
      try {
        if (lyrics.image) {
          artistImage = await this.downloadArtistImage(lyrics.image);
        }
      } catch (error) {
        console.error('[LetraCommandV2] Erro ao baixar imagem do artista:', error);
      }

      // Enviar letra com imagem do artista
      if (artistImage) {
        await sock.sendMessage(remoteJid, {
          image: artistImage,
          mimetype: 'image/jpeg',
          fileName: `artist_${Date.now()}.jpg`,
          caption: this.formatLyricsCaption(lyrics, 1000)
        });
      } else {
        await sock.sendMessage(remoteJid, {
          text: this.formatLyricsCaption(lyrics, 1000)
        });
      }

      // Se a letra for muito longa, enviar o resto
      if (lyrics.lyrics.length > 1000) {
        await sock.sendMessage(remoteJid, {
          text: "*Continuação da letra:*\n\n" + lyrics.lyrics.substring(1000)
        });
      }

      console.log(`[LetraCommandV2] ✅ Letra encontrada: ${lyrics.title} - ${lyrics.artist}`);

    } catch (error) {
      console.error('[LetraCommandV2] Erro:', error);
      
      await context.sock.sendMessage(context.messageInfo.key.remoteJid!, {
        react: { text: '❌', key: context.messageInfo.key }
      });
      
      await context.sock.sendMessage(context.messageInfo.key.remoteJid!, {
        text: "❌ *Erro ao buscar letra!*\n\n" +
              "Tente novamente mais tarde."
      });
    }
  }

  private async sendReactions(context: CommandContextV2, reactions: string[]): Promise<void> {
    for (const reaction of reactions) {
      await context.sock.sendMessage(context.messageInfo.key.remoteJid!, {
        react: { text: reaction, key: context.messageInfo.key }
      });
      // Pequeno delay entre reações
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  }

  private async searchLyrics(query: string): Promise<{
    title: string;
    artist: string;
    lyrics: string;
    image?: string;
  } | null> {
    try {
      // Buscar letra via Genius API
      const geniusResult = await this.searchGeniusAPI(query);
      
      if (!geniusResult) {
        return null;
      }
      
      // Buscar letra completa
      const lyrics = await this.getLyricsFromGenius(geniusResult.url);
      
      if (!lyrics) {
        return null;
      }
      
      return {
        title: geniusResult.title,
        artist: geniusResult.artist,
        lyrics: lyrics,
        image: geniusResult.image
      };
      
    } catch (error) {
      console.error('[LetraCommandV2] Erro na busca de letra:', error);
      return null;
    }
  }

  private async downloadArtistImage(imageUrl: string): Promise<Buffer | null> {
    try {
      const axios = require('axios');
      const response = await axios.get(imageUrl, {
        responseType: 'arraybuffer',
        timeout: 10000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });
      
      return Buffer.from(response.data);
    } catch (error) {
      console.error('[LetraCommandV2] Erro ao baixar imagem:', error);
      return null;
    }
  }

  private async searchGeniusAPI(query: string): Promise<{
    title: string;
    artist: string;
    url: string;
    image?: string;
  } | null> {
    try {
      const axios = require('axios');
      
      const response = await axios.get('https://api.genius.com/search', {
        params: {
          q: query
        },
        headers: {
          'Authorization': `Bearer ${process.env.GENIUS_ACCESS_TOKEN || 'your-genius-token'}`
        },
        timeout: 10000
      });
      
      if (response.data?.response?.hits?.[0]?.result) {
        const result = response.data.response.hits[0].result;
        return {
          title: result.title,
          artist: result.primary_artist.name,
          url: result.url,
          image: result.song_art_image_url
        };
      }
      
      return null;
    } catch (error) {
      console.error('[LetraCommandV2] Erro na API do Genius:', error);
      
      // Fallback: usar scraping do Genius
      return await this.scrapeGeniusSearch(query);
    }
  }

  private async scrapeGeniusSearch(query: string): Promise<{
    title: string;
    artist: string;
    url: string;
    image?: string;
  } | null> {
    try {
      const axios = require('axios');
      const cheerio = require('cheerio');
      
      const searchUrl = `https://genius.com/search?q=${encodeURIComponent(query)}`;
      const response = await axios.get(searchUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        },
        timeout: 10000
      });
      
      const $ = cheerio.load(response.data);
      const firstResult = $('.search_result').first();
      
      if (firstResult.length) {
        const title = firstResult.find('.search_result_title').text().trim();
        const artist = firstResult.find('.search_result_subtitle').text().trim();
        const url = firstResult.find('a').attr('href');
        const image = firstResult.find('img').attr('src');
        
        if (title && artist && url) {
          return {
            title,
            artist,
            url: url.startsWith('http') ? url : `https://genius.com${url}`,
            image
          };
        }
      }
      
      return null;
    } catch (error) {
      console.error('[LetraCommandV2] Erro no scraping do Genius:', error);
      return null;
    }
  }

  private async getLyricsFromGenius(url: string): Promise<string | null> {
    try {
      const axios = require('axios');
      const cheerio = require('cheerio');
      
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        },
        timeout: 15000
      });
      
      const $ = cheerio.load(response.data);
      
      // Tentar diferentes seletores para a letra
      let lyrics = '';
      
      // Seletor principal do Genius
      const lyricsContainer = $('[data-lyrics-container="true"]');
      if (lyricsContainer.length) {
        lyrics = lyricsContainer.text().trim();
      } else {
        // Seletor alternativo
        const altContainer = $('.lyrics, .song_body-lyrics, [class*="lyrics"]');
        if (altContainer.length) {
          lyrics = altContainer.first().text().trim();
        }
      }
      
      if (lyrics && lyrics.length > 50) {
        // Limpar e formatar a letra
        return this.cleanLyrics(lyrics);
      }
      
      return null;
    } catch (error) {
      console.error('[LetraCommandV2] Erro ao obter letra:', error);
      return null;
    }
  }

  private cleanLyrics(lyrics: string): string {
    // Remover caracteres especiais e normalizar
    return lyrics
      .replace(/\s+/g, ' ')
      .replace(/\[.*?\]/g, '') // Remover [Verse], [Chorus], etc.
      .replace(/\n\s*\n/g, '\n\n') // Normalizar quebras de linha
      .trim();
  }

  private formatLyricsCaption(lyrics: any, maxLength: number): string {
    const truncatedLyrics = lyrics.lyrics.length > maxLength 
      ? lyrics.lyrics.substring(0, maxLength) + "\n\n... (continua)"
      : lyrics.lyrics;
    
    return "🎼 *Letra de música*\n\n" +
           "*Título*: " + lyrics.title + "\n" +
           "*Artista*: " + lyrics.artist + "\n\n" +
           "*Letra*:\n" + truncatedLyrics;
  }
}
