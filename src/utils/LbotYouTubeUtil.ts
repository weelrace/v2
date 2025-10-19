/**
 * 🎵 UTILITÁRIO YOUTUBE ROBUSTO - Amanda Bot V3.2
 * 
 * Sistema de download do YouTube com múltiplos fallbacks para resolver erro 403
 * Baseado no lbot-whatsapp que funciona + melhorias para alto volume
 * 
 * @author Wellington
 * @version 3.2.2 - ROBUSTO PARA ALTO VOLUME
 * @since 2025-01-15
 */

import ytdl from '@distube/ytdl-core';
import yts from 'yt-search';
import { YTInfo } from '@/interfaces/download.interface';
import axios from 'axios';

/**
 * 🎯 SISTEMA YOUTUBE ROBUSTO COM MÚLTIPLOS FALLBACKS
 * Resolve erro 403 com múltiplas estratégias
 */
export class LbotYouTubeUtil {
  /**
   * 🍪 MÚLTIPLOS AGENTES COM COOKIES ATUALIZADOS
   * Sistema de rotação para evitar bloqueios
   */
  private static readonly YOUTUBE_AGENTS = [
    // Agente 1 - Cookies principais (baseado no lbot)
    ytdl.createAgent([{
      name: 'cookie1', 
      value: 'GPS=1; YSC=CkypMSpfgiI; VISITOR_INFO1_LIVE=4nF8vxPW1gU; VISITOR_PRIVACY_METADATA=CgJCUhIEGgAgZA%3D%3D; PREF=f6=40000000&tz=America.Sao_Paulo;'+
      'SID=g.a000lggw9yBHfdDri-OHg79Bkk2t6L2X7cbwK7jv8BYZZa4Q1hDbH4SZC5IHPqi_QBmSiigPHAACgYKAYgSARASFQHGX2Mi3N21zLYOMAku61_CaeccrxoVAUF8yKo3X97N4REFyHP4du4RIo1b0076;'+
      '__Secure-1PSIDTS=sidts-CjIB3EgAEmNr03Tidygwml9aTrgDf0woi14K6jndMv5Ox5uI22tYDMNEYiaAoEF0KjGYgRAA; __Secure-3PSIDTS=sidts-CjIB3EgAEmNr03Tidygwml9aTrgDf0woi14K6jndMv5Ox5uI22tYDMNEYiaAoEF0KjGYgRAA;'+
      '__Secure-1PSID=g.a000lggw9yBHfdDri-OHg79Bkk2t6L2X7cbwK7jv8BYZZa4Q1hDbYpnHl6jq9y45aoBaqMd96QACgYKAR4SARASFQHGX2MiqFuOgRtuIS_FKmulaCrckxoVAUF8yKpX5r8ISh5S5eQ4eofBuyCg0076;'+
      '__Secure-3PSID=g.a000lggw9yBHfdDri-OHg79Bkk2t6L2X7cbwK7jv8BYZZa4Q1hDb_8Q3teG8nn23ceeF8jiOvwACgYKAY0SARASFQHGX2MiwBtnenbu4CRMpjQza-asfhoVAUF8yKoFXx_Zxl4MvxGnWSSsnv1z0076;'+ 
      'HSID=AWgIQn3iifuaU_eRW; SSID=AR8Jlj2XTnPAmL5kf; APISID=l6PTqM9Dy8G_2E6P/A-sAusHOyG1pQ3T75; SAPISID=OSmwE6VjdFmB1u5-/A2N-7DiRQUreUSpgT; __Secure-1PAPISID=OSmwE6VjdFmB1u5-/A2N-7DiRQUreUSpgT;'+
      '__Secure-3PAPISID=OSmwE6VjdFmB1u5-/A2N-7DiRQUreUSpgT; LOGIN_INFO=AFmmF2swRQIgShGx2tfQkQV4F8lyKnh4mwj54yTOPJqEdI44sDTtsrwCIQD870Le1gTMDFpz7rRHS6Fk0HzraG_SxHw_PdyLjUDXxg:QUQ3MjNmeVpqbVhSQlNCMnFFZXBKQkhCTHJxY1NXOVlYcG50SHNNOGxGZGZ3Z2ZobWwyOW95WGJ2LVplelNaZ0RfbGU3Tm1uYktDdHBnVm9fd3N3T0NncVpTN0ZaNlRoTTVETDJHSjV6QkxUWmdYWGx0eVFYeEFqa0gxUGdBYUJKbG5oQ2pBd3RBb0ROWXBwcFQwYkpBRktEQXlWbmZIbHJB;'+ 
      'SIDCC=AKEyXzXkXTftuhPOtObUSCLHxp1byOAtlesMkptSGp8hyE3d97Dvy2UHd4-2ePWBpzUbQhV6; __Secure-1PSIDCC=AKEyXzXlrhkCIONPS4jCvhmtFb8nAKr8fEFCCFEFqN8BKyrw8tKHFh3-r8EWjrqjAKH9Z9fq0A; __Secure-3PSIDCC=AKEyXzWLIbNbh8dxdyKhTafkyKIbEBwVKGR4lNRhhYX5u_v1k4vBnu4eAS9lgpP-JK2PgiSDJw'
    }]),

    // Agente 2 - Cookies alternativos
    ytdl.createAgent([{
      name: 'cookie2',
      value: 'PREF=tz=America.Sao_Paulo&f6=40000000; VISITOR_INFO1_LIVE=CgtQcm9kLVRlc3QwMRICGgA%3D; VISITOR_PRIVACY_METADATA=CgJCUhIEGgAgZA%3D%3D; YSC=2T1nqH8rH7Y; GPS=1;'
    }]),

    // Agente 3 - Cookies básicos
    ytdl.createAgent([{
      name: 'cookie3',
      value: 'PREF=tz=America.Sao_Paulo; VISITOR_INFO1_LIVE=CgtQcm9kLVRlc3QwMRICGgA%3D;'
    }]),

    // Agente 4 - Sem cookies (fallback)
    ytdl.createAgent([])
  ];

