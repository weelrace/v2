import axios from 'axios';

/**
 * 🎭 EMOJI UTIL
 * 
 * Utilitário para processamento e manipulação de emojis
 * Suporte a emoji mixing e validação
 */
export class EmojiUtil {
  private static readonly EMOJI_MIX_API = 'https://emojimix.com/api/v1/mix';
  private static readonly SUPPORTED_EMOJIS = [
    '😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂', '🙂', '🙃',
    '😉', '😊', '😇', '🥰', '😍', '🤩', '😘', '😗', '😚', '😙',
    '😋', '😛', '😜', '🤪', '😝', '🤑', '🤗', '🤭', '🤫', '🤔',
    '🤐', '🤨', '😐', '😑', '😶', '😏', '😒', '🙄', '😬', '🤥',
    '😌', '😔', '😪', '🤤', '😴', '😷', '🤒', '🤕', '🤢', '🤮',
    '🤧', '🥵', '🥶', '🥴', '😵', '🤯', '🤠', '🥳', '😎', '🤓',
    '🧐', '😕', '😟', '🙁', '☹️', '😮', '😯', '😲', '😳', '🥺',
    '😦', '😧', '😨', '😰', '😥', '😢', '😭', '😱', '😖', '😣',
    '😞', '😓', '😩', '😫', '🥱', '😤', '😡', '😠', '🤬', '😈',
    '👿', '💀', '☠️', '💩', '🤡', '👹', '👺', '👻', '👽', '👾',
    '🤖', '😺', '😸', '😹', '😻', '😼', '😽', '🙀', '😿', '😾'
  ];

  /**
   * 🎭 Mistura dois emojis usando API externa
   */
  static async mixEmojis(emoji1: string, emoji2: string): Promise<Buffer> {
    try {
      console.log(`[EmojiUtil] 🎭 Misturando emojis: ${emoji1} + ${emoji2}`);
      
      // Verificar se emojis são suportados
      if (!this.isEmojiSupported(emoji1) || !this.isEmojiSupported(emoji2)) {
        throw new Error('Emojis não suportados para mistura');
      }

      // Tentar API de emoji mixing
      try {
        const response = await axios.post(this.EMOJI_MIX_API, {
          emoji1: emoji1,
          emoji2: emoji2,
          format: 'png',
          size: 512
        }, {
          timeout: 30000,
          responseType: 'arraybuffer'
        });

        return response.data as Buffer;
      } catch (apiError) {
        console.warn('[EmojiUtil] ⚠️ API de emoji mixing indisponível, usando fallback');
        return await this.createEmojiMixFallback(emoji1, emoji2);
      }

    } catch (error) {
      console.error('[EmojiUtil] ❌ Erro ao misturar emojis:', error);
      throw error;
    }
  }

  /**
   * 🔍 Verifica se emoji é suportado para mistura
   */
  static isEmojiSupported(emoji: string): boolean {
    return this.SUPPORTED_EMOJIS.includes(emoji);
  }

  /**
   * 🎨 Cria emoji mix usando fallback local
   */
  private static async createEmojiMixFallback(emoji1: string, emoji2: string): Promise<Buffer> {
    try {
      console.log('[EmojiUtil] 🎨 Criando emoji mix local...');
      
      // Criar SVG com os emojis lado a lado
      const svg = `
        <svg width="512" height="512" xmlns="http://www.w3.org/2000/svg">
          <rect width="512" height="512" fill="white" rx="50"/>
          <text x="128" y="256" font-size="120" text-anchor="middle" dominant-baseline="middle">
            ${emoji1}
          </text>
          <text x="384" y="256" font-size="120" text-anchor="middle" dominant-baseline="middle">
            ${emoji2}
          </text>
          <text x="256" y="320" font-size="40" text-anchor="middle" dominant-baseline="middle" fill="#666">
            ${emoji1}+${emoji2}
          </text>
        </svg>
      `;

      // Converter SVG para PNG usando canvas (simulado)
      // Em produção, usar biblioteca real de conversão
      return Buffer.from(svg, 'utf-8');
      
    } catch (error) {
      console.error('[EmojiUtil] ❌ Erro no fallback:', error);
      throw error;
    }
  }

  /**
   * 📋 Lista combinações populares de emojis
   */
  static getPopularCombinations(): Array<{emojis: string[], description: string}> {
    return [
      { emojis: ['😀', '😍'], description: 'Alegre apaixonado' },
      { emojis: ['😂', '🤣'], description: 'Risada extrema' },
      { emojis: ['😘', '😍'], description: 'Beijo apaixonado' },
      { emojis: ['😎', '🔥'], description: 'Legal e quente' },
      { emojis: ['🤔', '😏'], description: 'Pensativo e malicioso' },
      { emojis: ['😊', '🥰'], description: 'Feliz e apaixonado' },
      { emojis: ['😭', '😂'], description: 'Chorando de rir' },
      { emojis: ['🤪', '😜'], description: 'Maluco e brincalhão' },
      { emojis: ['🥺', '😢'], description: 'Triste e choroso' },
      { emojis: ['🤗', '😊'], description: 'Abraço feliz' }
    ];
  }

  /**
   * 🎯 Valida se string contém emoji válido
   */
  static isValidEmoji(text: string): boolean {
    const emojiRegex = /[\u{1F600}-\u{1F64F}]|[\u{1F300}-\u{1F5FF}]|[\u{1F680}-\u{1F6FF}]|[\u{1F1E0}-\u{1F1FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u;
    return emojiRegex.test(text);
  }

  /**
   * 🔄 Extrai emojis de uma string
   */
  static extractEmojis(text: string): string[] {
    const emojiRegex = /[\u{1F600}-\u{1F64F}]|[\u{1F300}-\u{1F5FF}]|[\u{1F680}-\u{1F6FF}]|[\u{1F1E0}-\u{1F1FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu;
    return text.match(emojiRegex) || [];
  }

  /**
   * 🎨 Cria sticker de texto com emojis
   */
  static async createEmojiTextSticker(text: string): Promise<Buffer> {
    try {
      console.log('[EmojiUtil] 🎨 Criando sticker de texto com emojis...');
      
      const svg = `
        <svg width="512" height="512" xmlns="http://www.w3.org/2000/svg">
          <rect width="512" height="512" fill="white" rx="50"/>
          <text x="256" y="256" font-size="60" text-anchor="middle" dominant-baseline="middle" font-family="Arial, sans-serif">
            ${text}
          </text>
        </svg>
      `;

      return Buffer.from(svg, 'utf-8');
      
    } catch (error) {
      console.error('[EmojiUtil] ❌ Erro ao criar sticker de emoji:', error);
      throw error;
    }
  }
}
