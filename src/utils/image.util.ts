import axios from 'axios';
import FormData from 'form-data';
import * as fs from 'fs-extra';
import * as path from 'path';

/**
 * Remove fundo de uma imagem usando API externa
 */
export async function removeBackground(imageBuffer: Buffer): Promise<Buffer> {
  try {
    const tempDir = path.join(process.cwd(), 'temp');
    await fs.ensureDir(tempDir);
    
    const timestamp = Date.now();
    const inputPath = path.join(tempDir, `input_${timestamp}.jpg`);
    const outputPath = path.join(tempDir, `output_${timestamp}.png`);

    // Salvar imagem de entrada
    await fs.writeFile(inputPath, imageBuffer);

    // Upload da imagem
    const formData = new FormData();
    formData.append('file', fs.createReadStream(inputPath));

    const uploadResponse = await axios.post(
      'https://download1.imageonline.co/ajax_upload_file.php',
      formData,
      {
        headers: {
          ...formData.getHeaders(),
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:125.0) Gecko/20100101 Firefox/125.0',
          'Accept': '*/*',
          'Origin': 'https://imageonline.co',
          'Connection': 'keep-alive',
          'Referer': 'https://imageonline.co/',
          'Sec-Fetch-Dest': 'empty',
          'Sec-Fetch-Mode': 'cors',
          'Sec-Fetch-Site': 'same-site'
        },
        timeout: 30000
      }
    );

    if (!uploadResponse.data.success) {
      throw new Error('Falha no upload da imagem');
    }

    const fileId = uploadResponse.data.file_id;

    // Remover fundo
    const removeBgResponse = await axios.post(
      'https://download1.imageonline.co/pngmaker.php',
      `file_id=${fileId}`,
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:125.0) Gecko/20100101 Firefox/125.0',
          'Accept': '*/*',
          'Origin': 'https://imageonline.co',
          'Connection': 'keep-alive',
          'Referer': 'https://imageonline.co/',
          'Sec-Fetch-Dest': 'empty',
          'Sec-Fetch-Mode': 'cors',
          'Sec-Fetch-Site': 'same-site'
        },
        timeout: 30000
      }
    );

    if (!removeBgResponse.data.success) {
      throw new Error('Falha na remoção do fundo');
    }

    // Baixar imagem processada
    const processedImageResponse = await axios.get(removeBgResponse.data.download_url, {
      responseType: 'arraybuffer',
      timeout: 30000
    });

    const processedBuffer = Buffer.from(processedImageResponse.data);

    // Limpar arquivos temporários
    await fs.remove(inputPath);
    await fs.remove(outputPath);

    return processedBuffer;
  } catch (error) {
    console.error('[removeBackground] Erro:', error);
    throw error;
  }
}

/**
 * Baixa imagem de uma URL
 */
export async function downloadImage(url: string): Promise<Buffer> {
  try {
    const response = await axios.get(url, {
      responseType: 'arraybuffer',
      timeout: 30000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'image/webp,image/apng,image/*,*/*;q=0.8',
        'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8',
        'Accept-Encoding': 'gzip, deflate, br',
        'DNT': '1',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1'
      }
    });

    return Buffer.from(response.data);
  } catch (error) {
    console.error('[downloadImage] Erro:', error);
    throw new Error(`Erro ao baixar imagem: ${error}`);
  }
}

/**
 * Valida se um buffer é uma imagem válida
 */
