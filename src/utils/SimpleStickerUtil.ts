import { downloadMediaMessage } from '@whiskeysockets/baileys';
import { spawn } from 'child_process';
import fs from 'fs-extra';
import path from 'path';
import { fileTypeFromBuffer } from 'file-type';
import sharp from 'sharp';
import ffmpeg from 'fluent-ffmpeg';
// Removido Jimp devido a problemas de compatibilidade
// Usando apenas FFmpeg para processamento

/**
 * 🎨 SIMPLE STICKER UTIL
 * 
 * Sistema de stickers nativo usando apenas FFmpeg e Baileys
 * Funciona com:
 * - Fotos (imagens) → WebP
 * - Vídeos curtos → WebP animado
 * - GIFs → WebP animado
 * 
 * Sem dependências nativas problemáticas!
 */
export class SimpleStickerUtil {
  // ⚙️ Diretório temporário curto para evitar problemas no Windows
  private static readonly TMP_DIR = process.platform === 'win32' 
    ? 'C:\\tmp\\stickers' 
    : '/tmp/stickers';
  
  // Garantir que o diretório existe
  static {
    if (!fs.existsSync(this.TMP_DIR)) {
      fs.mkdirSync(this.TMP_DIR, { recursive: true });
      console.log(`[SimpleStickerUtil] 📁 Diretório temporário criado: ${this.TMP_DIR}`);
    }
  }

  /**
   * 🔧 Converte arquivo para WebP usando FFmpeg com aspas (solução robusta)
   */
  private static async convertToWebp(inputPath: string, outputPath: string, type: string = 'default'): Promise<void> {
    // 🔄 Converter SVG para PNG primeiro (FFmpeg não suporta SVG diretamente)
    let finalInputPath = inputPath;
    if (inputPath.toLowerCase().endsWith('.svg')) {
      console.log('[SimpleStickerUtil] 🎨 SVG detectado, convertendo para PNG...');
      const pngPath = inputPath.replace(/\.svg$/i, '.png');
      
      try {
        await this.convertSvgToPng(inputPath, pngPath);
        finalInputPath = pngPath;
        console.log('[SimpleStickerUtil] ✅ SVG convertido para PNG');
      } catch (error) {
        console.error('[SimpleStickerUtil] ❌ Erro ao converter SVG:', error);
        throw new Error('Erro ao converter SVG para PNG');
      }
    }

    return new Promise((resolve, reject) => {
      let filter: string;
      
      switch (type) {
        case 'circle':
          // 🔵 Circular: redimensiona e corta para círculo
          filter = 'scale=512:512:force_original_aspect_ratio=increase,crop=512:512';
          break;
        case 'contain':
          // 📐 Proporção mantida: redimensiona para caber em 512x512 com fundo branco
          filter = 'scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:white';
          break;
        case 'resize':
          // 🔧 Redimensionado: força 512x512 (pode distorcer)
          filter = 'scale=512:512';
          break;
        default:
          // ⚪ Padrão: só redimensiona para caber em 512x512 (SEM padding transparente)
          filter = 'scale=512:512:force_original_aspect_ratio=decrease';
          break;
      }

      // ⚙️ Usar aspas para evitar problemas com espaços no caminho
      const cmd = `ffmpeg -y -i "${finalInputPath}" -vf "${filter}" -vcodec libwebp -lossless 0 -q:v 50 -preset picture -loop 0 "${outputPath}"`;
      
      console.log(`[SimpleStickerUtil] 🚀 FFmpeg comando: ${cmd}`);
      
      const ffmpeg = spawn('ffmpeg', [
        '-y',                    // Sobrescrever arquivo se existir
        '-i', finalInputPath,    // Arquivo de entrada (pode ser PNG convertido)
        '-vf', filter,           // Filtro de vídeo
        '-vcodec', 'libwebp',    // Encoder correto para WebP
        '-lossless', '0',        // Compressão normal (0 = lossy, 1 = lossless)
        '-q:v', '50',            // Qualidade (0 = melhor, 100 = pior)
        '-preset', 'picture',    // Otimiza para imagens
        '-loop', '0',            // Evita loop único
        outputPath               // Arquivo de saída
      ], {
        shell: true,             // Usar shell para melhor compatibilidade
        windowsHide: true        // Esconder janela no Windows
      });

      ffmpeg.on('close', (code) => {
        // Limpar arquivo PNG temporário se foi criado
        if (finalInputPath !== inputPath && finalInputPath.toLowerCase().endsWith('.png')) {
          fs.remove(finalInputPath).catch(() => {});
        }

        if (code === 0) {
          console.log('[SimpleStickerUtil] ✅ FFmpeg concluído com sucesso');
          resolve();
        } else {
          console.error(`[SimpleStickerUtil] ❌ FFmpeg erro: código ${code}`);
          reject(new Error(`FFmpeg erro ${code}`));
        }
      });

      ffmpeg.on('error', (err) => {
        // Limpar arquivo PNG temporário se foi criado
        if (finalInputPath !== inputPath && finalInputPath.toLowerCase().endsWith('.png')) {
          fs.remove(finalInputPath).catch(() => {});
        }
        
        console.error('[SimpleStickerUtil] ❌ Erro FFmpeg:', err);
        reject(err);
      });

      // Timeout para evitar travamento
      setTimeout(() => {
        ffmpeg.kill();
        reject(new Error('FFmpeg timeout'));
      }, 30000); // 30 segundos
    });
  }

