import { injectable } from 'inversify';

/**
 * 📦 MESSAGE CACHE SERVICE V2 - Cache de Mensagens para Reações
 * 
 * Mantém um cache das mensagens recentes para permitir
 * que reações encontrem a mensagem original.
 */
@injectable()
export class MessageCacheServiceV2 {
  private messageCache = new Map<string, any>();
  private maxCacheSize = 1000; // Máximo de mensagens em cache
  private cacheTimeout = 30 * 60 * 1000; // 30 minutos

  /**
   * 💾 Adiciona mensagem ao cache
   */
  addMessage(messageId: string, message: any): void {
    try {
      // Limpar cache se estiver muito grande
      if (this.messageCache.size >= this.maxCacheSize) {
        this.cleanupCache();
      }

      // Adicionar mensagem com timestamp
      this.messageCache.set(messageId, {
        ...message,
        cachedAt: Date.now()
      });

      console.log(`💾 [MessageCache] Mensagem ${messageId} adicionada ao cache (${this.messageCache.size} mensagens)`);
    } catch (error) {
      console.error('❌ [MessageCache] Erro ao adicionar mensagem ao cache:', error);
    }
  }

  /**
   * 🔍 Busca mensagem no cache
   */
  getMessage(messageId: string): any | null {
    try {
      const cachedMessage = this.messageCache.get(messageId);
      
      if (!cachedMessage) {
        console.log(`🔍 [MessageCache] Mensagem ${messageId} não encontrada no cache`);
        return null;
      }

      // Verificar se a mensagem não expirou
      const messageAge = Date.now() - cachedMessage.cachedAt;
      if (messageAge > this.cacheTimeout) {
        this.messageCache.delete(messageId);
        console.log(`⏰ [MessageCache] Mensagem ${messageId} expirada e removida do cache`);
        return null;
      }

      console.log(`✅ [MessageCache] Mensagem ${messageId} encontrada no cache`);
      return cachedMessage;
    } catch (error) {
      console.error('❌ [MessageCache] Erro ao buscar mensagem no cache:', error);
      return null;
    }
  }

  /**
   * 🧹 Limpa mensagens expiradas do cache
   */
  private cleanupCache(): void {
    try {
      const now = Date.now();
      const expiredKeys: string[] = [];

      for (const [key, message] of this.messageCache.entries()) {
        const messageAge = now - message.cachedAt;
        if (messageAge > this.cacheTimeout) {
          expiredKeys.push(key);
        }
      }

      // Remover mensagens expiradas
      expiredKeys.forEach(key => {
        this.messageCache.delete(key);
      });

      console.log(`🧹 [MessageCache] Removidas ${expiredKeys.length} mensagens expiradas do cache`);
    } catch (error) {
      console.error('❌ [MessageCache] Erro ao limpar cache:', error);
    }
  }

  /**
   * 📊 Obtém estatísticas do cache
   */
  getStats(): {
    size: number;
    maxSize: number;
    timeout: number;
  } {
    return {
      size: this.messageCache.size,
      maxSize: this.maxCacheSize,
      timeout: this.cacheTimeout
    };
  }

  /**
   * 🗑️ Limpa todo o cache
   */
  clearCache(): void {
    try {
      this.messageCache.clear();
      console.log('🗑️ [MessageCache] Cache limpo completamente');
    } catch (error) {
      console.error('❌ [MessageCache] Erro ao limpar cache:', error);
    }
  }
}
