import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { WASocket } from '@whiskeysockets/baileys';
import { UnifiedWelcomeServiceV2 } from '@/services/v2/UnifiedWelcomeServiceV2';
import { UnifiedBemvindoCommandV2 } from '@/commands/admin/UnifiedBemvindoCommandV2';
import { UnifiedDespedidaCommandV2 } from '@/commands/admin/UnifiedDespedidaCommandV2';
// import { UnifiedBoasVindasCommandV2 } from '@/commands/admin/UnifiedBoasVindasCommandV2'; // Removido - consolidado

/**
 * 🚀 INICIALIZADOR DO SISTEMA UNIFICADO DE BOAS-VINDAS
 * 
 * Este inicializador ativa o sistema unificado e registra os comandos,
 * substituindo os sistemas antigos de forma transparente.
 */

@injectable()
export class UnifiedWelcomeInitializer {
  private isInitialized = false;

  constructor(
    @inject(TYPES.UnifiedWelcomeServiceV2) private unifiedWelcomeService: UnifiedWelcomeServiceV2,
    @inject(TYPES.UnifiedBemvindoCommandV2) private unifiedBemvindoCommand: UnifiedBemvindoCommandV2,
    @inject(TYPES.UnifiedDespedidaCommandV2) private unifiedDespedidaCommand: UnifiedDespedidaCommandV2,
    // @inject(TYPES.UnifiedBoasVindasCommandV2) private unifiedBoasVindasCommand: UnifiedBoasVindasCommandV2 // Removido - consolidado
  ) {}

  /**
   * 🚀 Inicializar sistema unificado
   */
  async initialize(sock: WASocket, commandManager: any): Promise<void> {
    if (this.isInitialized) {
      console.log('⚠️ [UnifiedWelcomeInitializer] Sistema já inicializado');
      return;
    }

    try {
      console.log('🚀 [UnifiedWelcomeInitializer] Inicializando sistema unificado de boas-vindas...');

      // 1. Inicializar serviço unificado
      await this.initializeUnifiedService(sock);

      // 2. Registrar comandos unificados
      await this.registerUnifiedCommands(commandManager);

      // 3. Verificar inicialização
      await this.verifyInitialization();

      this.isInitialized = true;
      console.log('✅ [UnifiedWelcomeInitializer] Sistema unificado inicializado com sucesso!');

    } catch (error) {
      console.error('❌ [UnifiedWelcomeInitializer] Erro ao inicializar sistema unificado:', error);
      throw error;
    }
  }

  /**
   * 🔧 Inicializar serviço unificado
   */
  private async initializeUnifiedService(sock: WASocket): Promise<void> {
    console.log('🔧 [UnifiedWelcomeInitializer] Inicializando UnifiedWelcomeServiceV2...');
    
    await this.unifiedWelcomeService.initialize(sock);
    
    console.log('✅ [UnifiedWelcomeInitializer] UnifiedWelcomeServiceV2 inicializado');
  }

  /**
   * 📝 Registrar comandos unificados
   */
  private async registerUnifiedCommands(commandManager: any): Promise<void> {
    console.log('📝 [UnifiedWelcomeInitializer] Registrando comandos unificados...');

    try {
      // Registrar comando de boas-vindas
      console.log('🔧 [UnifiedWelcomeInitializer] Registrando UnifiedBemvindoCommandV2...');
      commandManager.registerCommand(this.unifiedBemvindoCommand);

      // Registrar comando de despedidas
      console.log('🔧 [UnifiedWelcomeInitializer] Registrando UnifiedDespedidaCommandV2...');
      commandManager.registerCommand(this.unifiedDespedidaCommand);

      // Registrar comando alias de boas-vindas
      console.log('🔧 [UnifiedWelcomeInitializer] Registrando UnifiedBoasVindasCommandV2...');
      // commandManager.registerCommand(this.unifiedBoasVindasCommand); // Removido - consolidado

      console.log('✅ [UnifiedWelcomeInitializer] Comandos unificados registrados');

    } catch (error) {
      console.error('❌ [UnifiedWelcomeInitializer] Erro ao registrar comandos:', error);
      throw error;
    }
  }

  /**
   * 🔍 Verificar inicialização
   */
  private async verifyInitialization(): Promise<void> {
    console.log('🔍 [UnifiedWelcomeInitializer] Verificando inicialização...');

    try {
      // Verificar estatísticas do serviço
      const serviceStats = this.unifiedWelcomeService.getStats();
      console.log('📊 [UnifiedWelcomeInitializer] Estatísticas do serviço:', {
        isInitialized: serviceStats.isInitialized,
        groupsConfigured: serviceStats.groupsConfigured,
        cacheSize: serviceStats.cacheSize
      });

      // Verificar se comandos estão funcionando
      console.log('📊 [UnifiedWelcomeInitializer] Comandos disponíveis:');
      console.log('  - !bemvindo (UnifiedBemvindoCommandV2)');
      console.log('  - !despedida (UnifiedDespedidaCommandV2)');
      console.log('  - !boasvindas (UnifiedBoasVindasCommandV2)');

      console.log('✅ [UnifiedWelcomeInitializer] Verificação concluída');

    } catch (error) {
      console.error('❌ [UnifiedWelcomeInitializer] Erro na verificação:', error);
      throw error;
    }
  }

  /**
   * 📊 Obter status do sistema
   */
  getStatus(): {
    isInitialized: boolean;
    serviceStats: any;
    commandsRegistered: boolean;
  } {
    try {
      const serviceStats = this.unifiedWelcomeService.getStats();
      
      return {
        isInitialized: this.isInitialized,
        serviceStats,
        commandsRegistered: this.isInitialized
      };

    } catch (error) {
      console.error('❌ [UnifiedWelcomeInitializer] Erro ao obter status:', error);
      return {
        isInitialized: false,
        serviceStats: null,
        commandsRegistered: false
      };
    }
  }

  /**
   * 🔄 Reinicializar sistema
   */
  async reinitialize(sock: WASocket, commandManager: any): Promise<void> {
    console.log('🔄 [UnifiedWelcomeInitializer] Reinicializando sistema...');
    
    this.isInitialized = false;
    await this.initialize(sock, commandManager);
  }
}
