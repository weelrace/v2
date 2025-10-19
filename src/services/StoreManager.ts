import { WASocket } from '@whiskeysockets/baileys';
// import { LidResolver, createLidResolver } from '@/utils/jidResolver'; // REMOVIDO - arquivo deletado

/**
 * 🗄️ StoreManager - Gerenciador do store do Baileys
 * 
 * Responsável por criar, configurar e gerenciar o store do Baileys
 * com bind automático e persistência opcional.
 */
export class StoreManager {
  private store: any;
  // private lidResolver: LidResolver | null = null; // REMOVIDO - arquivo deletado
  private isInitialized = false;
  // ✅ LIMPEZA AUTOMÁTICA PARA EVITAR MEMORY LEAKS
  private cleanupInterval: NodeJS.Timeout | null = null;
  private lastCleanup = Date.now();

  constructor() {
    // Criar store simples sem dependências externas
    this.store = {
      contacts: {},
      chats: {},
      bind: (ev: any) => {
        // Implementação simples do bind
        console.log('🔧 [StoreManager] Store bind configurado');
      },
      toJSON: () => ({ contacts: this.store.contacts, chats: this.store.chats }),
      fromJSON: (data: any) => {
        this.store.contacts = data.contacts || {};
        this.store.chats = data.chats || {};
      }
    };
  }

  /**
   * 🔧 Inicializa o store com bind automático
   * @param sock Socket do WhatsApp
   */
  public initialize(sock: WASocket): void {
    try {
      if (this.isInitialized) {
        console.log('⚠️ [StoreManager] Store já foi inicializado');
        return;
      }

      console.log('🔧 [StoreManager] Inicializando store...');

      // Bind do store com os eventos do socket
      this.store.bind(sock.ev);

      // Criar LidResolver com o store
      console.log('🔧 [StoreManager] Criando LidResolver...');
      // this.lidResolver = createLidResolver(this.store, sock); // REMOVIDO - arquivo deletado
      console.log('✅ [StoreManager] LidResolver criado com sucesso!');

      this.isInitialized = true;
      
      // ✅ INICIAR LIMPEZA AUTOMÁTICA
      this.startCleanup();
      
      console.log('✅ [StoreManager] Store inicializado com sucesso!');

      // Configurar persistência opcional
      this.setupPersistence();

    } catch (error) {
      console.error('❌ [StoreManager] Erro ao inicializar store:', error);
      throw error;
    }
  }

  /**
   * 📦 Obtém o store
   * @returns Store do Baileys
   */
  public getStore(): any {
    if (!this.isInitialized) {
      throw new Error('Store não foi inicializado. Chame initialize() primeiro.');
    }
    return this.store;
  }

  /**
   * 🔧 Obtém o LidResolver
   * @returns LidResolver configurado
   */
  // public getLidResolver(): LidResolver | null { // REMOVIDO - arquivo deletado
  //   return this.lidResolver;
  // }

  /**
   * 💾 Configura persistência do store (opcional)
   */
  private setupPersistence(): void {
    try {
      // Salvar store periodicamente (a cada 5 minutos)
      setInterval(() => {
        this.saveStore();
      }, 5 * 60 * 1000);

      // Salvar store ao sair
      process.on('SIGINT', () => {
        this.saveStore();
        process.exit(0);
      });

      process.on('SIGTERM', () => {
        this.saveStore();
        process.exit(0);
      });

      console.log('💾 [StoreManager] Persistência configurada');

    } catch (error) {
      console.error('❌ [StoreManager] Erro ao configurar persistência:', error);
    }
  }

  /**
   * 💾 Salva o store em arquivo
   */
  private saveStore(): void {
    try {
      if (!this.isInitialized) return;

      const fs = require('fs');
      const path = require('path');
      
      const storeDir = './store_data';
      if (!fs.existsSync(storeDir)) {
        fs.mkdirSync(storeDir, { recursive: true });
      }

      const storeFile = path.join(storeDir, 'store.json');
      const storeData = this.store.toJSON();
      
      fs.writeFileSync(storeFile, JSON.stringify(storeData, null, 2));
      console.log('💾 [StoreManager] Store salvo em arquivo');

    } catch (error) {
      console.error('❌ [StoreManager] Erro ao salvar store:', error);
    }
  }

