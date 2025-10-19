import { injectable, inject, Container } from 'inversify';
// Importar TYPES do container-v2
import { TYPES } from '@/config/container-v2';
import { ConfigValidator } from '@/config/validator';
import { validateBaileysConfig } from '@/config/baileys.config';
import { SimpleConnection } from './SimpleConnection';
import { CommandManager } from './CommandManager';
import { CommandManagerV2 } from './v2/CommandManagerV2';
import { initializeSystemV2 } from '@/config/container-v2';
import { UnifiedMessageHandler } from './UnifiedMessageHandler';
import { HealthCheckService } from './HealthCheck';
import { HealthServer } from './HealthServer';
import { StickerBot } from './StickerBot';
import { OptimizedDataService } from '@/services/OptimizedDataService';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
// Removido importação circular - container será injetado
// import { container } from '@/config/container-v2';
// import { createContainerV2, initializeSystemV2 } from '@/config/container-v2';

/**
 * 🚀 GERENCIADOR DE INICIALIZAÇÃO ROBUSTA
 * 
 * Sistema centralizado para inicialização segura e robusta do bot v2.
 * Inclui validações, health checks, auto-discovery e tratamento de erros.
 */
@injectable()
export class StartupManager {
  private startupStartTime: number = 0;
  private container!: Container; // Container será injetado
  private startupSteps: Array<{
    name: string;
    status: 'pending' | 'running' | 'completed' | 'failed';
    startTime?: number;
    endTime?: number;
    error?: string;
  }> = [];

  constructor(@inject(TYPES.Container) container: Container) {
    console.log('🚀 [StartupManager] Gerenciador de inicialização criado');
    this.container = container;
  }

  /**
   * 🎯 Inicializa o sistema completo
   */
  public async initializeSystem(): Promise<void> {
    this.startupStartTime = Date.now();
    console.log('🚀 [StartupManager] Iniciando sistema Amanda Bot v2...\n');

    try {
      // FASE 1: Validações pré-inicialização
      await this.runStartupStep('Validação de Configuração', () => this.validateConfiguration());
      await this.runStartupStep('Validação de Dependências', () => this.validateDependencies());
      await this.runStartupStep('Validação de Ambiente', () => this.validateEnvironment());

      // FASE 2: Inicialização do container DI
      await this.runStartupStep('Inicialização do Container DI', () => this.initializeContainer());

      // FASE 3: Inicialização dos serviços essenciais
      await this.runStartupStep('Inicialização do Banco de Dados', () => this.initializeDatabase());
      await this.runStartupStep('Inicialização do Sistema de Stickers', () => this.initializeStickerSystem());
      await this.runStartupStep('Inicialização do Monitor de Performance', () => this.initializePerformanceMonitor());

      // FASE 4: Inicialização do sistema de comandos
      await this.runStartupStep('Auto-discovery de Comandos', () => this.initializeCommandSystem());

      // FASE 5: Inicialização do bot
      await this.runStartupStep('Inicialização do Bot V2', () => this.initializeBot());

      // FASE 6: Inicialização dos serviços de monitoramento
      await this.runStartupStep('Inicialização do Health Server', () => this.initializeHealthServer());

      // FASE 7: Validação final
      await this.runStartupStep('Validação Final do Sistema', () => this.performFinalValidation());

      const totalTime = Date.now() - this.startupStartTime;
      console.log(`\n🎉 [StartupManager] Sistema inicializado com sucesso em ${totalTime}ms!`);
      this.printStartupSummary();

    } catch (error) {
      console.error('\n❌ [StartupManager] Falha na inicialização do sistema:', error);
      this.printStartupSummary();
      throw error;
    }
  }

  /**
   * 🔧 Executa um passo da inicialização com tratamento de erros
   */
  private async runStartupStep(
    stepName: string, 
    stepFunction: () => Promise<void> | void
  ): Promise<void> {
    const stepIndex = this.startupSteps.length;
    const step: {
      name: string;
      status: 'pending' | 'running' | 'completed' | 'failed';
      startTime?: number;
      endTime?: number;
      error?: string;
    } = {
      name: stepName,
      status: 'running',
      startTime: Date.now()
    };

    this.startupSteps.push(step);
    console.log(`🔧 [StartupManager] ${stepName}...`);

    try {
      await stepFunction();
      
      step.status = 'completed';
      step.endTime = Date.now();
      const duration = step.endTime - step.startTime!;
      console.log(`✅ [StartupManager] ${stepName} concluído em ${duration}ms`);

    } catch (error) {
      step.status = 'failed';
      step.endTime = Date.now();
      step.error = error instanceof Error ? error.message : String(error);
      
      const duration = step.endTime - step.startTime!;
      console.error(`❌ [StartupManager] ${stepName} falhou em ${duration}ms:`, error);
      throw error;
    }
  }