  private static currentAgentIndex = 0;
  private static agentFailures = new Map<number, number>();

  /**
   * 🎯 BUSCA YOUTUBE ROBUSTA COM FALLBACKS
   * Sistema inteligente que tenta múltiplos agentes
   */
  static async youtubeMedia(text: string): Promise<YTInfo | null> {
    try {
      console.log(`🎵 [LbotYouTube] Buscando: "${text}"`);
      
      // 1. Verificar se é URL válida
      const isURLValid = ytdl.validateURL(text);
      let videoId: string | undefined;

      if (isURLValid) {
        videoId = ytdl.getVideoID(text);
        console.log(`🎵 [LbotYouTube] URL válida: ${videoId}`);
      } else {
        // 2. Buscar por texto
        const { videos } = await yts(text);
        
        if (!videos.length) {
          console.log(`🎵 [LbotYouTube] ❌ Nenhum vídeo encontrado`);
          return null;
        }
        
        videoId = (videos[0] as any).videoId;
        console.log(`🎵 [LbotYouTube] ✅ Vídeo encontrado: "${videos[0].title}"`);
      }

      if (!videoId) {
        console.log(`🎵 [LbotYouTube] ❌ ID não encontrado`);
        return null;
      }

      // 3. Obter informações com fallback de agentes
      return await this.getVideoInfoWithFallback(videoId);
      
    } catch (error) {
      console.error(`🎵 [LbotYouTube] ❌ Erro:`, error);
      throw new Error(`Erro ao buscar vídeo no YouTube: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * 🔄 OBTER INFORMAÇÕES COM FALLBACK DE AGENTES
   * Tenta múltiplos agentes até conseguir
   */
  private static async getVideoInfoWithFallback(videoId: string): Promise<YTInfo | null> {
    let lastError: Error | null = null;

    for (let i = 0; i < this.YOUTUBE_AGENTS.length; i++) {
      const agent = this.YOUTUBE_AGENTS[i];
      
      try {
        console.log(`🎵 [LbotYouTube] Tentativa ${i + 1}/${this.YOUTUBE_AGENTS.length} com agente ${i + 1}`);
        
        // Obter informações do vídeo
        const videoInfo = await ytdl.getInfo(videoId, { agent });
        
        if (!videoInfo) {
          throw new Error('Informações do vídeo não obtidas');
        }

        // Filtrar formatos
        const formats = ytdl.filterFormats(videoInfo.formats, 'videoandaudio');
        const format = ytdl.chooseFormat(formats, { quality: 'highest' });

        const ytInfo: YTInfo = {
          id_video: videoInfo.videoDetails.videoId,
          title: videoInfo.videoDetails.title,
          description: videoInfo.videoDetails.description || '',
          duration: Number(videoInfo.videoDetails.lengthSeconds),
          channel: videoInfo.videoDetails.author.name,
          is_live: videoInfo.videoDetails.isLive,
          duration_formatted: this.formatSeconds(Number(videoInfo.videoDetails.lengthSeconds)),
          url: format.url
        };

        console.log(`🎵 [LbotYouTube] ✅ Sucesso com agente ${i + 1}: "${ytInfo.title}"`);
        
        // Registrar sucesso do agente
        this.agentFailures.delete(i);
        
        return ytInfo;

      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        console.log(`🎵 [LbotYouTube] ❌ Agente ${i + 1} falhou:`, lastError.message);
        
        // Registrar falha do agente
        const failures = this.agentFailures.get(i) || 0;
        this.agentFailures.set(i, failures + 1);
        
        // Aguardar antes da próxima tentativa
        if (i < this.YOUTUBE_AGENTS.length - 1) {
          await this.delay(1000);
        }
      }
    }

    // Se todos os agentes falharam
    console.error(`🎵 [LbotYouTube] ❌ Todos os agentes falharam para: ${videoId}`);
    throw new Error(`Erro 403 - Todos os agentes falharam: ${lastError?.message || 'Erro desconhecido'}`);
  }

  /**
   * 📥 DOWNLOAD DE ÁUDIO ROBUSTO COM MÚLTIPLOS FALLBACKS
   * Sistema inteligente que tenta múltiplas estratégias
   */
  static async downloadAudio(videoId: string): Promise<Buffer> {
    console.log(`🎵 [LbotYouTube] Download de áudio: ${videoId}`);
    
    // Estratégia 1: Download direto com ytdl-core (múltiplos agentes)
    try {
      return await this.downloadWithYtdlCore(videoId);
    } catch (error) {
      console.log(`🎵 [LbotYouTube] ⚠️ Estratégia 1 falhou:`, error.message);
    }

    // Estratégia 2: Download via URL direta com axios
    try {
      console.log(`🎵 [LbotYouTube] 🔄 Tentando estratégia 2: Download direto via URL`);
      return await this.downloadWithDirectUrl(videoId);
    } catch (error) {
      console.log(`🎵 [LbotYouTube] ⚠️ Estratégia 2 falhou:`, error.message);
    }

    // Estratégia 3: Download com headers customizados
    try {
      console.log(`🎵 [LbotYouTube] 🔄 Tentando estratégia 3: Headers customizados`);
      return await this.downloadWithCustomHeaders(videoId);
    } catch (error) {
      console.log(`🎵 [LbotYouTube] ⚠️ Estratégia 3 falhou:`, error.message);
    }

    throw new Error('Todas as estratégias de download falharam');
  }

  /**
   * 📥 ESTRATÉGIA 1: DOWNLOAD COM YTDL-CORE (MÚLTIPLOS AGENTES)
   */
  private static async downloadWithYtdlCore(videoId: string): Promise<Buffer> {
    const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;
    let lastError: Error | null = null;

    for (let i = 0; i < this.YOUTUBE_AGENTS.length; i++) {
      const agent = this.YOUTUBE_AGENTS[i];
      
      try {
        console.log(`🎵 [LbotYouTube] Download tentativa ${i + 1}/${this.YOUTUBE_AGENTS.length}`);
        
        const stream = ytdl(videoUrl, {
          quality: 'highestaudio',
          filter: 'audioonly',
          agent: agent
        });

        const chunks: Buffer[] = [];
        
        return new Promise((resolve, reject) => {
          const timeout = setTimeout(() => {
            reject(new Error('Timeout no download'));
          }, 120000); // 2 minutos

          stream.on('data', (chunk: Buffer) => {
            chunks.push(chunk);
          });
          
          stream.on('end', () => {
            clearTimeout(timeout);
            const buffer = Buffer.concat(chunks);
            console.log(`🎵 [LbotYouTube] ✅ Download ytdl-core concluído: ${buffer.length} bytes`);
            resolve(buffer);
          });
          
          stream.on('error', (error: any) => {
            clearTimeout(timeout);
            reject(error);
          });
        });

      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        console.log(`🎵 [LbotYouTube] ❌ Agente ${i + 1} falhou:`, lastError.message);
        
        if (i < this.YOUTUBE_AGENTS.length - 1) {
          await this.delay(1000);
        }
      }
    }

    throw new Error(`Todos os agentes ytdl-core falharam: ${lastError?.message || 'Erro desconhecido'}`);
  }

  /**
   * 📥 ESTRATÉGIA 2: DOWNLOAD DIRETO VIA URL
   */
  private static async downloadWithDirectUrl(videoId: string): Promise<Buffer> {
    try {
      // Primeiro obter a URL do vídeo
      const videoInfo = await this.getVideoInfoWithFallback(videoId);
      if (!videoInfo) {
        throw new Error('Não foi possível obter informações do vídeo');
      }

      console.log(`🎵 [LbotYouTube] Baixando via URL direta: ${(videoInfo.url as string).substring(0, 100)}...`);
      
      const response = await axios.get(videoInfo.url as string, {
        responseType: 'arraybuffer',
        timeout: 120000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
          'Accept': 'video/webm,video/ogg,video/*;q=0.9,application/ogg;q=0.7,audio/*;q=0.6,*/*;q=0.5',
          'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8',
          'Accept-Encoding': 'gzip, deflate, br',
          'Referer': 'https://www.youtube.com/',
          'Origin': 'https://www.youtube.com'
        }
      });

      const buffer = Buffer.from(response.data);
      console.log(`🎵 [LbotYouTube] ✅ Download direto concluído: ${buffer.length} bytes`);
      
      return buffer;

    } catch (error) {
      console.error(`🎵 [LbotYouTube] ❌ Download direto falhou:`, error);
      throw error;
    }
  }

  /**
   * 📥 ESTRATÉGIA 3: DOWNLOAD COM HEADERS CUSTOMIZADOS
   */
  private static async downloadWithCustomHeaders(videoId: string): Promise<Buffer> {
    try {
      const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;
      
      // Obter informações do vídeo primeiro
      const videoInfo = await this.getVideoInfoWithFallback(videoId);
      if (!videoInfo) {
        throw new Error('Não foi possível obter informações do vídeo');
      }

      console.log(`🎵 [LbotYouTube] Baixando com headers customizados...`);
      
      const response = await axios.get(videoInfo.url as string, {
        responseType: 'arraybuffer',
        timeout: 120000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Accept': '*/*',
          'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8',
          'Accept-Encoding': 'gzip, deflate, br',
          'Referer': 'https://www.youtube.com/',
          'Origin': 'https://www.youtube.com',
          'Sec-Fetch-Dest': 'video',
          'Sec-Fetch-Mode': 'cors',
          'Sec-Fetch-Site': 'cross-site',
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache'
        }
      });

      const buffer = Buffer.from(response.data);
      console.log(`🎵 [LbotYouTube] ✅ Download com headers customizados concluído: ${buffer.length} bytes`);
      
      return buffer;

    } catch (error) {
      console.error(`🎵 [LbotYouTube] ❌ Download com headers customizados falhou:`, error);
      throw error;
    }
  }

  /**
   * ⏱️ FORMATAR SEGUNDOS EM MM:SS
   */
  private static formatSeconds(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  }

  /**
   * ⏳ DELAY UTILITY
   */
  private static delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * 📊 OBTER ESTATÍSTICAS DOS AGENTES
   */
  static getAgentStats(): { total: number; failures: Map<number, number> } {
    return {
      total: this.YOUTUBE_AGENTS.length,
      failures: new Map(this.agentFailures)
    };
  }

  /**
   * 🔄 RESETAR ESTATÍSTICAS DOS AGENTES
   */
  static resetAgentStats(): void {
    this.agentFailures.clear();
    this.currentAgentIndex = 0;
    console.log('🎵 [LbotYouTube] Estatísticas dos agentes resetadas');
  }
}
