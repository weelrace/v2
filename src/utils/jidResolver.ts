/**
 * 🔗 LID RESOLVER - WRAPPER PARA LidResolutionService
 * 
 * Arquivo criado para compatibilidade com smoke-test-mentions.js
 * Redireciona chamadas para o LidResolutionService existente
 */

import { WASocket } from '@whiskeysockets/baileys';
import { LidResolutionService, ResolutionResult } from '@/services/LidResolutionService';

/**
 * 🎯 INTERFACE DO LID RESOLVER
 */
export interface LidResolver {
  /**
   * Resolve @lid para @s.whatsapp.net
   */
  resolveLidToJid(sock: WASocket, lid: string): Promise<ResolutionResult>;
  
  /**
   * Resolve múltiplos @lid de uma vez
   */
  resolveMultipleLids(sock: WASocket, lids: string[]): Promise<Map<string, ResolutionResult>>;
  
  /**
   * Verifica se é um LID
   */
  isLid(jid: string): boolean;
  
  /**
   * Limpa cache expirado
   */
  clearExpiredCache(): void;
  
  /**
   * Obtém estatísticas do cache
   */
  getCacheStats(): {
    size: number;
    maxSize: number;
    hitRate: number;
  };
}

/**
 * 🏭 CRIAR INSTÂNCIA DO LID RESOLVER
 * 
 * @param store - Store do Baileys (não utilizado, mantido por compatibilidade)
 * @param sock - Socket do WhatsApp
 * @returns Instância do LidResolver
 */
export function createLidResolver(store: any, sock: WASocket): LidResolver {
  const lidService = new LidResolutionService();
  
  return {
    /**
     * 🔍 Resolve @lid para @s.whatsapp.net
     */
    async resolveLidToJid(sock: WASocket, lid: string): Promise<ResolutionResult> {
      return await lidService.resolveLidToJid(sock, lid);
    },
    
    /**
     * 🔍 Resolve múltiplos @lid de uma vez
     */
    async resolveMultipleLids(sock: WASocket, lids: string[]): Promise<Map<string, ResolutionResult>> {
      return await lidService.resolveMultipleLids(sock, lids);
    },
    
    /**
     * ✅ Verifica se é um LID
     */
    isLid(jid: string): boolean {
      return LidResolutionService.isLid(jid);
    },
    
    /**
     * 🧹 Limpa cache expirado
     */
    clearExpiredCache(): void {
      lidService.clearCache();
    },
    
    /**
     * 📊 Obtém estatísticas do cache
     */
    getCacheStats() {
      return lidService.getCacheStats();
    }
  };
}

/**
 * 🏭 EXPORTAÇÃO PADRÃO
 */
export { LidResolutionService };