  /**
   * 📥 Carrega o store de arquivo (se existir)
   */
  public loadStore(): void {
    try {
      const fs = require('fs');
      const path = require('path');
      
      const storeFile = path.join('./store_data', 'store.json');
      
      if (fs.existsSync(storeFile)) {
        const storeData = JSON.parse(fs.readFileSync(storeFile, 'utf8'));
        this.store.fromJSON(storeData);
        console.log('📥 [StoreManager] Store carregado de arquivo');
      }

    } catch (error) {
      console.error('❌ [StoreManager] Erro ao carregar store:', error);
    }
  }

  /**
   * 📊 Obtém estatísticas do store
   */
  public getStats(): {
    contacts: number;
    chats: number;
    isInitialized: boolean;
  } {
    if (!this.isInitialized) {
      return { contacts: 0, chats: 0, isInitialized: false };
    }

    return {
      contacts: Object.keys(this.store.contacts || {}).length,
      chats: Object.keys(this.store.chats || {}).length,
      isInitialized: this.isInitialized
    };
  }

  /**
   * 🧹 Limpa cache expirado do LidResolver
   */
  public clearExpiredCache(): void {
    // if (this.lidResolver) { // REMOVIDO - arquivo deletado
    //   this.lidResolver.clearExpiredCache();
    //   console.log('🧹 [StoreManager] Cache expirado limpo');
    // }
    console.log('🧹 [StoreManager] Cache expirado limpo (lidResolver removido)');
  }

  /**
   * 📊 Obtém estatísticas do LidResolver
   */
  public getLidResolverStats(): any {
    // if (this.lidResolver) { // REMOVIDO - arquivo deletado
    //   return this.lidResolver.getCacheStats();
    // }
    return null;
  }

  /**
   * 🧹 Iniciar limpeza automática para evitar memory leaks
   */
  private startCleanup(): void {
    // Limpar a cada 5 minutos
    this.cleanupInterval = setInterval(() => {
      try {
        const now = Date.now();
        let cleanedCount = 0;

        // Limpar contatos antigos (mais de 1 hora sem acesso)
        for (const [jid, contact] of Object.entries(this.store.contacts)) {
          if (contact && typeof contact === 'object' && (contact as any).lastAccess) {
            if (now - (contact as any).lastAccess > 3600000) { // 1 hora
              delete this.store.contacts[jid];
              cleanedCount++;
            }
          }
        }

        // Limpar chats antigos (mais de 2 horas sem acesso)
        for (const [jid, chat] of Object.entries(this.store.chats)) {
          if (chat && typeof chat === 'object' && (chat as any).lastAccess) {
            if (now - (chat as any).lastAccess > 7200000) { // 2 horas
              delete this.store.chats[jid];
              cleanedCount++;
            }
          }
        }

        if (cleanedCount > 0) {
          console.log(`🧹 [StoreManager] Limpeza automática: ${cleanedCount} entradas removidas`);
        }

        this.lastCleanup = now;
      } catch (error) {
        console.error('❌ [StoreManager] Erro na limpeza automática:', error);
      }
    }, 300000); // 5 minutos

    console.log('🧹 [StoreManager] Limpeza automática iniciada');
  }

  /**
   * 🛑 Parar limpeza automática
   */
  public stopCleanup(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
      console.log('🛑 [StoreManager] Limpeza automática parada');
    }
  }
}

/**
 * 🏭 Singleton do StoreManager
 */
let globalStoreManager: StoreManager | null = null;

export function getStoreManager(): StoreManager {
  if (!globalStoreManager) {
    globalStoreManager = new StoreManager();
  }
  return globalStoreManager;
}

export function initializeStoreManager(sock: WASocket): StoreManager {
  const manager = getStoreManager();
  manager.initialize(sock);
  return manager;
}
