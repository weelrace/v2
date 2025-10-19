import ffmpeg from 'fluent-ffmpeg';
import * as fs from 'fs-extra';
import * as path from 'path';
import axios from 'axios';
import { promisify } from 'util';
import { PassThrough } from 'stream';
import { createWriteStream } from 'fs';

const exec = promisify(require('child_process').exec);

/**
 * Converte vídeo MP4 para áudio MP3
 */
export async function convertMp4ToMp3(sourceType: 'buffer' | 'url' | 'stream', video: Buffer | string | PassThrough): Promise<Buffer> {
  return new Promise(async (resolve, reject) => {
    try {
      console.log(`[convertMp4ToMp3] ===========================================`);
      console.log(`[convertMp4ToMp3] INICIANDO CONVERSÃO - TIPO: ${sourceType}`);
      console.log(`[convertMp4ToMp3] ===========================================`);
      console.log(`[convertMp4ToMp3] Input type:`, typeof video);
      console.log(`[convertMp4ToMp3] Input size:`, sourceType === 'buffer' ? (video as Buffer).length : 'N/A');
      
      const tempDir = path.join(process.cwd(), 'temp');
      await fs.ensureDir(tempDir);
      console.log(`[convertMp4ToMp3] Diretório temporário criado: ${tempDir}`);
      
      const timestamp = Date.now();
      const inputPath = path.join(tempDir, `input_${timestamp}.mp4`);
      const outputPath = path.join(tempDir, `output_${timestamp}.mp3`);

      console.log(`[convertMp4ToMp3] Arquivos temporários: ${inputPath} -> ${outputPath}`);

      // Salvar input baseado no tipo
      if (sourceType === 'buffer') {
        console.log('[convertMp4ToMp3] Processando buffer...');
        if (!Buffer.isBuffer(video)) {
          throw new Error("The media type is Buffer, but the video parameter is not a Buffer.");
        }
        await fs.writeFile(inputPath, video as Buffer);
        console.log('[convertMp4ToMp3] Buffer salvo com sucesso');
      } else if (sourceType === 'url') {
        console.log('[convertMp4ToMp3] Baixando URL...');
        if (typeof video !== 'string') {
          throw new Error("The media type is URL, but the video parameter is not a String.");
        }
        // Baixar arquivo se for URL
        console.log(`[convertMp4ToMp3] Baixando URL: ${(video as string).substring(0, 100)}...`);
        const response = await axios.get(video as string, { 
          responseType: 'stream',
          timeout: 120000, // 120 segundos (2 minutos)
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
          }
        });
        console.log(`[convertMp4ToMp3] Download iniciado - Status: ${response.status}`);
        const writer = fs.createWriteStream(inputPath);
        response.data.pipe(writer);
        
        await new Promise((resolve, reject) => {
          const startTime = Date.now();
          console.log(`[convertMp4ToMp3] Iniciando pipe do download...`);
          
          writer.on('finish', () => {
            const duration = Date.now() - startTime;
            console.log(`[convertMp4ToMp3] Download concluído em ${duration}ms`);
            resolve(undefined);
          });
          writer.on('error', (error) => {
            console.error('[convertMp4ToMp3] Erro no download:', error);
            reject(error);
          });
          
          // Timeout de segurança
          setTimeout(() => {
            reject(new Error('Timeout no download do arquivo'));
          }, 120000); // 120 segundos (2 minutos)
        });
      } else if (sourceType === 'stream') {
        console.log('[convertMp4ToMp3] Processando stream...');
        if (!(video instanceof PassThrough)) {
          throw new Error("The media type is Stream, but the video parameter is not a PassThrough.");
        }
        
        console.log('[convertMp4ToMp3] Stream válido, processando com método robusto...');
        
        // MÉTODO ROBUSTO: Coletar dados do stream em chunks
        const chunks: Buffer[] = [];
        let totalSize = 0;
        
        await new Promise<void>((resolve, reject) => {
          const startTime = Date.now();
          console.log('[convertMp4ToMp3] Iniciando coleta de dados do stream...');
          
          (video as PassThrough).on('data', (chunk: Buffer) => {
            chunks.push(chunk);
            totalSize += chunk.length;
            console.log(`[convertMp4ToMp3] Chunk recebido: ${chunk.length} bytes (total: ${totalSize} bytes)`);
          });
          
          (video as PassThrough).on('end', () => {
            const duration = Date.now() - startTime;
            console.log(`[convertMp4ToMp3] Stream finalizado em ${duration}ms - Total: ${totalSize} bytes`);
            resolve();
          });
          
          (video as PassThrough).on('error', (error) => {
            console.error('[convertMp4ToMp3] Erro no stream:', error);
            reject(error);
          });
          
          // Timeout de segurança para stream
          setTimeout(() => {
            console.error('[convertMp4ToMp3] TIMEOUT no processamento do stream');
            reject(new Error('Timeout no processamento do stream'));
          }, 120000); // 2 minutos
        });
        
        // Combinar chunks em buffer único
        console.log('[convertMp4ToMp3] Combinando chunks em buffer...');
        const videoBuffer = Buffer.concat(chunks, totalSize);
        console.log(`[convertMp4ToMp3] Buffer criado: ${videoBuffer.length} bytes`);
        
        // Salvar buffer em arquivo temporário
        console.log('[convertMp4ToMp3] Salvando buffer em arquivo temporário...');
        fs.writeFileSync(inputPath, videoBuffer);
        console.log(`[convertMp4ToMp3] Arquivo temporário criado: ${inputPath}`);
      } else {
        throw new Error("Unsupported media type.");
      }

      console.log('[convertMp4ToMp3] Iniciando conversão FFmpeg...');

      // Timeout de 120 segundos para todas as conversões
      const timeoutDuration = 120000; // 120 segundos (2 minutos)
      const timeoutPromise = new Promise<never>((_, reject) => 
        setTimeout(() => reject(new Error(`Timeout na conversão FFmpeg após ${timeoutDuration/1000}s`)), timeoutDuration)
      );

      // Converter usando FFmpeg com detecção de travamento
      const conversionPromise = new Promise<Buffer>((resolve, reject) => {
        let lastProgressTime = Date.now();
        let isStuck = false;
        
        const ffmpegProcess = ffmpeg(inputPath)
          .outputOptions(['-vn', '-codec:a libmp3lame', '-q:a 3', '-b:a 128k'])
          .output(outputPath)
          .on('start', (commandLine: any) => {
            console.log('[convertMp4ToMp3] FFmpeg iniciado:', commandLine);
            lastProgressTime = Date.now();
          })
          .on('progress', (progress: any) => {
            lastProgressTime = Date.now();
            console.log('[convertMp4ToMp3] Progresso:', progress.percent + '%');
            
            // Detectar se está travado (sem progresso por 120 segundos)
            if (progress.percent && progress.percent > 0) {
              setTimeout(() => {
                const timeSinceLastProgress = Date.now() - lastProgressTime;
                if (timeSinceLastProgress > 120000 && !isStuck) { // 120 segundos
                  console.error('[convertMp4ToMp3] FFmpeg travado - sem progresso por 120s');
                  isStuck = true;
                  // ffmpegProcess.kill('SIGTERM'); // FFmpeg não tem método kill
                  reject(new Error('FFmpeg travado - sem progresso por 120 segundos'));
                }
              }, 10000); // Verificar a cada 10 segundos
            }
          })
          .on('end', async () => {
            try {
              console.log('[convertMp4ToMp3] Conversão concluída, lendo arquivo...');
              const audioBuffer = await fs.readFile(outputPath);
              console.log(`[convertMp4ToMp3] Arquivo lido: ${audioBuffer.length} bytes`);
              
              // Limpar arquivos temporários
              await fs.remove(inputPath);
              await fs.remove(outputPath);
              console.log('[convertMp4ToMp3] Arquivos temporários removidos');
              
              resolve(audioBuffer);
            } catch (error) {
              console.error('[convertMp4ToMp3] Erro ao ler arquivo convertido:', error);
              reject(error);
            }
          })
          .on('error', async (error: any) => {
            console.error('[convertMp4ToMp3] Erro no FFmpeg:', error);
            // Limpar arquivos temporários em caso de erro
            try {
              await fs.remove(inputPath);
              await fs.remove(outputPath);
              console.log('[convertMp4ToMp3] Arquivos temporários removidos após erro');
            } catch (cleanupError) {
              console.error('[convertMp4ToMp3] Erro na limpeza:', cleanupError);
            }
            reject(error);
          })
          .run();
      });

      // Usar Promise.race para timeout
      const audioBuffer = await Promise.race([conversionPromise, timeoutPromise]);
      resolve(audioBuffer);
    } catch (error) {
      console.error('[convertMp4ToMp3] Erro geral:', error);
      reject(error);
    }
  });
}

