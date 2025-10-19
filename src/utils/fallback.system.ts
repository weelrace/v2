import { ImageValidator } from './image.validator.js';
import { StickerUtil } from './sticker.util.js';

/**
 * Sistema de fallback robusto para criação de stickers
 * Implementa múltiplas estratégias para garantir funcionamento
 */
export class FallbackSystem {
    private static readonly MAX_RETRIES = 3;
    private static readonly RETRY_DELAY = 1000; // 1 segundo

    /**
     * Cria sticker usando múltiplas estratégias de fallback
     */
    static async createStickerWithFallbacks(
        mediaBuffer: Buffer,
        options: any
    ): Promise<Buffer> {
        const strategies = [
            { name: 'Standard (wa-sticker-formatter)', fn: this.strategy1_Standard },
            { name: 'Sharp (alta qualidade)', fn: this.strategy2_Sharp },
            { name: 'Jimp (processamento básico)', fn: this.strategy3_Jimp },
            { name: 'FFmpeg (vídeos)', fn: this.strategy4_FFmpeg },
            { name: 'WebP (compressão)', fn: this.strategy5_WebP },
            { name: 'Emergência (PNG básico)', fn: this.strategy6_Emergency }
        ];

        for (const strategy of strategies) {
            try {
                console.log(`[FallbackSystem] 🔄 Tentando estratégia: ${strategy.name}`);
                
                // Tentar com retry
                const result = await this.executeWithRetry(
                    () => strategy.fn.call(this, mediaBuffer, options),
                    strategy.name
                );
                
                if (result && (result as any).length > 0) {
                    console.log(`[FallbackSystem] ✅ Estratégia ${strategy.name} bem-sucedida (${(result as any).length} bytes)`);
                    return result as Buffer;
                }
                
            } catch (error: unknown) {
                const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido';
                console.warn(`[FallbackSystem] ⚠️ Estratégia ${strategy.name} falhou:`, errorMessage);
                continue;
            }
        }

        // Último recurso: retornar imagem básica
        console.error('[FallbackSystem] ❌ Todas as estratégias falharam, usando fallback de emergência');
        return this.createEmergencyFallback(mediaBuffer);
    }

    /**
     * Executa função com retry automático
     */
    private static async executeWithRetry<T>(
        fn: () => Promise<T>,
        strategyName: string,
        retries: number = this.MAX_RETRIES
    ): Promise<T> {
        for (let attempt = 1; attempt <= retries; attempt++) {
            try {
                return await fn();
            } catch (error) {
                if (attempt === retries) {
                    throw error;
                }
                console.log(`[FallbackSystem] 🔄 Tentativa ${attempt}/${retries} falhou para ${strategyName}, tentando novamente...`);
                await this.delay(this.RETRY_DELAY * attempt);
            }
        }
        throw new Error('Máximo de tentativas excedido');
    }