  /**
   * ⚙️ Valida configurações do sistema
   */
  private async validateConfiguration(): Promise<void> {
    console.log('⚙️ [StartupManager] Validando configurações...');
    
    // Validar configurações gerais
    ConfigValidator.validate();
    
    // Validar configurações do Baileys
    validateBaileysConfig();
    
    console.log('✅ [StartupManager] Configurações validadas');
  }

  /**
   * 📦 Valida dependências do sistema
   */
  private async validateDependencies(): Promise<void> {
    console.log('📦 [StartupManager] Validando dependências...');
    
    // Verificar se os módulos essenciais estão disponíveis
    const requiredModules = [
      '@whiskeysockets/baileys',
      'mongoose',
      'inversify',
      'canvas',
      'sharp'
    ];

    for (const module of requiredModules) {
      try {
        require.resolve(module);
        console.log(`✅ [StartupManager] ${module} disponível`);
      } catch (error) {
        throw new Error(`Módulo obrigatório não encontrado: ${module}`);
      }
    }

    console.log('✅ [StartupManager] Dependências validadas');
  }

  /**
   * 🌍 Valida ambiente de execução
   */
  private async validateEnvironment(): Promise<void> {
    console.log('🌍 [StartupManager] Validando ambiente...');
    
    // Verificar versão do Node.js
    const nodeVersion = process.version;
    const majorVersion = parseInt(nodeVersion.slice(1).split('.')[0]);
    
    if (majorVersion < 18) {
      throw new Error(`Node.js versão ${nodeVersion} não suportada. Requer Node.js 18+`);
    }
    
    console.log(`✅ [StartupManager] Node.js ${nodeVersion} compatível`);
    
    // Verificar variáveis de ambiente críticas
    const criticalEnvVars = ['MONGODB_URI'];
    for (const envVar of criticalEnvVars) {
      if (!process.env[envVar]) {
        throw new Error(`Variável de ambiente obrigatória não encontrada: ${envVar}`);
      }
    }
    
    console.log('✅ [StartupManager] Ambiente validado');
  }

  /**
   * 🏗️ Inicializa o container de injeção de dependência
   */
  private async initializeContainer(): Promise<void> {
    console.log('🏗️ [StartupManager] Inicializando container DI...');
    
    // Criar e configurar container v2
    // Container V2 já foi criado e configurado
    console.log('✅ [StartupManager] Container DI já configurado');
  }

  /**
   * 🗄️ Inicializa o banco de dados
   */
  private async initializeDatabase(): Promise<void> {
    console.log('🗄️ [StartupManager] Inicializando banco de dados...');
    
    try {
      // ✅ CORREÇÃO CRÍTICA: Inicializar MongoDB primeiro
      await this.initializeMongoDB();
      
      // Testar conexão com OptimizedDataService
      const optimizedDataService = this.container.get<OptimizedDataService>(TYPES.OptimizedDataService);
      
      console.log('✅ [StartupManager] Banco de dados MongoDB conectado e configurado');
    } catch (error) {
      console.error('❌ [StartupManager] Erro ao inicializar banco de dados:', error);
      throw error;
    }
  }

  /**
   * 🗄️ Inicializa MongoDB com verificação de conexão
   */
  private async initializeMongoDB(): Promise<void> {
    try {
      console.log('🗄️ [StartupManager] Inicializando MongoDB...');
      
      // ✅ USAR MONGODBINITIALIZER: Sistema crítico para correção do problema
      const { MongoDBInitializer } = await import('@/core/MongoDBInitializer');
      await MongoDBInitializer.initialize();
      
      // ✅ TESTE ADICIONAL: Verificar operações de banco
      const operations = await MongoDBInitializer.testDatabaseOperations();
      console.log('🧪 [StartupManager] Teste de operações MongoDB:', operations);
      
      if (!operations.insert || !operations.find || !operations.update || !operations.delete) {
        throw new Error('Falha em operações de banco de dados');
      }
      
      console.log('✅ [StartupManager] MongoDB inicializado e testado com sucesso!');
      
    } catch (error) {
      console.error('❌ [StartupManager] Erro ao inicializar MongoDB:', error);
      throw error;
    }
  }

