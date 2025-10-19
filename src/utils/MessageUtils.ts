/**
 * Utilitários para Mensagens
 * Funções auxiliares para o MessageService
 */

import fs from 'fs';
import path from 'path';
// MessageService foi integrado - funcionalidade já está no UnifiedMessageService

export class MessageUtils {
  /**
   * Validar se arquivo existe e obter informações
   */
  static async validateMediaFile(filePath: string): Promise<any> {
    if (!fs.existsSync(filePath)) {
      throw new Error(`Arquivo não encontrado: ${filePath}`);
    }

    const buffer = fs.readFileSync(filePath);
    const fileName = path.basename(filePath);
    const mimetype = this.getMimeType(filePath);

    return {
      buffer,
      mimetype,
      fileName
    };
  }

  /**
   * Obter MIME type baseado na extensão do arquivo
   */
  static getMimeType(filePath: string): string {
    const ext = path.extname(filePath).toLowerCase();
    const mimeTypes: { [key: string]: string } = {
      '.pdf': 'application/pdf',
      '.doc': 'application/msword',
      '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      '.xls': 'application/vnd.ms-excel',
      '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      '.ppt': 'application/vnd.ms-powerpoint',
      '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      '.txt': 'text/plain',
      '.zip': 'application/zip',
      '.rar': 'application/x-rar-compressed',
      '.7z': 'application/x-7z-compressed',
      '.mp3': 'audio/mpeg',
      '.wav': 'audio/wav',
      '.ogg': 'audio/ogg',
      '.mp4': 'video/mp4',
      '.avi': 'video/x-msvideo',
      '.mov': 'video/quicktime',
      '.mkv': 'video/x-matroska',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.webp': 'image/webp',
      '.bmp': 'image/bmp',
      '.svg': 'image/svg+xml',
      '.webm': 'video/webm'
    };

    return mimeTypes[ext] || 'application/octet-stream';
  }

  /**
   * Validar tamanho do arquivo
   */
  static validateFileSize(filePath: string, maxSizeMB: number = 50): boolean {
    const stats = fs.statSync(filePath);
    const fileSizeInMB = stats.size / (1024 * 1024);
    return fileSizeInMB <= maxSizeMB;
  }

  /**
   * Formatar texto com markdown do WhatsApp
   */
  static formatText(text: string, options: {
    bold?: string[];
    italic?: string[];
    strikethrough?: string[];
    monospace?: string[];
  } = {}): string {
    let formattedText = text;

    // Aplicar negrito
    if (options.bold) {
      options.bold.forEach(word => {
        formattedText = formattedText.replace(
          new RegExp(`\\b${word}\\b`, 'gi'),
          `*${word}*`
        );
      });
    }

    // Aplicar itálico
    if (options.italic) {
      options.italic.forEach(word => {
        formattedText = formattedText.replace(
          new RegExp(`\\b${word}\\b`, 'gi'),
          `_${word}_`
        );
      });
    }

    // Aplicar tachado
    if (options.strikethrough) {
      options.strikethrough.forEach(word => {
        formattedText = formattedText.replace(
          new RegExp(`\\b${word}\\b`, 'gi'),
          `~${word}~`
        );
      });
    }

    // Aplicar monospace
    if (options.monospace) {
      options.monospace.forEach(word => {
        formattedText = formattedText.replace(
          new RegExp(`\\b${word}\\b`, 'gi'),
          `\`${word}\``
        );
      });
    }

    return formattedText;
  }

  /**
   * Criar texto de boas-vindas formatado
   */
  static createWelcomeMessage(userName: string, groupName?: string): string {
    const emojis = ['🎉', '👋', '🌟', '✨', '🎊'];
    const randomEmoji = emojis[Math.floor(Math.random() * emojis.length)];
    
    let message = `${randomEmoji} *Bem-vindo(a), ${userName}!*\n\n`;
    
    if (groupName) {
      message += `Seja muito bem-vindo(a) ao grupo *${groupName}*!\n\n`;
    }
    
    message += `📋 *Algumas dicas:*\n`;
    message += `• Leia as regras do grupo\n`;
    message += `• Seja respeitoso(a) com todos\n`;
    message += `• Divirta-se e participe das conversas!\n\n`;
    message += `_Estamos felizes em tê-lo(a) conosco!_ 😊`;
    
    return message;
  }

  /**
   * Criar mensagem de erro formatada
   */
  static createErrorMessage(error: string, suggestion?: string): string {
    let message = `❌ *Erro*\n\n${error}\n\n`;
    
    if (suggestion) {
      message += `💡 *Sugestão:*\n${suggestion}`;
    }
    
    return message;
  }

  /**
   * Criar mensagem de sucesso formatada
   */
  static createSuccessMessage(title: string, message: string): string {
    return `✅ *${title}*\n\n${message}`;
  }

  /**
   * Criar mensagem informativa formatada
   */
  static createInfoMessage(title: string, message: string): string {
    return `ℹ️ *${title}*\n\n${message}`;
  }