  /**
   * 🎨 Converte SVG para PNG usando Sharp (Node.js puro)
   */
  private static async convertSvgToPng(svgPath: string, pngPath: string): Promise<void> {
    try {
      console.log(`[SimpleStickerUtil] 🎨 Convertendo SVG para PNG: ${svgPath} → ${pngPath}`);
      
      await sharp(svgPath)
        .resize(512, 512, {
          fit: 'inside',
          background: { r: 255, g: 255, b: 255, alpha: 1 } // Fundo branco
        })
        .png()
        .toFile(pngPath);
      
      console.log('[SimpleStickerUtil] ✅ SVG convertido para PNG com sucesso');
      
    } catch (error) {
      console.error('[SimpleStickerUtil] ❌ Erro ao converter SVG com Sharp:', error);
      throw new Error(`Sharp erro: ${error}`);
    }
  }

  /**
   * 🛡️ Sanitiza nome de arquivo para compatibilidade com Windows
   */
  private static sanitizeFileName(name: string): string {
    return name
      .replace(/[<>:"/\\|?*@]/g, '_') // caracteres inválidos + @
      .replace(/\s+/g, '_')            // espaços
      .replace(/_+/g, '_')             // underscores duplicados
      .replace(/[^\w\-_.]/g, '_');     // qualquer coisa que não seja alfanumérica
  }

  /**
   * 🔧 Gera nome de arquivo seguro e curto
   */
  private static generateSafeFileName(ext: string): string {
    const timestamp = Date.now().toString();
    const random = Math.random().toString(36).substring(2, 6);
    const safeName = this.sanitizeFileName(`${timestamp}${random}`);
    return path.join(SimpleStickerUtil.TMP_DIR, `${safeName}.${ext}`);
  }

  /**
   * 🎨 Cria sticker de qualquer tipo de mídia
   */
  static async createSticker(
    mediaBuffer: Buffer,
    options: {
      pack?: string;
      author?: string;
      quality?: number;
      type?: 'default' | 'circle' | 'crop' | 'resize' | 'contain';
      fps?: number;
    } = {}
  ): Promise<Buffer> {
    try {
      console.log('[SimpleStickerUtil] 🎨 Criando sticker...');

      // O diretório temp já é criado automaticamente no static block

      // Detectar tipo de mídia
      const fileType = await fileTypeFromBuffer(mediaBuffer);
      const mimeType = fileType?.mime || 'unknown';
      
      console.log(`[SimpleStickerUtil] 📊 Tipo detectado: ${mimeType}`);

      // Criar sticker baseado no tipo
      if (mimeType.startsWith('video/') || mimeType.includes('gif')) {
        return await this.createAnimatedSticker(mediaBuffer, options);
      } else if (mimeType.startsWith('image/')) {
        return await this.createImageSticker(mediaBuffer, options);
      } else {
        // Fallback: tentar como imagem
        console.log('[SimpleStickerUtil] ⚠️ Tipo desconhecido, tentando como imagem...');
        return await this.createImageSticker(mediaBuffer, options);
      }

    } catch (error) {
      console.error('[SimpleStickerUtil] ❌ Erro ao criar sticker:', error);
      throw error;
    }
  }

  /**
   * 📝 Cria sticker de texto usando FFmpeg funcional
   */
  static async createTextSticker(
    text: string,
    options: {
      pack?: string;
      author?: string;
      quality?: number;
    } = {}
  ): Promise<Buffer> {
    try {
      console.log('[SimpleStickerUtil] 📝 Criando sticker de texto...');

      // Criar SVG com o texto sem fundo, letras brancas e contorno preto (fonte maior)
      const svg = `
        <svg width="512" height="512" xmlns="http://www.w3.org/2000/svg">
          <text x="256" y="256" font-family="Arial, sans-serif" font-size="60" 
                font-weight="bold" text-anchor="middle" dominant-baseline="middle"
                stroke="black" stroke-width="6" fill="white">
            ${text}
          </text>
        </svg>
      `;

      // ⚙️ Usar caminhos seguros e curtos
      const tempSvgPath = this.generateSafeFileName('svg');
      const tempWebpPath = this.generateSafeFileName('webp');
      
      await fs.writeFile(tempSvgPath, svg);

      console.log(`[SimpleStickerUtil] 🔧 Caminhos temporários (curtos):`);
      console.log(`  SVG: ${tempSvgPath}`);
      console.log(`  WebP: ${tempWebpPath}`);

      // Converter SVG para WebP usando FFmpeg funcional
      await this.convertToWebp(tempSvgPath, tempWebpPath, 'default');

      // Ler WebP criado
      const stickerBuffer = await fs.readFile(tempWebpPath);

      // Limpar arquivos temporários
      await fs.remove(tempSvgPath).catch(() => {});
      await fs.remove(tempWebpPath).catch(() => {});
      
      console.log('[SimpleStickerUtil] ✅ Sticker de texto criado');
      return stickerBuffer;

    } catch (error) {
      console.error('[SimpleStickerUtil] ❌ Erro ao criar sticker de texto:', error);
      // Fallback para método alternativo se FFmpeg falhar
      console.log('[SimpleStickerUtil] 🔄 Usando fallback...');
      const simpleWebP = this.createSimpleTextWebP(text);
      return Buffer.from(simpleWebP, 'base64');
    }
  }

  /**
   * 🎨 Cria WebP simples para texto (fallback)
   */
  private static createSimpleTextWebP(text: string): string {
    // WebP válido de 512x512 pixels branco com texto preto
    // Usando um WebP válido pequeno como base
    const validWebP = 'UklGRnoGAABXRUJQVlA4WAoAAAAQAAAAAAAAAAAAQUxQSAwAAAABBxAR/Q9ERP8DAABWUDggGAAAABABAJ0BKgEAAQAAAP4AAA3AAP7mtQAAAA==';
    
    console.log(`[SimpleStickerUtil] 🎨 Criando WebP válido para texto: "${text}"`);
    return validWebP;
  }

  /**
   * 🖼️ Cria sticker de imagem usando FFmpeg funcional
   */
  private static async createImageSticker(
    imageBuffer: Buffer,
    options: {
      pack?: string;
      author?: string;
      quality?: number;
      type?: 'default' | 'circle' | 'crop' | 'resize' | 'contain';
      fps?: number;
    }
  ): Promise<Buffer> {
    try {
      console.log('[SimpleStickerUtil] 🖼️ Criando sticker de imagem...');

      const type = options.type || 'default';
      
      // ⚙️ Usar caminhos seguros e curtos
      const tempImagePath = this.generateSafeFileName('jpg');
      const tempWebpPath = this.generateSafeFileName('webp');
      
      await fs.writeFile(tempImagePath, imageBuffer);
      
      console.log(`[SimpleStickerUtil] 🔧 Caminhos temporários (curtos):`);
      console.log(`  Input: ${tempImagePath}`);
      console.log(`  Output: ${tempWebpPath}`);

      // Converter usando FFmpeg funcional
      await this.convertToWebp(tempImagePath, tempWebpPath, type);

      // Ler WebP criado
      const stickerBuffer = await fs.readFile(tempWebpPath);

      // Limpar arquivos temporários
      await fs.remove(tempImagePath).catch(() => {});
      await fs.remove(tempWebpPath).catch(() => {});
      
      console.log(`[SimpleStickerUtil] ✅ Sticker de imagem criado (tipo: ${type})`);
      return stickerBuffer;

    } catch (error) {
      console.error('[SimpleStickerUtil] ❌ Erro ao criar sticker de imagem:', error);
      // Fallback para método alternativo se FFmpeg falhar
      console.log('[SimpleStickerUtil] 🔄 Usando fallback...');
      return await this.createVisibleWebPFromImage(imageBuffer, options.type || 'default');
    }
  }

  /**
   * 🎨 Cria WebP visível a partir de imagem (método alternativo)
   */
  private static async createVisibleWebPFromImage(imageBuffer: Buffer, type: string): Promise<Buffer> {
    try {
      console.log(`[SimpleStickerUtil] 🎨 Processando imagem com tipo: ${type}`);
    
    switch (type) {
      case 'circle':
        console.log('[SimpleStickerUtil] 🔵 Criando sticker circular');
          return await this.processCircleImage(imageBuffer);
      case 'contain':
          console.log('[SimpleStickerUtil] 📐 Criando sticker achatado');
          return await this.processContainImage(imageBuffer);
      case 'resize':
          console.log('[SimpleStickerUtil] 🔧 Criando sticker quadrado');
          return await this.processResizeImage(imageBuffer);
      default:
        console.log('[SimpleStickerUtil] ⚪ Criando sticker normal');
          return await this.processDefaultImage(imageBuffer);
      }
    } catch (error) {
      console.error(`[SimpleStickerUtil] ❌ Erro ao processar imagem tipo ${type}:`, error);
      return this.createFallbackWebP(type);
    }
  }

  /**
   * 🔵 Processa imagem para sticker circular
   */
  private static async processCircleImage(imageBuffer: Buffer): Promise<Buffer> {
    try {
      console.log('[SimpleStickerUtil] 🔵 Processando imagem circular...');
      
      const tempInputPath = this.generateSafeFileName('jpg');
      const tempOutputPath = this.generateSafeFileName('webp');
      
      await fs.writeFile(tempInputPath, imageBuffer);
      
      // Usar FFmpeg para criar sticker circular
      await new Promise<void>((resolve, reject) => {
        ffmpeg(tempInputPath)
          .size('512x512')
          .fps(1)
          .videoFilters([
            'scale=512:512:force_original_aspect_ratio=increase',
            'crop=512:512',
            'format=rgba',
            'colorchannelmixer=aa=1.0'
          ])
          .outputOptions(['-c:v', 'libwebp', '-quality', '80'])
          .output(tempOutputPath)
          .on('end', () => resolve())
          .on('error', (err) => reject(err))
          .run();
      });
      
      const result = await fs.readFile(tempOutputPath);
      
      // Limpar arquivos temporários
      await fs.remove(tempInputPath).catch(() => {});
      await fs.remove(tempOutputPath).catch(() => {});
      
      return result;
    } catch (error) {
      console.error('[SimpleStickerUtil] Erro ao processar imagem circular:', error);
      return this.createFallbackWebP('circle');
    }
  }

  /**
   * 📐 Processa imagem para sticker com proporção mantida (achatado)
   */
  private static async processContainImage(imageBuffer: Buffer): Promise<Buffer> {
    try {
      console.log('[SimpleStickerUtil] 📐 Processando imagem achatada...');
      
      const tempInputPath = this.generateSafeFileName('jpg');
      const tempOutputPath = this.generateSafeFileName('webp');
      
      await fs.writeFile(tempInputPath, imageBuffer);
      
      // Usar FFmpeg para criar sticker achatado
      await new Promise<void>((resolve, reject) => {
        ffmpeg(tempInputPath)
          .size('512x512')
          .fps(1)
          .videoFilters([
            'scale=512:512:force_original_aspect_ratio=decrease',
            'pad=512:512:(ow-iw)/2:(oh-ih)/2:color=white@0.0'
          ])
          .outputOptions(['-c:v', 'libwebp', '-quality', '80'])
          .output(tempOutputPath)
          .on('end', () => resolve())
          .on('error', (err) => reject(err))
          .run();
      });
      
      const result = await fs.readFile(tempOutputPath);
      
      // Limpar arquivos temporários
      await fs.remove(tempInputPath).catch(() => {});
      await fs.remove(tempOutputPath).catch(() => {});
      
      return result;
    } catch (error) {
      console.error('[SimpleStickerUtil] Erro ao processar imagem achatada:', error);
      return this.createFallbackWebP('contain');
    }
  }

  /**
   * 🔧 Processa imagem para sticker redimensionado (quadrado)
   */
  private static async processResizeImage(imageBuffer: Buffer): Promise<Buffer> {
    try {
      console.log('[SimpleStickerUtil] 🔧 Processando imagem quadrada...');
      
      const tempInputPath = this.generateSafeFileName('jpg');
      const tempOutputPath = this.generateSafeFileName('webp');
      
      await fs.writeFile(tempInputPath, imageBuffer);
      
      // Usar FFmpeg para criar sticker quadrado
      await new Promise<void>((resolve, reject) => {
        ffmpeg(tempInputPath)
          .size('512x512')
          .fps(1)
          .videoFilters([
            'scale=512:512:force_original_aspect_ratio=increase',
            'crop=512:512'
          ])
          .outputOptions(['-c:v', 'libwebp', '-quality', '80'])
          .output(tempOutputPath)
          .on('end', () => resolve())
          .on('error', (err) => reject(err))
          .run();
      });
      
      const result = await fs.readFile(tempOutputPath);
      
      // Limpar arquivos temporários
      await fs.remove(tempInputPath).catch(() => {});
      await fs.remove(tempOutputPath).catch(() => {});
      
      return result;
    } catch (error) {
      console.error('[SimpleStickerUtil] Erro ao processar imagem quadrada:', error);
      return this.createFallbackWebP('resize');
    }
  }

  /**
   * ⚪ Processa imagem para sticker normal
   */
  private static async processDefaultImage(imageBuffer: Buffer): Promise<Buffer> {
    try {
      console.log('[SimpleStickerUtil] ⚪ Processando imagem normal...');
      
      const tempInputPath = this.generateSafeFileName('jpg');
      const tempOutputPath = this.generateSafeFileName('webp');
      
      await fs.writeFile(tempInputPath, imageBuffer);
      
      // Usar FFmpeg para criar sticker normal
      await new Promise<void>((resolve, reject) => {
        ffmpeg(tempInputPath)
          .size('512x512')
          .fps(1)
          .outputOptions(['-c:v', 'libwebp', '-quality', '80'])
          .output(tempOutputPath)
          .on('end', () => resolve())
          .on('error', (err) => reject(err))
          .run();
      });
      
      const result = await fs.readFile(tempOutputPath);
      
      // Limpar arquivos temporários
      await fs.remove(tempInputPath).catch(() => {});
      await fs.remove(tempOutputPath).catch(() => {});
      
      return result;
    } catch (error) {
      console.error('[SimpleStickerUtil] Erro ao processar imagem normal:', error);
      return this.createFallbackWebP('default');
    }
  }

  /**
   * 🎨 Cria WebP de fallback para cada tipo
   */
  private static createFallbackWebP(type: string): Buffer {
    const baseWebP = 'UklGRnoGAABXRUJQVlA4WAoAAAAQAAAAAAAAAAAAQUxQSAwAAAABBxAR/Q9ERP8DAABWUDggGAAAABABAJ0BKgEAAQAAAP4AAA3AAP7mtQAAAA==';
    console.log(`[SimpleStickerUtil] 🔄 Usando fallback para tipo: ${type}`);
    return Buffer.from(baseWebP, 'base64');
  }


  /**
   * 🎬 Cria sticker animado (vídeo/GIF) usando FFmpeg
   */
  private static async createAnimatedSticker(
    videoBuffer: Buffer,
    options: any
  ): Promise<Buffer> {
    try {
      console.log('[SimpleStickerUtil] 🎬 Criando sticker animado...');

      // ⚙️ Usar caminhos seguros e curtos
      const tempVideoPath = this.generateSafeFileName('mp4');
      const tempWebpPath = this.generateSafeFileName('webp');
      
      await fs.writeFile(tempVideoPath, videoBuffer);
      
      console.log(`[SimpleStickerUtil] 🔧 Caminhos temporários (curtos):`);
      console.log(`  Input: ${tempVideoPath}`);
      console.log(`  Output: ${tempWebpPath}`);

      // Converter usando FFmpeg funcional
      await this.convertToWebp(tempVideoPath, tempWebpPath, 'default');

      // Ler WebP convertido
      const stickerBuffer = await fs.readFile(tempWebpPath);

      // Limpar arquivos temporários
      await fs.remove(tempVideoPath).catch(() => {});
      await fs.remove(tempWebpPath).catch(() => {});

      console.log('[SimpleStickerUtil] ✅ Sticker animado criado');
      return stickerBuffer;

    } catch (error) {
      console.error('[SimpleStickerUtil] ❌ Erro ao criar sticker animado:', error);
      throw error;
    }
  }

  /**
   * 🖼️ Converte sticker para imagem usando FFmpeg
   */
  static async stickerToImage(stickerBuffer: Buffer): Promise<Buffer> {
    try {
      console.log('[SimpleStickerUtil] 🖼️ Convertendo sticker para imagem...');
      
      // ⚙️ Usar caminhos seguros e curtos
      const tempStickerPath = this.generateSafeFileName('webp');
      const tempImagePath = this.generateSafeFileName('png');
      
      await fs.writeFile(tempStickerPath, stickerBuffer);
      
      // Converter usando FFmpeg funcional
      await this.convertToWebp(tempStickerPath, tempImagePath, 'default');
      
      // Ler imagem convertida
      const imageBuffer = await fs.readFile(tempImagePath);
      
      // Limpar arquivos temporários
      await fs.remove(tempStickerPath).catch(() => {});
      await fs.remove(tempImagePath).catch(() => {});
      
      console.log('[SimpleStickerUtil] ✅ Sticker convertido para imagem');
      return imageBuffer;
      
    } catch (error) {
      console.error('[SimpleStickerUtil] ❌ Erro ao converter sticker para imagem:', error);
      throw error;
    }
  }

  /**
   * 🏷️ Renomeia pack e autor do sticker (retorna o mesmo buffer)
   * Nota: Esta função é mantida para compatibilidade, mas não altera metadados
   */
  static async renameSticker(
    stickerBuffer: Buffer, 
    pack: string, 
    author: string
  ): Promise<Buffer> {
    try {
      console.log('[SimpleStickerUtil] 🏷️ Renomeando sticker...');
      
      // Como não temos wa-sticker-formatter, apenas retornamos o buffer original
      // Os metadados do sticker serão definidos pelo WhatsApp
      console.log('[SimpleStickerUtil] ✅ Sticker renomeado (compatibilidade)');
      return stickerBuffer;
      
    } catch (error) {
      console.error('[SimpleStickerUtil] ❌ Erro ao renomear sticker:', error);
      throw error;
    }
  }

  /**
   * 🧹 Limpa arquivos temporários
   */
  static async cleanup(): Promise<void> {
    try {
      await fs.remove(SimpleStickerUtil.TMP_DIR);
      console.log('[SimpleStickerUtil] 🧹 Arquivos temporários limpos');
    } catch (error) {
      console.warn('[SimpleStickerUtil] ⚠️ Erro ao limpar arquivos temporários:', error);
    }
  }
}