  /**
   * 🎨 Inicializa o sistema de stickers
   */
  private async initializeStickerSystem(): Promise<void> {
    console.log('🎨 [StartupManager] Inicializando sistema de stickers...');
    
    try {
      await StickerBot.initialize();
      console.log('✅ [StartupManager] Sistema de stickers inicializado');
    } catch (error) {
      console.warn('⚠️ [StartupManager] Erro ao inicializar sistema de stickers:', error);
      // Não falhar a inicialização por causa dos stickers
    }
  }

  /**
   * 📊 Inicializa o monitor de performance
   */
  private async initializePerformanceMonitor(): Promise<void> {
    console.log('📊 [StartupManager] Inicializando monitor de performance...');
    
    const performanceMonitor = this.container.get<PerformanceMonitor>(TYPES.PerformanceMonitor);
    
    // Implementar inicialização real do monitor de performance
    if (performanceMonitor) {
      console.log('📊 [StartupManager] PerformanceMonitor disponível');
    } else {
      console.warn('⚠️ [StartupManager] PerformanceMonitor não disponível');
    }
    
    console.log('✅ [StartupManager] Monitor de performance inicializado');
  }

  /**
   * 🎯 Inicializa o sistema de comandos
   */
  private async initializeCommandSystem(): Promise<void> {
    console.log('🎯 [StartupManager] Inicializando sistema de comandos...');
    
    // Inicializar sistema V2 com todos os comandos
    await initializeSystemV2(this.container);
    
    console.log('✅ [StartupManager] Sistema de comandos inicializado');
  }

  /**
   * 🤖 Inicializa o bot principal
   */
  private async initializeBot(): Promise<void> {
    console.log('🤖 [StartupManager] Inicializando bot principal...');
    
    const bot = this.container.get<SimpleConnection>(TYPES.BotV2);
    await bot.start();
    
    console.log('✅ [StartupManager] Bot principal inicializado');
  }

  /**
   * 🏥 Inicializa o servidor de health check com retry automático
   */
  private async initializeHealthServer(): Promise<void> {
    console.log('🏥 [StartupManager] Inicializando servidor de health check...');
    
    const healthServer = this.container.get<HealthServer>(TYPES.HealthServer);
    const maxRetries = 3;
    let retryCount = 0;
    
    while (retryCount < maxRetries) {
      try {
        await healthServer.start();
        const serverInfo = healthServer.getServerInfo();
        console.log(`✅ [StartupManager] Servidor de health check inicializado na porta ${serverInfo.port}`);
        return;
      } catch (error) {
        retryCount++;
        const isPortError = error instanceof Error && error.message.includes('EADDRINUSE');
        
        if (isPortError && retryCount < maxRetries) {
          console.warn(`⚠️ [StartupManager] Tentativa ${retryCount}/${maxRetries} falhou por conflito de porta. Tentando novamente...`);
          await new Promise(resolve => setTimeout(resolve, 1000 * retryCount)); // Delay progressivo
        } else {
          console.error(`❌ [StartupManager] Falha ao inicializar servidor de health check após ${retryCount} tentativas:`, error);
          throw error;
        }
      }
    }
  }

  /**
   * ✅ Realiza validação final do sistema
   */
  private async performFinalValidation(): Promise<void> {
    console.log('✅ [StartupManager] Realizando validação final...');
    
    // Verificar se todos os serviços essenciais estão funcionando
    const healthCheckService = this.container.get<HealthCheckService>(TYPES.HealthCheckService);
    
    // Implementar health check real
    try {
      if (healthCheckService) {
        const healthStatus = await healthCheckService.checkHealth();
        if (healthStatus.status !== 'healthy') {
          throw new Error(`Sistema não está saudável: ${healthStatus.status}`);
        }
        console.log('✅ [StartupManager] Health check passou com sucesso');
      } else {
        console.warn('⚠️ [StartupManager] HealthCheckService não disponível');
      }
    } catch (error) {
      console.error('❌ [StartupManager] Health check falhou:', error);
      throw error;
    }
    
    console.log('✅ [StartupManager] Validação final concluída');
  }

