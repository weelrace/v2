/**
 * MediaUtils - Utilitários para Processamento de Mídia
 * Sistema de Processamento de Imagens para Perfis
 */

import { WASocket, proto, downloadMediaMessage } from '@whiskeysockets/baileys';
import Logger from '@/utils/Logger';
import sharp from 'sharp';

export class MediaUtils {
    /**
     * Baixar mídia de uma mensagem
     */
    static async downloadMedia(
        sock: WASocket,
        mediaMessage: any
    ): Promise<Buffer | null> {
        try {
            if (!mediaMessage) {
                Logger.warn('Mensagem de mídia não fornecida');
                return null;
            }

            const stream = await downloadMediaMessage(mediaMessage, 'stream', {});
            if (!stream) {
                Logger.warn('Stream de mídia não disponível');
                return null;
            }

            const chunks: Buffer[] = [];
            for await (const chunk of stream) {
                chunks.push(chunk);
            }

            const buffer = Buffer.concat(chunks);
            Logger.debug('Mídia baixada com sucesso', { 
                size: buffer.length,
                type: mediaMessage.mimetype 
            });

            return buffer;

        } catch (error) {
            Logger.error('Erro ao baixar mídia', { error });
            return null;
        }
    }

    /**
     * Processar e otimizar imagem para perfil
     */
    static async processProfileImage(imageBuffer: Buffer): Promise<Buffer> {
        try {
            const processedBuffer = await sharp(imageBuffer)
                .resize(512, 512, { 
                    fit: 'inside', 
                    withoutEnlargement: true 
                })
                .jpeg({ quality: 85 })
                .toBuffer();

            Logger.debug('Imagem processada', { 
                originalSize: imageBuffer.length,
                processedSize: processedBuffer.length,
                compression: ((1 - processedBuffer.length / imageBuffer.length) * 100).toFixed(2) + '%'
            });

            return processedBuffer;

        } catch (error) {
            Logger.error('Erro ao processar imagem', { error });
            return imageBuffer; // Retornar original em caso de erro
        }
    }

    /**
     * Validar tipo de mídia
     */
    static isValidImageType(mimetype: string): boolean {
        const validTypes = [
            'image/jpeg',
            'image/jpg', 
            'image/png',
            'image/webp',
            'image/gif'
        ];

        return validTypes.includes(mimetype?.toLowerCase() || '');
    }

    /**
     * Obter informações da imagem
     */
    static async getImageInfo(imageBuffer: Buffer): Promise<{
        width: number;
        height: number;
        format: string;
        size: number;
    } | null> {
        try {
            const metadata = await sharp(imageBuffer).metadata();
            
            return {
                width: metadata.width || 0,
                height: metadata.height || 0,
                format: metadata.format || 'unknown',
                size: imageBuffer.length
            };

        } catch (error) {
            Logger.error('Erro ao obter informações da imagem', { error });
            return null;
        }
    }

    /**
     * Redimensionar imagem mantendo proporção
     */
    static async resizeImage(
        imageBuffer: Buffer, 
        maxWidth: number = 512, 
        maxHeight: number = 512
    ): Promise<Buffer> {
        try {
            const resizedBuffer = await sharp(imageBuffer)
                .resize(maxWidth, maxHeight, { 
                    fit: 'inside', 
                    withoutEnlargement: true 
                })
                .jpeg({ quality: 85 })
                .toBuffer();

            return resizedBuffer;

        } catch (error) {
            Logger.error('Erro ao redimensionar imagem', { error });
            return imageBuffer;
        }
    }

    /**
     * Converter imagem para formato específico
     */
    static async convertImageFormat(
        imageBuffer: Buffer, 
        format: 'jpeg' | 'png' | 'webp' = 'jpeg'
    ): Promise<Buffer> {
        try {
            let sharpInstance = sharp(imageBuffer);

            switch (format) {
                case 'jpeg':
                    sharpInstance = sharpInstance.jpeg({ quality: 85 });
                    break;
                case 'png':
                    sharpInstance = sharpInstance.png({ quality: 85 });
                    break;
                case 'webp':
                    sharpInstance = sharpInstance.webp({ quality: 85 });
                    break;
            }

            const convertedBuffer = await sharpInstance.toBuffer();
            return convertedBuffer;

        } catch (error) {
            Logger.error('Erro ao converter formato da imagem', { error, format });
            return imageBuffer;
        }
    }

