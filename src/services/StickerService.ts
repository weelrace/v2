export class StickerService {
  static async createSticker(): Promise<Buffer> {
    // Implementação básica para compatibilidade
    console.log('[StickerService] Criando sticker básico');
    return Buffer.from('sticker-basic');
  }
}
