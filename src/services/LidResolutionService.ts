/**
 * 🔗 SERVIÇO DE RESOLUÇÃO DE LID PARA JID
 * 
 * Resolve @lid para @s.whatsapp.net usando funções da Baileys
 * Implementa fallbacks e cache para melhor performance
 */

import { WASocket } from '@whiskeysockets/baileys';
import { JidNormalizer } from '../utils/jid-normalizer';

export interface LidMapping {
  lid: string;
  jid: string;
  resolvedAt: Date;
  expiresAt: Date;
}

export interface ResolutionResult {
  success: boolean;
  jid?: string;
  originalLid: string;
  method: 'cache' | 'baileys' | 'fallback' | 'failed';
  error?: string;
}

export class LidResolutionService {
  private lidCache = new Map<string, LidMapping>();
  private readonly CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 horas
  private readonly MAX_CACHE_SIZE = 1000;

  /**
   * 🔍 Resolve @lid para @s.whatsapp.net
   */
  public async resolveLidToJid(
    sock: WASocket, 
    lid: string
  ): Promise<ResolutionResult> {
    try {
      console.log(`🔍 [LidResolution] Tentando resolver: ${lid}`);

      // 1. Verificar cache primeiro
      const cached = this.getFromCache(lid);
      if (cached) {
        console.log(`✅ [LidResolution] Resolvido via cache: ${lid} -> ${cached.jid}`);
        return {
          success: true,
          jid: cached.jid,
          originalLid: lid,
          method: 'cache'
        };
      }

      // 2. Tentar resolver via Baileys onWhatsApp
      const baileysResult = await this.resolveViaBaileys(sock, lid);
      if (baileysResult.success) {
        // Salvar no cache
        this.saveToCache(lid, baileysResult.jid!);
        return baileysResult;
      }

      // 3. Fallback: tentar conversão direta
      const fallbackResult = this.resolveViaFallback(lid);
      if (fallbackResult.success) {
        console.log(`⚠️ [LidResolution] Resolvido via fallback: ${lid} -> ${fallbackResult.jid}`);
        return fallbackResult;
      }

      // 4. Falha total
      console.error(`❌ [LidResolution] Falha ao resolver: ${lid}`);
      return {
        success: false,
        originalLid: lid,
        method: 'failed',
        error: 'Não foi possível resolver @lid para @jid'
      };

    } catch (error) {
      console.error(`❌ [LidResolution] Erro ao resolver ${lid}:`, error);
      return {
        success: false,
        originalLid: lid,
        method: 'failed',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      };
    }
  }

  /**
   * 🔍 Resolve múltiplos @lid de uma vez
   */
  public async resolveMultipleLids(
    sock: WASocket,
    lids: string[]
  ): Promise<Map<string, ResolutionResult>> {
    const results = new Map<string, ResolutionResult>();
    
    console.log(`🔍 [LidResolution] Resolvendo ${lids.length} LIDs...`);

    // Processar em lotes para não sobrecarregar
    const batchSize = 10;
    for (let i = 0; i < lids.length; i += batchSize) {
      const batch = lids.slice(i, i + batchSize);
      
      const batchPromises = batch.map(lid => 
        this.resolveLidToJid(sock, lid)
      );
      
      const batchResults = await Promise.all(batchPromises);
      
      batch.forEach((lid, index) => {
        results.set(lid, batchResults[index]);
      });

      // Pequena pausa entre lotes
      if (i + batchSize < lids.length) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }

    const successCount = Array.from(results.values()).filter(r => r.success).length;
    console.log(`✅ [LidResolution] Resolvidos ${successCount}/${lids.length} LIDs`);

    return results;
  }

  /**
   * 🔍 Resolve via função onWhatsApp da Baileys
   */
  private async resolveViaBaileys(sock: WASocket, lid: string): Promise<ResolutionResult> {
    try {
      console.log(`🔍 [LidResolution] Tentando via Baileys: ${lid}`);

      // Verificar se a função onWhatsApp está disponível
      if (!sock.onWhatsApp) {
        throw new Error('Função onWhatsApp não disponível');
      }

      // Tentar resolver via onWhatsApp
      const result = await sock.onWhatsApp(lid);
      
      if (result && result.length > 0) {
        const resolvedJid = result[0].jid;
        console.log(`✅ [LidResolution] Resolvido via Baileys: ${lid} -> ${resolvedJid}`);
        
        return {
          success: true,
          jid: resolvedJid,
          originalLid: lid,
          method: 'baileys'
        };
      }

      throw new Error('onWhatsApp não retornou resultado');

    } catch (error) {
      console.warn(`⚠️ [LidResolution] Falha via Baileys para ${lid}:`, error);
      return {
        success: false,
        originalLid: lid,
        method: 'failed',
        error: error instanceof Error ? error.message : 'Erro na resolução via Baileys'
      };
    }
  }