/**
 * Converte vídeo para formato otimizado para WhatsApp
 */
export async function convertVideoToWhatsApp(sourceType: 'buffer' | 'url' | 'stream', video: Buffer | string | PassThrough): Promise<Buffer> {
  return new Promise(async (resolve, reject) => {
    try {
      const tempDir = path.join(process.cwd(), 'temp');
      await fs.ensureDir(tempDir);
      
      const timestamp = Date.now();
      const inputPath = path.join(tempDir, `input_${timestamp}.mp4`);
      const outputPath = path.join(tempDir, `output_${timestamp}_whatsapp.mp4`);

      // Salvar input baseado no tipo
      if (sourceType === 'buffer') {
        if (!Buffer.isBuffer(video)) {
          throw new Error("The media type is Buffer, but the video parameter is not a Buffer.");
        }
        await fs.writeFile(inputPath, video as Buffer);
      } else if (sourceType === 'url') {
        if (typeof video !== 'string') {
          throw new Error("The media type is URL, but the video parameter is not a String.");
        }
        // Baixar arquivo se for URL
        const response = await axios.get(video as string, { responseType: 'stream' });
        const writer = fs.createWriteStream(inputPath);
        response.data.pipe(writer);
        
        await new Promise((resolve, reject) => {
          writer.on('finish', () => resolve(undefined));
          writer.on('error', reject);
        });
      } else if (sourceType === 'stream') {
        if (!(video instanceof PassThrough)) {
          throw new Error("The media type is Stream, but the video parameter is not a PassThrough.");
        }
        // Escrever stream diretamente no arquivo
        const writer = createWriteStream(inputPath);
        (video as PassThrough).pipe(writer);
        
        await new Promise((resolve, reject) => {
          writer.on('finish', () => resolve(undefined));
          writer.on('error', reject);
          (video as PassThrough).on('error', reject);
        });
      } else {
        throw new Error("Unsupported media type.");
      }

      // Converter usando FFmpeg com configurações otimizadas para WhatsApp
      ffmpeg(inputPath)
        .outputOptions([
          '-c:v libx264',
          '-profile:v baseline',
          '-level 3.0',
          '-pix_fmt yuv420p',
          '-movflags faststart',
          '-crf 23',
          '-maxrate 1M',
          '-bufsize 2M'
        ])
        .output(outputPath)
        .on('end', async () => {
          try {
            const videoBuffer = await fs.readFile(outputPath);
            
            // Limpar arquivos temporários
            await fs.remove(inputPath);
            await fs.remove(outputPath);
            
            resolve(videoBuffer);
          } catch (error) {
            reject(error);
          }
        })
        .on('error', async (error) => {
          // Limpar arquivos temporários em caso de erro
          try {
            await fs.remove(inputPath);
            await fs.remove(outputPath);
          } catch {}
          reject(error);
        })
        .run();
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Extrai thumbnail de um vídeo
 */
export async function convertVideoToThumbnail(sourceType: "file" | "buffer" | "url", video: Buffer | string): Promise<string> {
  return new Promise(async (resolve, reject) => {
    try {
      const tempDir = path.join(process.cwd(), 'temp');
      await fs.ensureDir(tempDir);
      
      const timestamp = Date.now();
      const inputPath = path.join(tempDir, `input_${timestamp}.mp4`);
      const outputPath = path.join(tempDir, `thumbnail_${timestamp}.jpg`);

      // Salvar input se for buffer
      if (sourceType === 'buffer') {
        await fs.writeFile(inputPath, video as Buffer);
      } else if (sourceType === 'url') {
        // Baixar arquivo se for URL
        const response = await axios.get(video as string, { responseType: 'stream' });
        const writer = fs.createWriteStream(inputPath);
        response.data.pipe(writer);
        
        await new Promise((resolve, reject) => {
          writer.on('finish', () => resolve(undefined));
          writer.on('error', reject);
        });
      } else {
        // sourceType === 'file'
        const inputPath = video as string;
      }

      // Extrair thumbnail usando FFmpeg
      ffmpeg(inputPath)
        .screenshots({
          timestamps: ['00:00:01.000'],
          filename: `thumbnail_${timestamp}.jpg`,
          folder: tempDir,
          size: '320x240'
        })
        .on('end', async () => {
          try {
            const thumbnailBuffer = await fs.readFile(outputPath);
            const base64 = thumbnailBuffer.toString('base64');
            
            // Limpar arquivos temporários
            if (sourceType !== 'file') {
              await fs.remove(inputPath);
            }
            await fs.remove(outputPath);
            
            resolve(`data:image/jpeg;base64,${base64}`);
          } catch (error) {
            reject(error);
          }
        })
        .on('error', async (error) => {
          // Limpar arquivos temporários em caso de erro
          try {
            if (sourceType !== 'file') {
              await fs.remove(inputPath);
            }
            await fs.remove(outputPath);
          } catch {}
          reject(error);
        });
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Redimensiona imagem para WhatsApp
 */
export async function resizeImageForWhatsApp(imageBuffer: Buffer, maxSize: number = 512): Promise<Buffer> {
  return new Promise(async (resolve, reject) => {
    try {
      const tempDir = path.join(process.cwd(), 'temp');
      await fs.ensureDir(tempDir);
      
      const timestamp = Date.now();
      const inputPath = path.join(tempDir, `input_${timestamp}.jpg`);
      const outputPath = path.join(tempDir, `resized_${timestamp}.jpg`);

      // Salvar imagem de entrada
      await fs.writeFile(inputPath, imageBuffer);

      // Redimensionar usando FFmpeg
      ffmpeg(inputPath)
        .size(`${maxSize}x${maxSize}`)
        .outputOptions(['-vf', 'scale=iw*min(512/iw\\,512/ih):ih*min(512/iw\\,512/ih)'])
        .output(outputPath)
        .on('end', async () => {
          try {
            const resizedBuffer = await fs.readFile(outputPath);
            
            // Limpar arquivos temporários
            await fs.remove(inputPath);
            await fs.remove(outputPath);
            
            resolve(resizedBuffer);
          } catch (error) {
            reject(error);
          }
        })
        .on('error', async (error) => {
          // Limpar arquivos temporários em caso de erro
          try {
            await fs.remove(inputPath);
            await fs.remove(outputPath);
          } catch {}
          reject(error);
        })
        .run();
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Converte imagem para formato WebP
 */
export async function convertImageToWebP(imageBuffer: Buffer): Promise<Buffer> {
  return new Promise(async (resolve, reject) => {
    try {
      const tempDir = path.join(process.cwd(), 'temp');
      await fs.ensureDir(tempDir);
      
      const timestamp = Date.now();
      const inputPath = path.join(tempDir, `input_${timestamp}.jpg`);
      const outputPath = path.join(tempDir, `output_${timestamp}.webp`);

      // Salvar imagem de entrada
      await fs.writeFile(inputPath, imageBuffer);

      // Converter para WebP usando FFmpeg
      ffmpeg(inputPath)
        .outputOptions(['-c:v libwebp', '-quality 80'])
        .output(outputPath)
        .on('end', async () => {
          try {
            const webpBuffer = await fs.readFile(outputPath);
            
            // Limpar arquivos temporários
            await fs.remove(inputPath);
            await fs.remove(outputPath);
            
            resolve(webpBuffer);
          } catch (error) {
            reject(error);
          }
        })
        .on('error', async (error) => {
          // Limpar arquivos temporários em caso de erro
          try {
            await fs.remove(inputPath);
            await fs.remove(outputPath);
          } catch {}
          reject(error);
        })
        .run();
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Baixa arquivo de uma URL e retorna como Buffer
 */
export async function downloadFile(url: string): Promise<Buffer> {
  try {
    const response = await axios.get(url, {
      responseType: 'arraybuffer',
      timeout: 120000, // 120 segundos (2 minutos)
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });
    
    return Buffer.from(response.data);
  } catch (error) {
    throw new Error(`Erro ao baixar arquivo: ${error}`);
  }
}

/**
 * Limpa arquivos temporários antigos
 */
export async function cleanupTempFiles(): Promise<void> {
  try {
    const tempDir = path.join(process.cwd(), 'temp');
    
    if (await fs.pathExists(tempDir)) {
      const files = await fs.readdir(tempDir);
      const now = Date.now();
      const maxAge = 24 * 60 * 60 * 1000; // 24 horas
      
      for (const file of files) {
        const filePath = path.join(tempDir, file);
        const stats = await fs.stat(filePath);
        
        if (now - stats.mtime.getTime() > maxAge) {
          await fs.remove(filePath);
        }
      }
    }
  } catch (error) {
    console.error('[cleanupTempFiles] Erro:', error);
  }
}

/**
 * Verifica se FFmpeg está disponível
 */
export async function checkFFmpeg(): Promise<boolean> {
  try {
    await exec('ffmpeg -version');
    return true;
  } catch {
    return false;
  }
}