export function isValidImage(buffer: Buffer): boolean {
  // Verificar assinaturas de arquivos de imagem
  const signatures = [
    [0xFF, 0xD8, 0xFF], // JPEG
    [0x89, 0x50, 0x4E, 0x47], // PNG
    [0x47, 0x49, 0x46], // GIF
    [0x52, 0x49, 0x46, 0x46], // WEBP (RIFF)
    [0x42, 0x4D], // BMP
    [0x00, 0x00, 0x01, 0x00], // ICO
  ];

  for (const signature of signatures) {
    if (buffer.length >= signature.length) {
      let matches = true;
      for (let i = 0; i < signature.length; i++) {
        if (buffer[i] !== signature[i]) {
          matches = false;
          break;
        }
      }
      if (matches) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Detecta o tipo de imagem baseado no buffer
 */
export function detectImageType(buffer: Buffer): string {
  if (buffer.length < 4) return 'unknown';

  // JPEG
  if (buffer[0] === 0xFF && buffer[1] === 0xD8 && buffer[2] === 0xFF) {
    return 'jpeg';
  }

  // PNG
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4E && buffer[3] === 0x47) {
    return 'png';
  }

  // GIF
  if (buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46) {
    return 'gif';
  }

  // WEBP
  if (buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46) {
    return 'webp';
  }

  // BMP
  if (buffer[0] === 0x42 && buffer[1] === 0x4D) {
    return 'bmp';
  }

  // ICO
  if (buffer[0] === 0x00 && buffer[1] === 0x00 && buffer[2] === 0x01 && buffer[3] === 0x00) {
    return 'ico';
  }

  return 'unknown';
}

/**
 * Otimiza imagem para WhatsApp (redimensiona se necessário)
 */
export async function optimizeImageForWhatsApp(imageBuffer: Buffer, maxSize: number = 1024): Promise<Buffer> {
  try {
    const imageType = detectImageType(imageBuffer);
    
    if (!isValidImage(imageBuffer)) {
      throw new Error('Arquivo não é uma imagem válida');
    }

    // Se a imagem for muito grande, redimensionar
    if (imageBuffer.length > maxSize * 1024) { // maxSize em KB
      // Aqui você pode implementar redimensionamento usando uma biblioteca como sharp ou jimp
      // Por enquanto, retornamos o buffer original
      console.log(`[optimizeImageForWhatsApp] Imagem grande detectada: ${imageBuffer.length} bytes`);
    }

    return imageBuffer;
  } catch (error) {
    console.error('[optimizeImageForWhatsApp] Erro:', error);
    throw error;
  }
}

/**
 * Converte imagem para formato JPEG
 */
export async function convertToJpeg(imageBuffer: Buffer): Promise<Buffer> {
  try {
    const imageType = detectImageType(imageBuffer);
    
    if (imageType === 'jpeg') {
      return imageBuffer; // Já é JPEG
    }

    // Para outros formatos, você pode usar uma biblioteca como sharp ou jimp
    // Por enquanto, retornamos o buffer original
    console.log(`[convertToJpeg] Convertendo ${imageType} para JPEG`);
    
    return imageBuffer;
  } catch (error) {
    console.error('[convertToJpeg] Erro:', error);
    throw error;
  }
}

/**
 * Gera thumbnail de uma imagem
 */
export async function generateThumbnail(imageBuffer: Buffer, size: number = 150): Promise<Buffer> {
  try {
    // Implementação básica - você pode usar sharp ou jimp para redimensionamento real
    console.log(`[generateThumbnail] Gerando thumbnail ${size}x${size}`);
    
    // Por enquanto, retornamos o buffer original
    return imageBuffer;
  } catch (error) {
    console.error('[generateThumbnail] Erro:', error);
    throw error;
  }
}

/**
 * Valida URL de imagem
 */
export function isValidImageUrl(url: string): boolean {
  try {
    const urlObj = new URL(url);
    const pathname = urlObj.pathname.toLowerCase();
    
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.ico'];
    
    return imageExtensions.some(ext => pathname.endsWith(ext));
  } catch {
    return false;
  }
}

/**
 * Extrai metadados básicos de uma imagem
 */
export function extractImageMetadata(buffer: Buffer): { type: string; size: number; isValid: boolean } {
  return {
    type: detectImageType(buffer),
    size: buffer.length,
    isValid: isValidImage(buffer)
  };
}