  /**
   * Criar mensagem de aviso formatada
   */
  static createWarningMessage(title: string, message: string): string {
    return `⚠️ *${title}*\n\n${message}`;
  }

  /**
   * Validar JID do WhatsApp
   */
  static validateJid(jid: string): boolean {
    const jidRegex = /^(\d+)@(s\.whatsapp\.net|g\.us)$/;
    return jidRegex.test(jid);
  }

  /**
   * Formatar JID para exibição
   */
  static formatJidForDisplay(jid: string): string {
    if (!jid) return 'Desconhecido';
    
    const number = jid.split('@')[0];
    if (number.length >= 10) {
      return number.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
    }
    
    return number;
  }

  /**
   * Criar lista de botões simples
   */
  static createSimpleButtons(buttons: Array<{ id: string; text: string }>) {
    return buttons.map(button => ({
      buttonId: button.id,
      buttonText: { displayText: button.text },
      type: 1
    }));
  }

  /**
   * Criar seções de lista
   */
  static createListSections(sections: Array<{
    title: string;
    items: Array<{ id: string; title: string }>;
  }>) {
    return sections.map(section => ({
      title: section.title,
      rows: section.items.map(item => ({
        title: item.title,
        rowId: item.id
      }))
    }));
  }

  /**
   * Criar vCard para contato
   */
  static createVCard(name: string, phone: string, email?: string, organization?: string): string {
    let vcard = `BEGIN:VCARD\nVERSION:3.0\n`;
    vcard += `FN:${name}\n`;
    vcard += `TEL;type=CELL;waid=${phone}:${phone}\n`;
    
    if (email) {
      vcard += `EMAIL:${email}\n`;
    }
    
    if (organization) {
      vcard += `ORG:${organization}\n`;
    }
    
    vcard += `END:VCARD`;
    
    return vcard;
  }

  /**
   * Escapar caracteres especiais para markdown
   */
  static escapeMarkdown(text: string): string {
    return text.replace(/([*_~`])/g, '\\$1');
  }

  /**
   * Limpar texto de caracteres de controle
   */
  static cleanText(text: string): string {
    return text.replace(/[\x00-\x1F\x7F]/g, '');
  }

  /**
   * Truncar texto com ellipsis
   */
  static truncateText(text: string, maxLength: number = 100): string {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength - 3) + '...';
  }

  /**
   * Validar se é uma URL válida
   */
  static isValidUrl(string: string): boolean {
    try {
      new URL(string);
      return true;
    } catch (_) {
      return false;
    }
  }

  /**
   * Extrair links de um texto
   */
  static extractLinks(text: string): string[] {
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    return text.match(urlRegex) || [];
  }

  /**
   * Criar delay progressivo para evitar spam
   */
  static async progressiveDelay(baseDelay: number = 1000, maxDelay: number = 5000): Promise<void> {
    const delay = Math.min(baseDelay * Math.random(), maxDelay);
    await new Promise(resolve => setTimeout(resolve, delay));
  }

  /**
   * Verificar se o arquivo é uma imagem válida
   */
  static isValidImage(filePath: string): boolean {
    const validExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp'];
    const ext = path.extname(filePath).toLowerCase();
    return validExtensions.includes(ext) && fs.existsSync(filePath);
  }

  /**
   * Verificar se o arquivo é um vídeo válido
   */
  static isValidVideo(filePath: string): boolean {
    const validExtensions = ['.mp4', '.avi', '.mov', '.mkv', '.webm'];
    const ext = path.extname(filePath).toLowerCase();
    return validExtensions.includes(ext) && fs.existsSync(filePath);
  }

  /**
   * Verificar se o arquivo é um áudio válido
   */
  static isValidAudio(filePath: string): boolean {
    const validExtensions = ['.mp3', '.wav', '.ogg', '.m4a'];
    const ext = path.extname(filePath).toLowerCase();
    return validExtensions.includes(ext) && fs.existsSync(filePath);
  }

  /**
   * Obter informações do arquivo
   */
  static getFileInfo(filePath: string): {
    exists: boolean;
    size: number;
    sizeFormatted: string;
    extension: string;
    mimetype: string;
    type: 'image' | 'video' | 'audio' | 'document' | 'unknown';
  } {
    const exists = fs.existsSync(filePath);
    const stats = exists ? fs.statSync(filePath) : null;
    const extension = path.extname(filePath).toLowerCase();
    const mimetype = this.getMimeType(filePath);
    
    let type: 'image' | 'video' | 'audio' | 'document' | 'unknown' = 'unknown';
    if (this.isValidImage(filePath)) type = 'image';
    else if (this.isValidVideo(filePath)) type = 'video';
    else if (this.isValidAudio(filePath)) type = 'audio';
    else if (exists) type = 'document';

    return {
      exists,
      size: stats?.size || 0,
      sizeFormatted: this.formatFileSize(stats?.size || 0),
      extension,
      mimetype,
      type
    };
  }

  /**
   * Formatar tamanho do arquivo
   */
  static formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}

export default MessageUtils;
