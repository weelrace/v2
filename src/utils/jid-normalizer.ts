/**
 * Utilitário para normalização de JIDs do WhatsApp
 * Suporta tanto @s.whatsapp.net quanto @lid
 */

export class JidNormalizer {
  /**
   * Normaliza um JID para o formato padrão @s.whatsapp.net
   * @param jid - JID a ser normalizado
   * @returns JID normalizado ou null se inválido
   */
  static normalizeToStandard(jid: string): string | null {
    if (!jid || typeof jid !== 'string') {
      return null;
    }

    // Remove device ID se presente (formato: numero:deviceId@s.whatsapp.net)
    const cleanJid = jid.split(':')[0];
    
    // Se já está no formato padrão, retorna como está
    if (cleanJid.endsWith('@s.whatsapp.net')) {
      return cleanJid;
    }
    
    // Se termina com @lid, mantém como @lid (não converte)
    if (cleanJid.endsWith('@lid') || cleanJid.endsWith('@lid.whatsapp.net')) {
      return cleanJid;
    }
    
    // Se não tem @, adiciona @s.whatsapp.net
    if (!cleanJid.includes('@')) {
      return cleanJid + '@s.whatsapp.net';
    }
    
    // Se tem @ mas não é um dos formatos conhecidos, assume que é um número
    if (/^\d+@/.test(cleanJid)) {
      return cleanJid + '.net';
    }
    
    return null;
  }

  /**
   * Normaliza um JID para o formato @lid (usado pelo WhatsApp Web)
   * @param jid - JID a ser normalizado
   * @returns JID normalizado ou null se inválido
   */
  static normalizeToLid(jid: string): string | null {
    if (!jid || typeof jid !== 'string') {
      return null;
    }

    // Remove device ID se presente
    const cleanJid = jid.split(':')[0];
    
    // Se já está no formato @lid, retorna como está
    if (cleanJid.endsWith('@lid')) {
      return cleanJid;
    }
    
    // Se termina com @s.whatsapp.net, converte para @lid
    if (cleanJid.endsWith('@s.whatsapp.net')) {
      return cleanJid.replace('@s.whatsapp.net', '@lid');
    }
    
    // Se não tem @, adiciona @lid
    if (!cleanJid.includes('@')) {
      return cleanJid + '@lid';
    }
    
    return null;
  }

  /**
   * Verifica se um JID é válido (aceita ambos os formatos)
   * @param jid - JID a ser verificado
   * @returns true se válido, false caso contrário
   */
  static isValidJid(jid: string): boolean {
    if (!jid || typeof jid !== 'string') {
      return false;
    }

    const cleanJid = jid.split(':')[0];
    return cleanJid.endsWith('@s.whatsapp.net') || cleanJid.endsWith('@lid.whatsapp.net') || cleanJid.endsWith('@lid');
  }

  /**
   * Extrai apenas a parte numérica do JID
   * @param jid - JID do qual extrair o número
   * @returns Número do usuário ou null se inválido
   */
  static extractNumber(jid: string): string | null {
    if (!jid || typeof jid !== 'string') {
      return null;
    }

    const cleanJid = jid.split(':')[0];
    const number = cleanJid.split('@')[0];
    
    // Verifica se é um número válido
    if (/^\d+$/.test(number)) {
      return number;
    }
    
    return null;
  }

  /**
   * Compara dois JIDs ignorando o formato (@s.whatsapp.net vs @lid)
   * @param jid1 - Primeiro JID
   * @param jid2 - Segundo JID
   * @returns true se representam o mesmo usuário, false caso contrário
   */
  static areSameUser(jid1: string, jid2: string): boolean {
    if (!jid1 || !jid2) {
      return false;
    }

    const number1 = this.extractNumber(jid1);
    const number2 = this.extractNumber(jid2);
    
    return number1 !== null && number2 !== null && number1 === number2;
  }

  /**
   * Normaliza um array de JIDs para o formato padrão
   * @param jids - Array de JIDs
   * @returns Array de JIDs normalizados
   */
  static normalizeArray(jids: string[]): string[] {
    return jids
      .map(jid => this.normalizeToStandard(jid))
      .filter((jid): jid is string => jid !== null);
  }

  /**
   * Remove duplicatas de um array de JIDs baseado no número do usuário
   * @param jids - Array de JIDs
   * @returns Array sem duplicatas
   */
  static removeDuplicates(jids: string[]): string[] {
    const seen = new Set<string>();
    const result: string[] = [];

    for (const jid of jids) {
      const normalized = this.normalizeToStandard(jid);
      if (normalized) {
        const number = this.extractNumber(normalized);
        if (number && !seen.has(number)) {
          seen.add(number);
          result.push(normalized);
        }
      }
    }

    return result;
  }
}

export default JidNormalizer;