  /**
   * 🔄 Fallback: conversão direta @lid -> @s.whatsapp.net
   */
  private resolveViaFallback(lid: string): ResolutionResult {
    try {
      console.log(`🔄 [LidResolution] Tentando fallback para: ${lid}`);

      // Usar JidNormalizer para conversão
      const normalizedJid = JidNormalizer.normalizeToStandard(lid);
      
      if (normalizedJid && normalizedJid !== lid) {
        console.log(`✅ [LidResolution] Fallback bem-sucedido: ${lid} -> ${normalizedJid}`);
        return {
          success: true,
          jid: normalizedJid,
          originalLid: lid,
          method: 'fallback'
        };
      }

      throw new Error('Fallback não conseguiu converter');

    } catch (error) {
      console.warn(`⚠️ [LidResolution] Fallback falhou para ${lid}:`, error);
      return {
        success: false,
        originalLid: lid,
        method: 'failed',
        error: error instanceof Error ? error.message : 'Erro no fallback'
      };
    }
  }

  /**
   * 💾 Obter do cache
   */
  private getFromCache(lid: string): LidMapping | null {
    const cached = this.lidCache.get(lid);
    
    if (cached && cached.expiresAt > new Date()) {
      return cached;
    }
    
    // Remover do cache se expirado
    if (cached) {
      this.lidCache.delete(lid);
    }
    
    return null;
  }

  /**
   * 💾 Salvar no cache
   */
  private saveToCache(lid: string, jid: string): void {
    // Limpar cache se estiver muito grande
    if (this.lidCache.size >= this.MAX_CACHE_SIZE) {
      this.cleanExpiredCache();
    }

    const now = new Date();
    const mapping: LidMapping = {
      lid,
      jid,
      resolvedAt: now,
      expiresAt: new Date(now.getTime() + this.CACHE_DURATION)
    };

    this.lidCache.set(lid, mapping);
    console.log(`💾 [LidResolution] Salvo no cache: ${lid} -> ${jid}`);
  }

  /**
   * 🧹 Limpar cache expirado
   */
  private cleanExpiredCache(): void {
    const now = new Date();
    let removedCount = 0;

    for (const [lid, mapping] of this.lidCache.entries()) {
      if (mapping.expiresAt <= now) {
        this.lidCache.delete(lid);
        removedCount++;
      }
    }

    console.log(`🧹 [LidResolution] Removidos ${removedCount} itens expirados do cache`);
  }

  /**
   * 📊 Estatísticas do cache
   */
  public getCacheStats(): {
    size: number;
    maxSize: number;
    hitRate: number;
  } {
    return {
      size: this.lidCache.size,
      maxSize: this.MAX_CACHE_SIZE,
      hitRate: 0 // TODO: Implementar tracking de hit rate
    };
  }

  /**
   * 🧹 Limpar todo o cache
   */
  public clearCache(): void {
    this.lidCache.clear();
    console.log(`🧹 [LidResolution] Cache limpo`);
  }

  /**
   * 🔍 Verificar se um JID é @lid
   */
  public static isLid(jid: string): boolean {
    return Boolean(jid && (jid.endsWith('@lid') || jid.endsWith('@lid.whatsapp.net')));
  }

  /**
   * 🔍 Verificar se um JID é @s.whatsapp.net
   */
  public static isStandardJid(jid: string): boolean {
    return Boolean(jid && jid.endsWith('@s.whatsapp.net'));
  }

  /**
   * 🔄 Converter JID para LID (se necessário)
   */
  public static toLid(jid: string): string {
    if (this.isLid(jid)) {
      return jid;
    }
    
    if (this.isStandardJid(jid)) {
      return jid.replace('@s.whatsapp.net', '@lid.whatsapp.net');
    }
    
    return jid;
  }

  /**
   * 🔄 Converter LID para JID padrão (se necessário)
   */
  public static toStandardJid(lid: string): string {
    if (this.isStandardJid(lid)) {
      return lid;
    }
    
    if (this.isLid(lid)) {
      return lid.replace(/@lid(\.whatsapp\.net)?$/, '@s.whatsapp.net');
    }
    
    return lid;
  }
}

export default LidResolutionService;
