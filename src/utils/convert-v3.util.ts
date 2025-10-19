/**
 * 🎵 SISTEMA DE CONVERSÃO MP3 V3 - OTIMIZADO
 * 
 * Sistema completamente refatorado baseado no guia completo
 * - Conversão MP4→MP3 com FFmpeg
 * - Qualidade alta - libmp3lame com qualidade 3
 * - Múltiplas fontes - URL, Buffer, Stream
 * - Limpeza automática - Remove arquivos temporários
 * - Tratamento robusto - Fallback e validações
 * - Otimizado para WhatsApp - Formato compatível
 * 
 * @author Amanda Bot
 * @version 3.0
 * @created 2025-09-27
 */

import * as fs from 'fs-extra';
import * as path from 'path';
import ffmpeg from 'fluent-ffmpeg';
import axios from 'axios';
import { PassThrough } from 'stream';

/**
 * 🎯 TIPOS DE FONTE SUPORTADAS
 */
export type SourceType = 'buffer' | 'url' | 'stream';

/**
 * 🎯 INTERFACE PARA DADOS DE VÍDEO
 */
export interface VideoData {
  buffer?: Buffer;
  url?: string;
  stream?: PassThrough;
}

/**
 * 🎯 CONFIGURAÇÕES DE QUALIDADE
 */
export interface QualityConfig {
  quality: number;        // 0-9 (0 = melhor qualidade)
  bitrate?: string;       // Ex: '192k'
  sampleRate?: number;    // Ex: 44100
  channels?: number;      // Ex: 2 (estéreo)
}

/**
 * 🎯 CONFIGURAÇÕES PREDEFINIDAS
 */
export const QUALITY_PRESETS = {
  HIGH: { quality: 0, sampleRate: 48000, channels: 2 },
  MEDIUM: { quality: 3, sampleRate: 44100, channels: 2 },
  LOW: { quality: 6, sampleRate: 44100, channels: 2 },
  COMPRESSED: { quality: 3, bitrate: '128k', sampleRate: 44100, channels: 2 }
} as const;

/**
 * 🎯 FUNÇÃO PRINCIPAL: CONVERTER MP4 PARA MP3
 * 
 * @param sourceType - Tipo da fonte ('buffer', 'url', 'stream')
 * @param video - Dados do vídeo (Buffer, string URL, ou PassThrough stream)
 * @param qualityConfig - Configuração de qualidade (opcional)
 * @returns Promise<Buffer> - Buffer do MP3 convertido
 */
export async function convertMp4ToMp3(
  sourceType: SourceType,
  video: Buffer | string | PassThrough,
  qualityConfig: QualityConfig = QUALITY_PRESETS.MEDIUM
): Promise<Buffer> {
  console.log('🎵 [ConvertV3] ===========================================');
  console.log('🎵 [ConvertV3] INICIANDO CONVERSÃO MP4→MP3');
  console.log('🎵 [ConvertV3] ===========================================');
  console.log('🎵 [ConvertV3] Source Type:', sourceType);
  console.log('🎵 [ConvertV3] Video Type:', typeof video);
  console.log('🎵 [ConvertV3] Quality Config:', qualityConfig);

  const startTime = Date.now();
  let inputPath: string = '';
  let outputPath: string = '';

  try {
    // ETAPA 1: Preparação dos arquivos temporários
    console.log('🎵 [ConvertV3] ETAPA 1: Preparando arquivos temporários...');
    const tempDir = await getTempDirectory();
    const timestamp = Date.now();
    inputPath = path.join(tempDir, `input_${timestamp}.mp4`);
    outputPath = path.join(tempDir, `output_${timestamp}.mp3`);
    
    console.log('🎵 [ConvertV3] Input Path:', inputPath);
    console.log('🎵 [ConvertV3] Output Path:', outputPath);

    // ETAPA 2: Processamento da fonte
    console.log('🎵 [ConvertV3] ETAPA 2: Processando fonte...');
    await processVideoSource(sourceType, video, inputPath);

    // ETAPA 3: Conversão com FFmpeg
    console.log('🎵 [ConvertV3] ETAPA 3: Convertendo com FFmpeg...');
    await convertWithFFmpeg(inputPath, outputPath, qualityConfig);

    // ETAPA 4: Leitura do resultado
    console.log('🎵 [ConvertV3] ETAPA 4: Lendo arquivo convertido...');
    const audioBuffer = await fs.readFile(outputPath);
    
    const duration = Date.now() - startTime;
    console.log('🎵 [ConvertV3] ✅ CONVERSÃO CONCLUÍDA COM SUCESSO!');
    console.log('🎵 [ConvertV3] Duração total:', duration, 'ms');
    console.log('🎵 [ConvertV3] Tamanho do MP3:', audioBuffer.length, 'bytes');
    console.log('🎵 [ConvertV3] Tamanho em MB:', Math.round(audioBuffer.length / 1024 / 1024 * 100) / 100, 'MB');

    return audioBuffer;

  } catch (error) {
    console.error('🎵 [ConvertV3] ❌ ERRO NA CONVERSÃO:', error);
    throw error;
  } finally {
    // ETAPA 5: Limpeza automática
    console.log('🎵 [ConvertV3] ETAPA 5: Limpeza automática...');
    await cleanupTempFiles(inputPath, outputPath);
  }
}

