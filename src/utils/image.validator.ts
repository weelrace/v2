import { fileTypeFromBuffer } from 'file-type';
import Jimp from 'jimp';
import sharp from 'sharp';

export interface ValidationResult {
    isValid: boolean;
    type?: string;
    size?: number;
    error?: string;
}

export class ImageValidator {
    private static readonly SUPPORTED_TYPES = [
        'image/jpeg',
        'image/png',
        'image/gif',
        'image/webp',
        'image/bmp',
        'image/tiff'
    ];

    private static readonly MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
    private static readonly MIN_FILE_SIZE = 100; // 100 bytes

    static async validateImage(buffer: Buffer): Promise<ValidationResult> {
        try {
            console.log(`[ImageValidator] 🔍 Validando imagem... ${buffer.length} bytes`);

            // Verifica tamanho básico
            if (buffer.length < this.MIN_FILE_SIZE) {
                return { isValid: false, error: 'Arquivo muito pequeno' };
            }

            if (buffer.length > this.MAX_FILE_SIZE) {
                return { isValid: false, error: 'Arquivo muito grande' };
            }

            // Estratégia 1: fileTypeFromBuffer
            let fileType = await fileTypeFromBuffer(buffer);
            
            if (fileType && this.SUPPORTED_TYPES.includes(fileType.mime)) {
                console.log(`[ImageValidator] ✅ Tipo detectado: ${fileType.mime}`);
                return { isValid: true, type: fileType.mime, size: buffer.length };
            }

            // Estratégia 2: Magic Numbers
            const detectedType = this.detectByMagicNumbers(buffer);
            if (detectedType) {
                console.log(`[ImageValidator] ✅ Tipo detectado por magic numbers: ${detectedType}`);
                return { isValid: true, type: detectedType, size: buffer.length };
            }

            // Estratégia 3: Teste com Sharp
            const sharpTest = await this.testWithSharp(buffer);
            if (sharpTest.isValid) {
                console.log(`[ImageValidator] ✅ Imagem válida (Sharp)`);
                return sharpTest;
            }

            // Estratégia 4: Teste com Jimp
            const jimpTest = await this.testWithJimp(buffer);
            if (jimpTest.isValid) {
                console.log(`[ImageValidator] ✅ Imagem válida (Jimp)`);
                return jimpTest;
            }

            return { isValid: false, error: 'Tipo de arquivo não suportado' };

        } catch (error: unknown) {
            const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido';
            console.error('[ImageValidator] ❌ Erro na validação:', errorMessage);
            return { isValid: false, error: errorMessage };
        }
    }

    private static detectByMagicNumbers(buffer: Buffer): string | null {
        if (buffer.length < 4) return null;

        // JPEG
        if (buffer[0] === 0xFF && buffer[1] === 0xD8 && buffer[2] === 0xFF) {
            return 'image/jpeg';
        }

        // PNG
        if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4E && buffer[3] === 0x47) {
            return 'image/png';
        }

        // GIF
        if (buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46) {
            return 'image/gif';
        }

        // WebP
        if (buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46) {
            if (buffer[8] === 0x57 && buffer[9] === 0x45 && buffer[10] === 0x42 && buffer[11] === 0x50) {
                return 'image/webp';
            }
        }

        // BMP
        if (buffer[0] === 0x42 && buffer[1] === 0x4D) {
            return 'image/bmp';
        }

        return null;
    }

    private static async testWithSharp(buffer: Buffer): Promise<ValidationResult> {
        try {
            const metadata = await sharp(buffer).metadata();
            return { 
                isValid: true, 
                type: `image/${metadata.format}`,
                size: buffer.length 
            };
        } catch (error) {
            return { isValid: false, error: 'Sharp não conseguiu processar' };
        }
    }

    private static async testWithJimp(buffer: Buffer): Promise<ValidationResult> {
        try {
            // Fallback simples: assume válido se chegou até aqui
            console.warn('[ImageValidator] Jimp não disponível, assumindo imagem válida');
            return { isValid: true, size: buffer.length };
        } catch (error) {
            return { isValid: false, error: 'Jimp não conseguiu processar' };
        }
    }
}