    /**
     * Criar thumbnail da imagem
     */
    static async createThumbnail(
        imageBuffer: Buffer, 
        size: number = 150
    ): Promise<Buffer> {
        try {
            const thumbnailBuffer = await sharp(imageBuffer)
                .resize(size, size, { 
                    fit: 'cover',
                    position: 'center'
                })
                .jpeg({ quality: 80 })
                .toBuffer();

            return thumbnailBuffer;

        } catch (error) {
            Logger.error('Erro ao criar thumbnail', { error, size });
            return imageBuffer;
        }
    }

    /**
     * Validar tamanho da imagem
     */
    static validateImageSize(imageBuffer: Buffer, maxSizeMB: number = 5): boolean {
        const maxSizeBytes = maxSizeMB * 1024 * 1024;
        return imageBuffer.length <= maxSizeBytes;
    }

    /**
     * Obter hash da imagem para detecção de duplicatas
     */
    static async getImageHash(imageBuffer: Buffer): Promise<string> {
        try {
            const crypto = require('crypto');
            return crypto.createHash('md5').update(imageBuffer).digest('hex');
        } catch (error) {
            Logger.error('Erro ao gerar hash da imagem', { error });
            return '';
        }
    }

    /**
     * Detectar se a imagem contém conteúdo inapropriado (placeholder)
     */
    static async detectInappropriateContent(imageBuffer: Buffer): Promise<boolean> {
        // TODO: Implementar detecção de conteúdo inapropriado
        // Por enquanto, sempre retorna false
        return false;
    }

    /**
     * Extrair metadados EXIF da imagem
     */
    static async extractExifData(imageBuffer: Buffer): Promise<any> {
        try {
            const metadata = await sharp(imageBuffer).metadata();
            return {
                exif: metadata.exif,
                iptc: metadata.iptc,
                xmp: metadata.xmp,
                icc: metadata.icc
            };
        } catch (error) {
            Logger.error('Erro ao extrair metadados EXIF', { error });
            return null;
        }
    }

    /**
     * Remover metadados EXIF da imagem (privacidade)
     */
    static async removeExifData(imageBuffer: Buffer): Promise<Buffer> {
        try {
            const cleanBuffer = await sharp(imageBuffer)
                .jpeg({ quality: 85 })
                .toBuffer();

            return cleanBuffer;

        } catch (error) {
            Logger.error('Erro ao remover metadados EXIF', { error });
            return imageBuffer;
        }
    }

    /**
     * Aplicar filtro à imagem
     */
    static async applyFilter(
        imageBuffer: Buffer, 
        filter: 'none' | 'blur' | 'sharpen' | 'grayscale' | 'sepia'
    ): Promise<Buffer> {
        try {
            let sharpInstance = sharp(imageBuffer);

            switch (filter) {
                case 'blur':
                    sharpInstance = sharpInstance.blur(1);
                    break;
                case 'sharpen':
                    sharpInstance = sharpInstance.sharpen();
                    break;
                case 'grayscale':
                    sharpInstance = sharpInstance.grayscale();
                    break;
                case 'sepia':
                    sharpInstance = sharpInstance.modulate({
                        saturation: 0.5,
                        brightness: 1.1
                    });
                    break;
                case 'none':
                default:
                    // Sem filtro
                    break;
            }

            const filteredBuffer = await sharpInstance.jpeg({ quality: 85 }).toBuffer();
            return filteredBuffer;

        } catch (error) {
            Logger.error('Erro ao aplicar filtro', { error, filter });
            return imageBuffer;
        }
    }
}