/**
 * 🎯 PROCESSAR FONTE DE VÍDEO
 */
async function processVideoSource(
  sourceType: SourceType,
  video: Buffer | string | PassThrough,
  inputPath: string
): Promise<void> {
  console.log('🎵 [ConvertV3] Processando fonte do tipo:', sourceType);

  switch (sourceType) {
    case 'buffer':
      if (!Buffer.isBuffer(video)) {
        throw new Error('Source type is Buffer, but video parameter is not a Buffer');
      }
      console.log('🎵 [ConvertV3] Salvando buffer em arquivo...');
      await fs.writeFile(inputPath, video);
      console.log('🎵 [ConvertV3] Buffer salvo com sucesso');
      break;

    case 'url':
      if (typeof video !== 'string') {
        throw new Error('Source type is URL, but video parameter is not a String');
      }
      console.log('🎵 [ConvertV3] Download da URL:', video.substring(0, 100) + '...');
      await downloadFromUrl(video, inputPath);
      console.log('🎵 [ConvertV3] Download concluído');
      break;

    case 'stream':
      if (!(video instanceof PassThrough)) {
        throw new Error('Source type is Stream, but video parameter is not a PassThrough');
      }
      console.log('🎵 [ConvertV3] Processando stream...');
      await processStream(video, inputPath);
      console.log('🎵 [ConvertV3] Stream processado');
      break;

    default:
      throw new Error(`Unsupported source type: ${sourceType}`);
  }
}

/**
 * 🎯 DOWNLOAD DE URL
 */
async function downloadFromUrl(url: string, outputPath: string): Promise<void> {
  console.log('🎵 [ConvertV3] Iniciando download da URL...');
  
  const response = await axios.get(url, {
    responseType: 'arraybuffer',
    timeout: 120000, // 2 minutos
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    }
  });

  console.log('🎵 [ConvertV3] Download concluído, tamanho:', response.data.byteLength, 'bytes');
  
  const buffer = Buffer.from(response.data);
  await fs.writeFile(outputPath, buffer);
  console.log('🎵 [ConvertV3] Arquivo salvo:', outputPath);
}

/**
 * 🎯 PROCESSAR STREAM
 */
async function processStream(stream: PassThrough, outputPath: string): Promise<void> {
  console.log('🎵 [ConvertV3] Processando stream...');
  
  const chunks: Buffer[] = [];
  let totalSize = 0;

  await new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error('Timeout no processamento do stream'));
    }, 120000); // 2 minutos

    stream.on('data', (chunk: Buffer) => {
      chunks.push(chunk);
      totalSize += chunk.length;
      console.log('🎵 [ConvertV3] Chunk recebido:', chunk.length, 'bytes (total:', totalSize, 'bytes)');
    });

    stream.on('end', () => {
      clearTimeout(timeout);
      console.log('🎵 [ConvertV3] Stream finalizado, total:', totalSize, 'bytes');
      resolve();
    });

    stream.on('error', (error) => {
      clearTimeout(timeout);
      console.error('🎵 [ConvertV3] Erro no stream:', error);
      reject(error);
    });
  });

  // Combinar chunks e salvar
  console.log('🎵 [ConvertV3] Combinando chunks...');
  const buffer = Buffer.concat(chunks, totalSize);
  await fs.writeFile(outputPath, buffer);
  console.log('🎵 [ConvertV3] Stream salvo:', outputPath);
}

/**
 * 🎯 CONVERTER COM FFMPEG
 */
async function convertWithFFmpeg(
  inputPath: string,
  outputPath: string,
  qualityConfig: QualityConfig
): Promise<void> {
  console.log('🎵 [ConvertV3] Iniciando conversão FFmpeg...');
  console.log('🎵 [ConvertV3] Input:', inputPath);
  console.log('🎵 [ConvertV3] Output:', outputPath);

  // Verificar se arquivo de entrada existe
  if (!await fs.pathExists(inputPath)) {
    throw new Error(`Input file does not exist: ${inputPath}`);
  }

  const stats = await fs.stat(inputPath);
  console.log('🎵 [ConvertV3] Tamanho do arquivo de entrada:', stats.size, 'bytes');

  // Configurar opções FFmpeg
  const ffmpegOptions = buildFFmpegOptions(qualityConfig);
  console.log('🎵 [ConvertV3] Opções FFmpeg:', ffmpegOptions);

  await new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error('Timeout na conversão FFmpeg'));
    }, 300000); // 5 minutos

    ffmpeg(inputPath)
      .outputOptions(ffmpegOptions)
      .output(outputPath)
      .on('start', (commandLine: string) => {
        console.log('🎵 [ConvertV3] FFmpeg iniciado:', commandLine);
      })
      .on('progress', (progress: any) => {
        if (progress.percent) {
          console.log('🎵 [ConvertV3] Progresso:', Math.round(progress.percent) + '%');
        }
      })
      .on('end', () => {
        clearTimeout(timeout);
        console.log('🎵 [ConvertV3] FFmpeg concluído');
        resolve();
      })
      .on('error', (error: any) => {
        clearTimeout(timeout);
        console.error('🎵 [ConvertV3] Erro no FFmpeg:', error);
        reject(error);
      })
      .run();
  });

  // Verificar se arquivo de saída foi criado
  if (!await fs.pathExists(outputPath)) {
    throw new Error(`Output file was not created: ${outputPath}`);
  }

  const outputStats = await fs.stat(outputPath);
  console.log('🎵 [ConvertV3] Tamanho do arquivo de saída:', outputStats.size, 'bytes');
}