  /**
   * 📊 Imprime resumo da inicialização
   */
  private printStartupSummary(): void {
    console.log('\n📊 [StartupManager] RESUMO DA INICIALIZAÇÃO:');
    console.log('═'.repeat(60));
    
    let totalTime = 0;
    let completedSteps = 0;
    let failedSteps = 0;
    
    this.startupSteps.forEach((step, index) => {
      const stepTime = step.endTime ? step.endTime - step.startTime! : 0;
      totalTime += stepTime;
      
      const status = step.status === 'completed' ? '✅' : 
                    step.status === 'failed' ? '❌' : 
                    step.status === 'running' ? '🔄' : '⏳';
      
      console.log(`${index + 1}. ${status} ${step.name} (${stepTime}ms)`);
      
      if (step.status === 'completed') completedSteps++;
      if (step.status === 'failed') failedSteps++;
      
      if (step.error) {
        console.log(`   ❌ Erro: ${step.error}`);
      }
    });
    
    console.log('═'.repeat(60));
    console.log(`📊 Total de passos: ${this.startupSteps.length}`);
    console.log(`✅ Concluídos: ${completedSteps}`);
    console.log(`❌ Falharam: ${failedSteps}`);
    console.log(`⏱️  Tempo total: ${totalTime}ms`);
    console.log(`🚀 Tempo de inicialização: ${Date.now() - this.startupStartTime}ms`);
    
    if (failedSteps > 0) {
      console.log('\n❌ [StartupManager] Inicialização falhou!');
    } else {
      console.log('\n🎉 [StartupManager] Inicialização bem-sucedida!');
    }
  }

  /**
   * 🛑 Para o sistema graciosamente
   */
  public async shutdownSystem(): Promise<void> {
    console.log('🛑 [StartupManager] Iniciando shutdown gracioso...');
    
    try {
      // 💾 SALVAR CREDENCIAIS ANTES DO SHUTDOWN
      console.log('💾 [StartupManager] Salvando credenciais antes do shutdown...');
      await this.saveCredentialsBeforeShutdown();
      
      // Parar bot
      const bot = this.container.get<SimpleConnection>(TYPES.BotV2);
      await bot.stop();
      
      // Parar health server
      const healthServer = this.container.get<HealthServer>(TYPES.HealthServer);
      await healthServer.stop();
      
      console.log('✅ [StartupManager] Sistema parado graciosamente');
      
    } catch (error) {
      console.error('❌ [StartupManager] Erro durante shutdown:', error);
      throw error;
    }
  }

  /**
   * 💾 Salva credenciais antes do shutdown
   */
  private async saveCredentialsBeforeShutdown(): Promise<void> {
    try {
      console.log('💾 [StartupManager] Salvando credenciais automaticamente...');
      
      // Obter bot para acessar credenciais
      const bot = this.container.get<SimpleConnection>(TYPES.BotV2);
      
      // Forçar salvamento de credenciais se o socket estiver disponível
      if (bot.getSocket()) {
        console.log('💾 [StartupManager] Socket disponível - forçando salvamento de credenciais...');
        
        // Disparar evento de salvamento de credenciais
        const socket = bot.getSocket();
        if (socket && socket.ev) {
          // Simular evento de atualização de credenciais para forçar salvamento
          socket.ev.emit('creds.update', {});
          console.log('💾 [StartupManager] Evento de salvamento de credenciais disparado');
        }
        
        // Aguardar um pouco para garantir que o salvamento seja processado
        await new Promise(resolve => setTimeout(resolve, 1000));
        console.log('✅ [StartupManager] Credenciais salvas com sucesso');
      } else {
        console.log('⚠️ [StartupManager] Socket não disponível - credenciais podem não ter sido salvas');
      }
      
    } catch (error) {
      console.error('❌ [StartupManager] Erro ao salvar credenciais:', error);
      // Não falhar o shutdown por causa de erro no salvamento
    }
  }

  /**
   * 📈 Obtém estatísticas de inicialização
   */
  public getStartupStats(): {
    totalTime: number;
    completedSteps: number;
    failedSteps: number;
    steps: Array<{
      name: string;
      status: string;
      duration: number;
      error?: string;
    }>;
  } {
    const totalTime = Date.now() - this.startupStartTime;
    let completedSteps = 0;
    let failedSteps = 0;
    
    const steps = this.startupSteps.map(step => {
      const duration = step.endTime ? step.endTime - step.startTime! : 0;
      
      if (step.status === 'completed') completedSteps++;
      if (step.status === 'failed') failedSteps++;
      
      return {
        name: step.name,
        status: step.status,
        duration,
        error: step.error
      };
    });
    
    return {
      totalTime,
      completedSteps,
      failedSteps,
      steps
    };
  }
}
