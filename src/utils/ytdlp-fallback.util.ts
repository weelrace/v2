import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs-extra';
import * as path from 'path';
import axios from 'axios';

const execAsync = promisify(exec);

/**
 * 🔧 SISTEMA DE FALLBACK USANDO YT-DLP
 * 
 * Implementa download usando yt-dlp que é mais robusto contra bloqueios do YouTube
 */

interface YtdlpResult {
  success: boolean;
  method: string;
  data?: Buffer;
  error?: string;
  time: number;
}

export class YtdlpFallbackSystem {
  private static readonly YT_DLP_COMMAND = 'python -m yt_dlp';
  private static readonly TIMEOUT = 120000; // 120 segundos (2 minutos)

  /**
   * 🚀 MÉTODO PRINCIPAL - Download usando yt-dlp
   */
  static async downloadWithYtdlp(searchQuery: string): Promise<YtdlpResult> {
    const start = Date.now();
    
    try {
      console.log(`🔄 [YtdlpFallback] Iniciando download: ${searchQuery}`);
      
      // Verificar se yt-dlp está disponível
      await this.checkYtdlpAvailable();
      
      // Buscar vídeo primeiro
      const videoUrl = await this.findVideoUrl(searchQuery);
      if (!videoUrl) {
        throw new Error('Nenhum vídeo encontrado');
      }
      
      console.log(`🔗 [YtdlpFallback] URL encontrada: ${videoUrl}`);
      
      // Download usando yt-dlp
      const audioBuffer = await this.downloadVideo(videoUrl);
      
      return {
        success: true,
        method: 'ytdlp',
        data: audioBuffer,
        time: Date.now() - start
      };
      
    } catch (error) {
      console.error('❌ [YtdlpFallback] Erro:', error);
      return {
        success: false,
        method: 'ytdlp',
        error: error instanceof Error ? error.message : String(error),
        time: Date.now() - start
      };
    }
  }

  /**
   * 🔍 Verificar se yt-dlp está disponível
   */
  private static async checkYtdlpAvailable(): Promise<void> {
    try {
      await execAsync(`${this.YT_DLP_COMMAND} --version`);
      console.log('✅ [YtdlpFallback] yt-dlp está disponível');
    } catch (error) {
      throw new Error('yt-dlp não está instalado. Instale com: pip install yt-dlp');
    }
  }

  /**
   * 🔍 Buscar URL do vídeo
   */
  private static async findVideoUrl(searchQuery: string): Promise<string | null> {
    try {
      // Usar yt-dlp para buscar e obter URL do YouTube (não URL direta)
      const searchCommand = `${this.YT_DLP_COMMAND} "ytsearch1:${searchQuery}" --get-url --no-download --no-playlist`;
      
      console.log(`🔍 [YtdlpFallback] Buscando: ${searchQuery}`);
      const { stdout } = await execAsync(searchCommand, { timeout: this.TIMEOUT });
      
      const lines = stdout.trim().split('\n');
      // Procurar por URL do YouTube (não URL direta do Google Video)
      const youtubeUrl = lines.find(line => 
        line.includes('youtube.com') || line.includes('youtu.be')
      );
      
      if (youtubeUrl) {
        console.log(`✅ [YtdlpFallback] URL do YouTube encontrada: ${youtubeUrl}`);
        return youtubeUrl;
      }
      
      // Se não encontrar URL do YouTube, usar a primeira URL disponível
      const url = lines[0];
      if (url && url.startsWith('http')) {
        console.log(`✅ [YtdlpFallback] URL encontrada: ${url}`);
        return url;
      }
      
      return null;
    } catch (error) {
      console.error('❌ [YtdlpFallback] Erro na busca:', error);
      return null;
    }
  }

  /**
   * 📥 Download do vídeo usando yt-dlp
   */
  private static async downloadVideo(videoUrl: string): Promise<Buffer> {
    const tempDir = path.join(process.cwd(), 'temp');
    await fs.ensureDir(tempDir);
    
    const timestamp = Date.now();
    const outputPath = path.join(tempDir, `ytdlp_${timestamp}.%(ext)s`);
    
    try {
      console.log(`📥 [YtdlpFallback] Baixando vídeo...`);
      
      // Comando yt-dlp para baixar apenas áudio
      const downloadCommand = [
        this.YT_DLP_COMMAND,
        `"${videoUrl}"`,
        '--extract-audio',
        '--audio-format', 'mp3',
        '--audio-quality', '0',
        '--output', outputPath,
        '--no-playlist',
        '--max-filesize', '150M'
      ].join(' ');
      
      console.log(`🔧 [YtdlpFallback] Comando: ${downloadCommand}`);
      
      const { stdout, stderr } = await execAsync(downloadCommand, { 
        timeout: this.TIMEOUT,
        maxBuffer: 1024 * 1024 * 10 // 10MB buffer
      });
      
      console.log(`📊 [YtdlpFallback] Output: ${stdout}`);
      if (stderr) {
        console.log(`⚠️ [YtdlpFallback] Stderr: ${stderr}`);
      }
      
      // Encontrar arquivo baixado
      const files = await fs.readdir(tempDir);
      const downloadedFile = files.find(file => file.startsWith(`ytdlp_${timestamp}`));
      
      if (!downloadedFile) {
        throw new Error('Arquivo não foi baixado');
      }
      
      const filePath = path.join(tempDir, downloadedFile);
      console.log(`📁 [YtdlpFallback] Arquivo baixado: ${filePath}`);
      
      // Ler arquivo
      const audioBuffer = await fs.readFile(filePath);
      console.log(`📊 [YtdlpFallback] Tamanho: ${audioBuffer.length} bytes`);
      
      // Limpar arquivo temporário
      await fs.remove(filePath);
      console.log(`🧹 [YtdlpFallback] Arquivo temporário removido`);
      
      return audioBuffer;
      
    } catch (error) {
      // Limpar arquivos temporários em caso de erro
      try {
        const files = await fs.readdir(tempDir);
        for (const file of files) {
          if (file.startsWith(`ytdlp_${timestamp}`)) {
            await fs.remove(path.join(tempDir, file));
          }
        }
      } catch (cleanupError) {
        console.error('❌ [YtdlpFallback] Erro na limpeza:', cleanupError);
      }
      
      throw error;
    }
  }
}

/**
 * 🚀 FUNÇÃO PRINCIPAL DE FALLBACK COM YT-DLP
 */
export async function downloadWithYtdlpFallback(searchQuery: string): Promise<Buffer> {
  console.log(`🔄 [YtdlpFallback] Iniciando download com yt-dlp: ${searchQuery}`);
  
  const result = await YtdlpFallbackSystem.downloadWithYtdlp(searchQuery);
  
  if (!result.success) {
    throw new Error(`Falha no download com yt-dlp: ${result.error}`);
  }

  console.log(`✅ [YtdlpFallback] Download bem-sucedido: ${result.data?.length} bytes`);
  return result.data!;
}
