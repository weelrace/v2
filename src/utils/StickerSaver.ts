import fs from 'fs';
import path from 'path';
import { downloadMediaMessage } from '@whiskeysockets/baileys';
import { proto } from '@whiskeysockets/baileys';

/**
 * 💾 SALVADOR DE FIGURINHAS PERSONALIZADAS
 * 
 * Salva figurinhas de mensagens respondidas para usar em comandos
 */
export class StickerSaver {
  private static readonly STICKERS_PATH = './media/figs';
  private static readonly GROUP_STICKERS_PATH = './media/figs/grupos';

  /**
   * 💾 Salva figurinha de uma mensagem respondida
   */
  static async saveStickerFromMessage(
    message: proto.IWebMessageInfo,
    groupJid: string,
    type: 'banir' | 'remover'
  ): Promise<boolean> {
    try {
      // Verificar se a mensagem tem figurinha
      const hasSticker = !!(
        message.message?.stickerMessage ||
        message.message?.imageMessage ||
        message.message?.videoMessage
      );

      if (!hasSticker) {
        console.log('⚠️ [StickerSaver] Mensagem não contém figurinha');
        return false;
      }

      // Criar diretórios se não existirem
      this.ensureDirectoriesExist();

      // Baixar a mídia
      const mediaBuffer = await downloadMediaMessage(message, 'buffer', {});
      if (!mediaBuffer) {
        console.log('⚠️ [StickerSaver] Não foi possível baixar a mídia');
        return false;
      }

      // Determinar extensão baseada no tipo de mídia
      let extension = '.webp';
      if (message.message?.imageMessage) {
        extension = '.jpg';
      } else if (message.message?.videoMessage) {
        extension = '.mp4';
      }

      // Nome do arquivo: tipo_grupo_timestamp
      const groupId = groupJid.split('@')[0];
      const timestamp = Date.now();
      const fileName = `${type}_${groupId}_${timestamp}${extension}`;
      const filePath = path.join(this.GROUP_STICKERS_PATH, fileName);

      // Salvar arquivo
      fs.writeFileSync(filePath, mediaBuffer);

      console.log(`✅ [StickerSaver] Figurinha salva: ${fileName}`);
      return true;

    } catch (error) {
      console.error('❌ [StickerSaver] Erro ao salvar figurinha:', error);
      return false;
    }
  }

  /**
   * 📁 Garante que os diretórios existam
   */
  private static ensureDirectoriesExist(): void {
    if (!fs.existsSync(this.STICKERS_PATH)) {
      fs.mkdirSync(this.STICKERS_PATH, { recursive: true });
    }
    if (!fs.existsSync(this.GROUP_STICKERS_PATH)) {
      fs.mkdirSync(this.GROUP_STICKERS_PATH, { recursive: true });
    }
  }

  /**
   * 🎭 Obtém figurinha personalizada do grupo
   */
  static getGroupSticker(groupJid: string, type: 'banir' | 'remover'): string | null {
    try {
      const groupId = groupJid.split('@')[0];
      const files = fs.readdirSync(this.GROUP_STICKERS_PATH);
      
      // Procurar figurinha mais recente do grupo e tipo
      const groupStickers = files
        .filter(file => file.startsWith(`${type}_${groupId}_`))
        .sort((a, b) => {
          const timestampA = parseInt(a.split('_')[2].split('.')[0]);
          const timestampB = parseInt(b.split('_')[2].split('.')[0]);
          return timestampB - timestampA; // Mais recente primeiro
        });

      if (groupStickers.length > 0) {
        const latestSticker = path.join(this.GROUP_STICKERS_PATH, groupStickers[0]);
        console.log(`🎭 [StickerSaver] Usando figurinha personalizada: ${groupStickers[0]}`);
        return latestSticker;
      }

      return null;
    } catch (error) {
      console.error('❌ [StickerSaver] Erro ao obter figurinha do grupo:', error);
      return null;
    }
  }

  /**
   * 📋 Lista figurinhas salvas do grupo
   */
  static listGroupStickers(groupJid: string): string[] {
    try {
      const groupId = groupJid.split('@')[0];
      const files = fs.readdirSync(this.GROUP_STICKERS_PATH);
      
      return files.filter(file => file.startsWith(`${groupId}_`));
    } catch (error) {
      console.error('❌ [StickerSaver] Erro ao listar figurinhas do grupo:', error);
      return [];
    }
  }
}
