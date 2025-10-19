import fs from 'fs';
import path from 'path';
import { WASocket } from '@whiskeysockets/baileys';
import { StickerSaver } from './StickerSaver';

/**
 * 🎭 GERENCIADOR DE FIGURINHAS PADRÃO
 * 
 * Gerencia figurinhas padrão da pasta media/figs
 * Usado quando o grupo não tem figurinhas personalizadas configuradas
 */
export class DefaultStickerManager {
  private static readonly STICKERS_PATH = './assets/media/figs';
  
  // Mapeamento de tipos de figurinhas (agora com seleção aleatória)
  private static readonly STICKER_TYPES = {
    banir: ['banirremover.webp'], // Array para múltiplas figurinhas
    remover: ['banirremover.webp'], // Array para múltiplas figurinhas
    kick: ['banirremover.webp'] // Array para múltiplas figurinhas
  };

  /**
   * 🎭 Envia figurinha padrão baseada no tipo
   */
  static async sendDefaultSticker(
    sock: WASocket,
    groupJid: string,
    type: 'banir' | 'remover' | 'kick'
  ): Promise<boolean> {
    try {
      console.log(`🎭 [DefaultStickerManager] Tentando enviar figurinha do tipo: ${type}`);
      
      // 1. Tentar usar figurinha personalizada do grupo primeiro
      const stickerType = type === 'kick' ? 'banir' : type;
      const groupStickerPath = StickerSaver.getGroupSticker(groupJid, stickerType);
      if (groupStickerPath && fs.existsSync(groupStickerPath)) {
        console.log(`🎭 [DefaultStickerManager] Usando figurinha personalizada: ${groupStickerPath}`);
        const stickerBuffer = fs.readFileSync(groupStickerPath);
        await sock.sendMessage(groupJid, {
          sticker: stickerBuffer,
          mimetype: 'image/webp'
        });
        console.log(`✅ [DefaultStickerManager] Figurinha personalizada do grupo enviada: ${type}`);
        return true;
      }

      // 2. Se não tiver figurinha personalizada, usar seleção aleatória
      const randomSticker = this.getRandomSticker(type);
      if (!randomSticker) {
        console.log(`⚠️ [DefaultStickerManager] Nenhuma figurinha encontrada para o tipo: ${type}`);
        return false;
      }
      
      const stickerPath = path.join(this.STICKERS_PATH, randomSticker);
      console.log(`🎭 [DefaultStickerManager] Usando figurinha aleatória: ${randomSticker}`);
      
      // Verificar se o arquivo existe
      if (!fs.existsSync(stickerPath)) {
        console.log(`⚠️ [DefaultStickerManager] Figurinha não encontrada: ${stickerPath}`);
        return false;
      }

      console.log(`✅ [DefaultStickerManager] Figurinha encontrada, enviando...`);

      // Ler o arquivo da figurinha
      const stickerBuffer = fs.readFileSync(stickerPath);
      
      // Enviar figurinha
      await sock.sendMessage(groupJid, {
        sticker: stickerBuffer,
        mimetype: 'image/webp'
      });

      console.log(`✅ [DefaultStickerManager] Figurinha aleatória enviada com sucesso: ${randomSticker}`);
      return true;

    } catch (error) {
      console.error(`❌ [DefaultStickerManager] Erro ao enviar figurinha padrão:`, error);
      return false;
    }
  }

  /**
   * 🎲 Seleciona figurinha aleatória baseada no tipo
   */
  private static getRandomSticker(type: 'banir' | 'remover' | 'kick'): string | null {
    try {
      // Descobrir todas as figurinhas disponíveis na pasta
      const availableStickers = this.getAvailableStickers();
      
      if (availableStickers.length === 0) {
        console.log(`⚠️ [DefaultStickerManager] Nenhuma figurinha encontrada na pasta: ${this.STICKERS_PATH}`);
        return null;
      }
      
      // Filtrar figurinhas por tipo (baseado no nome do arquivo)
      const typeKeywords = {
        banir: ['banir', 'ban', 'kick', 'kickout', 'remove', 'remover'],
        remover: ['remover', 'remove', 'kick', 'kickout', 'banir', 'ban'],
        kick: ['kick', 'kickout', 'banir', 'ban', 'remove', 'remover']
      };
      
      const keywords = typeKeywords[type];
      const matchingStickers = availableStickers.filter(sticker => {
        const fileName = path.basename(sticker).toLowerCase();
        return keywords.some(keyword => fileName.includes(keyword));
      });
      
      // Se não encontrar figurinhas específicas, usar todas as disponíveis
      const stickersToUse = matchingStickers.length > 0 ? matchingStickers : availableStickers;
      
      // Selecionar aleatoriamente
      const randomIndex = Math.floor(Math.random() * stickersToUse.length);
      const selectedSticker = stickersToUse[randomIndex];
      
      console.log(`🎲 [DefaultStickerManager] Selecionada figurinha aleatória: ${path.basename(selectedSticker)}`);
      return path.basename(selectedSticker);
      
    } catch (error) {
      console.error(`❌ [DefaultStickerManager] Erro ao selecionar figurinha aleatória:`, error);
      return null;
    }
  }

  /**
   * 📁 Lista figurinhas disponíveis
   */
  static getAvailableStickers(): string[] {
    try {
      if (!fs.existsSync(this.STICKERS_PATH)) {
        return [];
      }
      
      return fs.readdirSync(this.STICKERS_PATH)
        .filter(file => file.endsWith('.webp') || file.endsWith('.png') || file.endsWith('.jpg'))
        .map(file => path.join(this.STICKERS_PATH, file));
    } catch (error) {
      console.error('❌ [DefaultStickerManager] Erro ao listar figurinhas:', error);
      return [];
    }
  }

  /**
   * ✅ Verifica se existe figurinha para o tipo especificado
   */
  static hasStickerForType(type: 'banir' | 'remover' | 'kick'): boolean {
    try {
      // Verificar se existe pelo menos uma figurinha para o tipo
      const randomSticker = this.getRandomSticker(type);
      return randomSticker !== null;
    } catch (error) {
      console.error(`❌ [DefaultStickerManager] Erro ao verificar figurinha para tipo ${type}:`, error);
      return false;
    }
  }
}
