/**
 * 🎵 MUSIC CACHE SERVICE
 * 
 * Sistema de cache inteligente para músicas com:
 * - Armazenamento local (até 30 músicas)
 * - Ranking automático por downloads e lastUsed
 * - Cache rotativo FIFO + Ranking
 * - Persistência em JSON
 */

import * as fs from 'fs-extra';
import * as path from 'path';
import { createHash } from 'crypto';

export interface MusicCacheEntry {
  id: string;
  title: string;
  path: string;
  downloads: number;
  lastUsed: number;
  fileSize: number;
  duration: number;
  channel: string;
  createdAt: number;
}

export interface MusicCacheStats {
  totalSongs: number;
  totalDownloads: number;
  totalSize: number;
  hitRate: number;
  lastCleanup: number;
}

export class MusicCacheService {
  private readonly cacheDir: string;
  private readonly cacheDbPath: string;
  private readonly maxCacheSize: number = 30;
  private cache: MusicCacheEntry[] = [];
  private stats: MusicCacheStats = {
    totalSongs: 0,
    totalDownloads: 0,
    totalSize: 0,
    hitRate: 0,
    lastCleanup: Date.now()
  };

  constructor(cacheDir: string = './cache/music') {
    this.cacheDir = path.resolve(cacheDir);
    this.cacheDbPath = path.join(this.cacheDir, 'cacheDB.json');
    this.initializeCache();
  }

  /**
   * 🚀 INICIALIZAR CACHE
   */
  private async initializeCache(): Promise<void> {
    try {
      // Criar diretório de cache se não existir
      await fs.ensureDir(this.cacheDir);

      // Carregar cache existente
      await this.loadCacheFromDisk();

      console.log(`🎵 [MusicCacheService] Cache inicializado: ${this.cache.length} músicas`);
    } catch (error) {
      console.error('🎵 [MusicCacheService] Erro ao inicializar cache:', error);
    }
  }

  /**
   * 💾 CARREGAR CACHE DO DISCO
   */
  private async loadCacheFromDisk(): Promise<void> {
    try {
      if (await fs.pathExists(this.cacheDbPath)) {
        const data = await fs.readJson(this.cacheDbPath);
        this.cache = data.cache || [];
        this.stats = data.stats || this.stats;
        
        // Verificar se arquivos ainda existem
        await this.cleanupMissingFiles();
        
        console.log(`🎵 [MusicCacheService] Cache carregado: ${this.cache.length} músicas`);
      }
    } catch (error) {
      console.error('🎵 [MusicCacheService] Erro ao carregar cache:', error);
    }
  }

  /**
   * 💾 SALVAR CACHE NO DISCO
   */
  private async saveCacheToDisk(): Promise<void> {
    try {
      const data = {
        cache: this.cache,
        stats: this.stats,
        lastSaved: Date.now()
      };
      
      await fs.writeJson(this.cacheDbPath, data, { spaces: 2 });
      console.log(`🎵 [MusicCacheService] Cache salvo: ${this.cache.length} músicas`);
    } catch (error) {
      console.error('🎵 [MusicCacheService] Erro ao salvar cache:', error);
    }
  }

  /**
   * 🎵 OBTER MÚSICA DO CACHE
   */
  public async getMusic(
    videoId: string, 
    title: string, 
    downloadFn: () => Promise<Buffer>
  ): Promise<{ path: string; fromCache: boolean }> {
    try {
      // Verificar se música existe no cache
      let music = this.cache.find(m => m.id === videoId);
      console.log(`🎵 [MusicCacheService] Buscando música: ${videoId} - ${title}`);

      if (music) {
        console.log(`🎵 [MusicCacheService] Música encontrada no cache: ${music.title}`);
        const fileExists = await fs.pathExists(music.path);
        console.log(`🎵 [MusicCacheService] Arquivo existe: ${fileExists} - ${music.path}`);
        
        if (fileExists) {
          // Música encontrada no cache
          music.downloads++;
          music.lastUsed = Date.now();
          this.stats.totalDownloads++;
          
          await this.saveCacheToDisk();
          
          console.log(`🎵 [MusicCacheService] ✅ Cache HIT: ${title} (downloads: ${music.downloads})`);
          return { path: music.path, fromCache: true };
        } else {
          console.log(`🎵 [MusicCacheService] Arquivo não existe mais, removendo do cache`);
          // Remover do cache se arquivo não existe
          this.cache = this.cache.filter(m => m.id !== videoId);
          await this.saveCacheToDisk();
        }
      } else {
        console.log(`🎵 [MusicCacheService] Música não encontrada no cache`);
      }

      // Música não encontrada - baixar
      console.log(`🎵 [MusicCacheService] Cache MISS: ${title} - baixando...`);
      
      const audioBuffer = await downloadFn();
      const filePath = await this.saveMusicToCache(videoId, title, audioBuffer);

      return { path: filePath, fromCache: false };

    } catch (error) {
      console.error('🎵 [MusicCacheService] Erro ao obter música:', error);
      throw error;
    }
  }