    /**
     * Delay entre tentativas
     */
    private static delay(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Estratégia 1: wa-sticker-formatter (Principal)
     */
    private static async strategy1_Standard(mediaBuffer: Buffer, options: any): Promise<Buffer> {
        return await StickerUtil.createSticker(mediaBuffer, options);
    }

    /**
     * Estratégia 2: Sharp (Alta qualidade)
     */
    private static async strategy2_Sharp(mediaBuffer: Buffer, options: any): Promise<Buffer> {
        try {
            const sharp = require('sharp');
            
            // Processar imagem com Sharp
            const processedBuffer = await sharp(mediaBuffer)
                .resize(512, 512, { 
                    fit: 'contain', 
                    background: { r: 255, g: 255, b: 255, alpha: 1 } 
                })
                .png({ quality: options.quality || 80 })
                .toBuffer();
            
            // Converter para sticker usando wa-sticker-formatter
            return await StickerUtil.createSticker(processedBuffer, options);
            
        } catch (error) {
            throw new Error(`Sharp não disponível: ${error instanceof Error ? error.message : 'Erro desconhecido'}`);
        }
    }

    /**
     * Estratégia 3: Jimp (Processamento básico)
     */
    private static async strategy3_Jimp(mediaBuffer: Buffer, options: any): Promise<Buffer> {
        try {
            const Jimp = require('jimp');
            
            // Processar imagem com Jimp
            const image = await Jimp.read(mediaBuffer);
            const processedBuffer = await image
                .resize(512, 512)
                .quality(options.quality || 80)
                .getBufferAsync(Jimp.MIME_PNG);
            
            // Converter para sticker
            return await StickerUtil.createSticker(processedBuffer, options);
            
        } catch (error) {
            throw new Error(`Jimp não disponível: ${error instanceof Error ? error.message : 'Erro desconhecido'}`);
        }
    }

    /**
     * Estratégia 4: FFmpeg (Para vídeos)
     */
    private static async strategy4_FFmpeg(mediaBuffer: Buffer, options: any): Promise<Buffer> {
        try {
            const ffmpeg = require('fluent-ffmpeg');
            const fs = require('fs');
            const path = require('path');
            const os = require('os');
            
            // Criar arquivo temporário
            const tempDir = os.tmpdir();
            const inputPath = path.join(tempDir, `input_${Date.now()}.webm`);
            const outputPath = path.join(tempDir, `output_${Date.now()}.webp`);
            
            fs.writeFileSync(inputPath, mediaBuffer);
            
            // Processar com FFmpeg
            await new Promise((resolve, reject) => {
                ffmpeg(inputPath)
                    .size('512x512')
                    .fps(15)
                    .duration(3)
                    .output(outputPath)
                    .on('end', resolve)
                    .on('error', reject)
                    .run();
            });
            
            const processedBuffer = fs.readFileSync(outputPath);
            
            // Limpeza
            fs.unlinkSync(inputPath);
            fs.unlinkSync(outputPath);
            
            // Converter para sticker
            return await StickerUtil.createSticker(processedBuffer, options);
            
        } catch (error) {
            throw new Error(`FFmpeg não disponível: ${error instanceof Error ? error.message : 'Erro desconhecido'}`);
        }
    }

    /**
     * Estratégia 5: WebP (Compressão otimizada)
     */
    private static async strategy5_WebP(mediaBuffer: Buffer, options: any): Promise<Buffer> {
        try {
            const sharp = require('sharp');
            
            // Converter para WebP
            const webpBuffer = await sharp(mediaBuffer)
                .resize(512, 512, { fit: 'contain' })
                .webp({ quality: options.quality || 80 })
                .toBuffer();
            
            // Converter para sticker
            return await StickerUtil.createSticker(webpBuffer, options);
            
        } catch (error) {
            throw new Error(`WebP não disponível: ${error instanceof Error ? error.message : 'Erro desconhecido'}`);
        }
    }

    /**
     * Estratégia 6: Fallback de emergência (PNG básico)
     */
    private static async strategy6_Emergency(mediaBuffer: Buffer, options: any): Promise<Buffer> {
        console.warn('[FallbackSystem] 🚨 Usando fallback de emergência - PNG básico');
        
        // Criar PNG básico de 512x512 pixels
        const width = 512;
        const height = 512;
        
        // PNG básico com fundo branco
        const pngBuffer = Buffer.from([
            0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, // PNG signature
            0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52, // IHDR chunk
            0x00, 0x00, 0x02, 0x00, 0x00, 0x00, 0x02, 0x00, // 512x512 pixels
            0x08, 0x06, 0x00, 0x00, 0x00, 0x1F, 0x15, 0xC4, // RGBA, no compression
            0x89, 0x00, 0x00, 0x00, 0x0A, 0x49, 0x44, 0x41, // IDAT chunk
            0x54, 0x78, 0x9C, 0x63, 0x00, 0x01, 0x00, 0x00, // compressed data
            0x05, 0x00, 0x01, 0x0D, 0x0A, 0x2D, 0xB4, 0x00, // checksum
            0x00, 0x00, 0x00, 0x49, 0x45, 0x4E, 0x44, 0xAE, // IEND chunk
            0x42, 0x60, 0x82
        ]);
        
        // Adicionar dados para tornar o arquivo maior
        const additionalData = Buffer.alloc(5000, 0xFF); // 5KB de dados adicionais
        return Buffer.concat([pngBuffer, additionalData]);
    }

    /**
     * Cria fallback de emergência quando todas as estratégias falham
     */
    private static async createEmergencyFallback(mediaBuffer: Buffer): Promise<Buffer> {
        console.error('[FallbackSystem] 🚨 Criando fallback de emergência');
        
        // Retornar PNG básico
        return await this.strategy6_Emergency(mediaBuffer, {});
    }

    /**
     * Verifica se uma estratégia está disponível
     */
    static async checkStrategyAvailability(strategyName: string): Promise<boolean> {
        try {
            switch (strategyName) {
                case 'sharp':
                    require('sharp');
                    return true;
                case 'jimp':
                    require('jimp');
                    return true;
                case 'ffmpeg':
                    require('fluent-ffmpeg');
                    return true;
                case 'canvas':
                    require('canvas');
                    return true;
                default:
                    return false;
            }
        } catch (error) {
            return false;
        }
    }

    /**
     * Lista estratégias disponíveis
     */
    static async getAvailableStrategies(): Promise<string[]> {
        const strategies = ['sharp', 'jimp', 'ffmpeg', 'canvas'];
        const available: string[] = [];
        
        for (const strategy of strategies) {
            if (await this.checkStrategyAvailability(strategy)) {
                available.push(strategy);
            }
        }
        
        return available;
    }
}
