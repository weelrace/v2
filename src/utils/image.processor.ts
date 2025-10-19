import sharp from 'sharp';
import fs from 'fs-extra';
import path from 'path';

interface ImageProcessingOptions {
  width?: number;
  height?: number;
  quality?: number;
  format?: "png" | "jpeg" | "webp";
  type?: "resize" | "contain" | "cover" | "circle" | "circle-bg";
}

export async function processImage(
  buffer: Buffer,
  options: ImageProcessingOptions = {}
): Promise<Buffer> {
  const {
    width = 512,
    height = 512,
    format = "png",
    type = "resize"
  } = options;

  try {
    // Usar Sharp para processamento de imagem (mais confiável)
    const sharpInstance = sharp(buffer);

    // Processar conforme tipo
    switch (type) {
      case "resize":
        sharpInstance.resize(width, height);
        break;
      case "contain":
        sharpInstance.resize(width, height, {
          fit: 'inside',
          withoutEnlargement: true
        });
        break;
      case "cover":
        sharpInstance.resize(width, height, {
          fit: 'cover'
        });
        break;
      case "circle":
        const radius = Math.min(width, height) / 2;
        
        sharpInstance
          .resize(width, height)
          .composite([{
            input: Buffer.from(`
              <svg width="${width}" height="${height}">
                <defs>
                  <clipPath id="circle">
                    <circle cx="${width/2}" cy="${height/2}" r="${radius}"/>
                  </clipPath>
                </defs>
              </svg>
            `),
            blend: 'dest-in'
          }]);
        break;
      case "circle-bg":
        const radiusBg = Math.min(width, height) / 2;
        
        sharpInstance
          .resize(width, height)
          .composite([{
            input: Buffer.from(`
              <svg width="${width}" height="${height}">
                <circle cx="${width/2}" cy="${height/2}" r="${radiusBg}" fill="white"/>
                <defs>
                  <clipPath id="circle">
                    <circle cx="${width/2}" cy="${height/2}" r="${radiusBg}"/>
                  </clipPath>
                </defs>
              </svg>
            `),
            blend: 'dest-over'
          }]);
        break;
      default:
        sharpInstance.resize(width, height);
    }

    // Retornar buffer no formato solicitado
    switch (format) {
      case "jpeg":
        return await sharpInstance.jpeg({ quality: options.quality || 90 }).toBuffer();
      case "webp":
        return await sharpInstance.webp({ quality: options.quality || 90 }).toBuffer();
      default:
        return await sharpInstance.png({ quality: options.quality }).toBuffer();
    }
  } catch (err) {
    console.error("Erro no processImage:", err);
    throw err;
  }
}

export class ImageProcessor {
    static async processImage(
        buffer: Buffer, 
        options: ImageProcessingOptions = {}
    ): Promise<Buffer> {
        try {
            // Usar Sharp como método principal
            return await this.processWithSharp(buffer, options);
        } catch (sharpError) {
            console.warn('[ImageProcessor] Sharp falhou, retornando buffer original:', sharpError);
            // Fallback: retornar buffer original
            return buffer;
        }
    }

    private static async processWithSharp(
        buffer: Buffer, 
        options: ImageProcessingOptions
    ): Promise<Buffer> {
        const sharpInstance = sharp(buffer);

        switch (options.type) {
            case 'resize':
                sharpInstance.resize(options.width || 512, options.height || 512);
                break;
            case 'contain':
                sharpInstance.resize(options.width || 512, options.height || 512, {
                    fit: 'inside',
                    withoutEnlargement: true
                });
                break;
            case 'cover':
                sharpInstance.resize(options.width || 512, options.height || 512, {
                    fit: 'cover'
                });
                break;
            case 'circle':
                const width = options.width || 512;
                const height = options.height || 512;
                const radius = Math.min(width, height) / 2;
                
                sharpInstance
                    .resize(width, height)
                    .composite([{
                        input: Buffer.from(`
                            <svg width="${width}" height="${height}">
                                <defs>
                                    <clipPath id="circle">
                                        <circle cx="${width/2}" cy="${height/2}" r="${radius}"/>
                                    </clipPath>
                                </defs>
                            </svg>
                        `),
                        blend: 'dest-in'
                    }]);
                break;
            case 'circle-bg':
                const widthBg = options.width || 512;
                const heightBg = options.height || 512;
                const radiusBg = Math.min(widthBg, heightBg) / 2;
                
                sharpInstance
                    .resize(widthBg, heightBg)
                    .composite([{
                        input: Buffer.from(`
                            <svg width="${widthBg}" height="${heightBg}">
                                <circle cx="${widthBg/2}" cy="${heightBg/2}" r="${radiusBg}" fill="white"/>
                                <defs>
                                    <clipPath id="circle">
                                        <circle cx="${widthBg/2}" cy="${heightBg/2}" r="${radiusBg}"/>
                                    </clipPath>
                                </defs>
                            </svg>
                        `),
                        blend: 'dest-over'
                    }]);
                break;
        }

        return await sharpInstance
            .png({ quality: options.quality })
            .toBuffer();
    }
}