  /**
   * 💾 SALVAR MÚSICA NO CACHE
   */
  private async saveMusicToCache(
    videoId: string, 
    title: string, 
    audioBuffer: Buffer,
    channel: string = 'Desconhecido',
    duration: number = 0
  ): Promise<string> {
    try {
      // Verificar se cache está cheio
      if (this.cache.length >= this.maxCacheSize) {
        await this.removeLeastPopularSong();
      }

      // Gerar nome do arquivo
      const fileName = `${videoId}.mp3`;
      const filePath = path.join(this.cacheDir, fileName);

      // Salvar arquivo
      await fs.writeFile(filePath, audioBuffer);

      // Criar entrada do cache
      const musicEntry: MusicCacheEntry = {
        id: videoId,
        title: title,
        path: filePath,
        downloads: 1,
        lastUsed: Date.now(),
        fileSize: audioBuffer.length,
        duration: duration,
        channel: channel,
        createdAt: Date.now()
      };

      // Adicionar ao cache
      this.cache.push(musicEntry);
      this.stats.totalSongs++;
      this.stats.totalDownloads++;
      this.stats.totalSize += audioBuffer.length;

      await this.saveCacheToDisk();

      console.log(`🎵 [MusicCacheService] ✅ Música salva no cache: ${title}`);
      return filePath;

    } catch (error) {
      console.error('🎵 [MusicCacheService] Erro ao salvar música no cache:', error);
      throw error;
    }
  }

  /**
   * 🗑️ REMOVER MÚSICA MENOS POPULAR
   */
  private async removeLeastPopularSong(): Promise<void> {
    if (this.cache.length === 0) return;

    try {
      // Ordenar por ranking: downloads DESC, lastUsed DESC
      const sortedCache = [...this.cache].sort((a, b) => {
        // 1º critério: downloads (mais popular = topo)
        if (b.downloads !== a.downloads) {
          return b.downloads - a.downloads;
        }
        // 2º critério: lastUsed (mais recente = topo)
        return b.lastUsed - a.lastUsed;
      });

      // Remover a última da lista (menos popular e mais antiga)
      const leastPopular = sortedCache[sortedCache.length - 1];
      
      // Remover arquivo do disco
      if (await fs.pathExists(leastPopular.path)) {
        await fs.remove(leastPopular.path);
      }

      // Remover do cache
      this.cache = this.cache.filter(m => m.id !== leastPopular.id);
      this.stats.totalSongs--;
      this.stats.totalSize -= leastPopular.fileSize;

      console.log(`🎵 [MusicCacheService] 🗑️ Música removida: ${leastPopular.title} (downloads: ${leastPopular.downloads})`);

    } catch (error) {
      console.error('🎵 [MusicCacheService] Erro ao remover música:', error);
    }
  }

  /**
   * 🧹 LIMPEZA DE ARQUIVOS PERDIDOS
   */
  private async cleanupMissingFiles(): Promise<void> {
    try {
      const validCache: MusicCacheEntry[] = [];
      
      for (const music of this.cache) {
        if (await fs.pathExists(music.path)) {
          validCache.push(music);
        } else {
          console.log(`🎵 [MusicCacheService] 🧹 Arquivo perdido removido: ${music.title}`);
        }
      }

      if (validCache.length !== this.cache.length) {
        this.cache = validCache;
        this.stats.totalSongs = validCache.length;
        await this.saveCacheToDisk();
      }

    } catch (error) {
      console.error('🎵 [MusicCacheService] Erro na limpeza:', error);
    }
  }

  /**
   * 📊 OBTER ESTATÍSTICAS DO CACHE
   */
  public getStats(): MusicCacheStats & { topSongs: MusicCacheEntry[] } {
    const topSongs = [...this.cache]
      .sort((a, b) => b.downloads - a.downloads || b.lastUsed - a.lastUsed)
      .slice(0, 10);

    return {
      ...this.stats,
      topSongs
    };
  }

  /**
   * 📋 OBTER LISTA DO CACHE
   */
  public getCacheList(): MusicCacheEntry[] {
    return [...this.cache].sort((a, b) => b.downloads - a.downloads || b.lastUsed - a.lastUsed);
  }

  /**
   * 🧹 LIMPAR CACHE COMPLETO
   */
  public async clearCache(): Promise<void> {
    try {
      // Remover todos os arquivos
      for (const music of this.cache) {
        if (await fs.pathExists(music.path)) {
          await fs.remove(music.path);
        }
      }

      // Limpar cache
      this.cache = [];
      this.stats = {
        totalSongs: 0,
        totalDownloads: 0,
        totalSize: 0,
        hitRate: 0,
        lastCleanup: Date.now()
      };

      await this.saveCacheToDisk();
      console.log('🎵 [MusicCacheService] 🧹 Cache limpo completamente');

    } catch (error) {
      console.error('🎵 [MusicCacheService] Erro ao limpar cache:', error);
    }
  }

  /**
   * 🔍 BUSCAR MÚSICA NO CACHE
   */
  public findMusic(query: string): MusicCacheEntry[] {
    const lowerQuery = query.toLowerCase();
    return this.cache.filter(music => 
      music.title.toLowerCase().includes(lowerQuery) ||
      music.channel.toLowerCase().includes(lowerQuery) ||
      music.id.toLowerCase().includes(lowerQuery)
    ).sort((a, b) => b.downloads - a.downloads);
  }

  /**
   * 📈 ATUALIZAR ESTATÍSTICAS DE HIT RATE
   */
  public updateHitRate(hits: number, total: number): void {
    this.stats.hitRate = total > 0 ? (hits / total) * 100 : 0;
  }
}

// Instância singleton
export const musicCacheService = new MusicCacheService();