/**
 * 🎯 CONSTRUIR OPÇÕES FFMPEG
 */
function buildFFmpegOptions(qualityConfig: QualityConfig): string[] {
  const options = ['-vn']; // Remove vídeo

  // Codec de áudio
  options.push('-codec:a', 'libmp3lame');

  // Configuração de qualidade
  if (qualityConfig.bitrate) {
    options.push('-b:a', qualityConfig.bitrate);
  } else {
    options.push('-q:a', qualityConfig.quality.toString());
  }

  // Sample rate
  if (qualityConfig.sampleRate) {
    options.push('-ar', qualityConfig.sampleRate.toString());
  }

  // Canais
  if (qualityConfig.channels) {
    options.push('-ac', qualityConfig.channels.toString());
  }

  // Força formato MP3
  options.push('-f', 'mp3');

  return options;
}

/**
 * 🎯 OBTER DIRETÓRIO TEMPORÁRIO
 */
async function getTempDirectory(): Promise<string> {
  const tempDir = path.join(process.cwd(), 'temp');
  await fs.ensureDir(tempDir);
  return tempDir;
}

/**
 * 🎯 LIMPEZA DE ARQUIVOS TEMPORÁRIOS
 */
async function cleanupTempFiles(inputPath: string, outputPath: string): Promise<void> {
  try {
    if (inputPath && await fs.pathExists(inputPath)) {
      await fs.remove(inputPath);
      console.log('🎵 [ConvertV3] Arquivo de entrada removido');
    }
    if (outputPath && await fs.pathExists(outputPath)) {
      await fs.remove(outputPath);
      console.log('🎵 [ConvertV3] Arquivo de saída removido');
    }
  } catch (error) {
    console.error('🎵 [ConvertV3] Erro na limpeza:', error);
  }
}

/**
 * 🎯 CONVERSÃO COM PROGRESSO
 */
export async function convertMp4ToMp3WithProgress(
  sourceType: SourceType,
  video: Buffer | string | PassThrough,
  qualityConfig: QualityConfig = QUALITY_PRESETS.MEDIUM,
  onProgress?: (percent: number) => void
): Promise<Buffer> {
  console.log('🎵 [ConvertV3] Iniciando conversão com progresso...');

  const tempDir = await getTempDirectory();
  const timestamp = Date.now();
  const inputPath = path.join(tempDir, `input_${timestamp}.mp4`);
  const outputPath = path.join(tempDir, `output_${timestamp}.mp3`);

  try {
    // Processar fonte
    await processVideoSource(sourceType, video, inputPath);

    // Converter com progresso
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Timeout na conversão FFmpeg'));
      }, 300000);

      ffmpeg(inputPath)
        .outputOptions(buildFFmpegOptions(qualityConfig))
        .output(outputPath)
        .on('progress', (progress: any) => {
          if (progress.percent && onProgress) {
            onProgress(parseFloat(progress.percent));
          }
        })
        .on('end', () => {
          clearTimeout(timeout);
          resolve();
        })
        .on('error', (error: any) => {
          clearTimeout(timeout);
          reject(error);
        })
        .run();
    });

    // Ler resultado
    const audioBuffer = await fs.readFile(outputPath);
    return audioBuffer;

  } finally {
    await cleanupTempFiles(inputPath, outputPath);
  }
}

/**
 * 🎯 VALIDAR ARQUIVO DE ÁUDIO
 */
export function validateAudioBuffer(buffer: Buffer): boolean {
  if (!buffer || buffer.length === 0) {
    console.error('🎵 [ConvertV3] Buffer vazio ou inválido');
    return false;
  }

  if (buffer.length < 1024) { // Menos de 1KB
    console.error('🎵 [ConvertV3] Buffer muito pequeno:', buffer.length, 'bytes');
    return false;
  }

  if (buffer.length > 100 * 1024 * 1024) { // Mais de 100MB
    console.error('🎵 [ConvertV3] Buffer muito grande:', buffer.length, 'bytes');
    return false;
  }

  console.log('🎵 [ConvertV3] Buffer válido:', buffer.length, 'bytes');
  return true;
}
