import { Container } from 'inversify';
import { TYPES } from '@/config/container-v2';

/**
 * 🏗️ ORDERED INITIALIZER
 * 
 * Sistema de inicialização ordenada para evitar conflitos
 * e garantir que dependências sejam carregadas na ordem correta.
 * 
 * @author Wellington
 * @version 1.0.0
 * @since 2024-01-15
 */

export interface InitializationStep {
  name: string;
  priority: number;
  dependencies: string[];
  initialize: () => Promise<void>;
  cleanup?: () => Promise<void>;
}

export class OrderedInitializer {
  private steps: InitializationStep[] = [];
  private initializedSteps: Set<string> = new Set();
  private container: Container;

  constructor(container: Container) {
    this.container = container;
  }

  /**
   * 📝 Registrar passo de inicialização
   */
  public registerStep(step: InitializationStep): void {
    this.steps.push(step);
    console.log(`📝 [OrderedInitializer] Passo registrado: ${step.name} (prioridade: ${step.priority})`);
  }

  /**
   * 🚀 Executar inicialização ordenada
   */
  public async initialize(): Promise<void> {
    try {
      console.log('🚀 [OrderedInitializer] Iniciando inicialização ordenada...');

      // Ordenar passos por prioridade (menor número = maior prioridade)
      this.steps.sort((a, b) => a.priority - b.priority);

      console.log(`📋 [OrderedInitializer] ${this.steps.length} passos registrados`);

      // Executar cada passo na ordem correta
      for (const step of this.steps) {
        await this.executeStep(step);
      }

      console.log('✅ [OrderedInitializer] Inicialização ordenada concluída com sucesso!');

    } catch (error) {
      console.error('❌ [OrderedInitializer] Erro na inicialização ordenada:', error);
      await this.cleanup();
      throw error;
    }
  }

  /**
   * 🔧 Executar passo específico
   */
  private async executeStep(step: InitializationStep): Promise<void> {
    try {
      // Verificar se dependências foram inicializadas
      for (const dependency of step.dependencies) {
        if (!this.initializedSteps.has(dependency)) {
          throw new Error(`Dependência '${dependency}' não foi inicializada para o passo '${step.name}'`);
        }
      }

      console.log(`🔧 [OrderedInitializer] Executando: ${step.name}`);
      await step.initialize();
      this.initializedSteps.add(step.name);
      console.log(`✅ [OrderedInitializer] Concluído: ${step.name}`);

    } catch (error) {
      console.error(`❌ [OrderedInitializer] Erro no passo '${step.name}':`, error);
      throw error;
    }
  }

  /**
   * 🧹 Limpeza em caso de erro
   */
  public async cleanup(): Promise<void> {
    try {
      console.log('🧹 [OrderedInitializer] Iniciando limpeza...');

      // Executar cleanup dos passos na ordem inversa
      const reverseSteps = [...this.steps].reverse();
      
      for (const step of reverseSteps) {
        if (this.initializedSteps.has(step.name) && step.cleanup) {
          try {
            console.log(`🧹 [OrderedInitializer] Limpando: ${step.name}`);
            await step.cleanup();
          } catch (error) {
            console.error(`❌ [OrderedInitializer] Erro na limpeza de '${step.name}':`, error);
          }
        }
      }

      this.initializedSteps.clear();
      console.log('✅ [OrderedInitializer] Limpeza concluída');

    } catch (error) {
      console.error('❌ [OrderedInitializer] Erro na limpeza:', error);
    }
  }

  /**
   * 📊 Obter status da inicialização
   */
  public getStatus(): { total: number; initialized: number; pending: string[] } {
    const pending = this.steps
      .filter(step => !this.initializedSteps.has(step.name))
      .map(step => step.name);

    return {
      total: this.steps.length,
      initialized: this.initializedSteps.size,
      pending
    };
  }

  /**
   * 🔍 Verificar se passo foi inicializado
   */
  public isStepInitialized(stepName: string): boolean {
    return this.initializedSteps.has(stepName);
  }
}

/**
 * 🏭 Factory para criar inicializador com passos padrão
 */
export function createOrderedInitializer(container: Container): OrderedInitializer {
  const initializer = new OrderedInitializer(container);

  // ✅ PASSOS DE INICIALIZAÇÃO ORDENADOS
  // Prioridade 1-10: Core services
  // Prioridade 11-20: Database services  
  // Prioridade 21-30: Business services
  // Prioridade 31-40: Handlers
  // Prioridade 41-50: Commands
  // Prioridade 51-60: Final setup

  // Passo 1: Database connection
  initializer.registerStep({
    name: 'database',
    priority: 1,
    dependencies: [],
    initialize: async () => {
      console.log('🔧 [OrderedInitializer] Conectando ao banco de dados...');
      // Database connection logic here
    }
  });

  // Passo 2: Cache services
  initializer.registerStep({
    name: 'cache',
    priority: 2,
    dependencies: ['database'],
    initialize: async () => {
      console.log('🔧 [OrderedInitializer] Inicializando cache...');
      // Cache initialization logic here
    }
  });

  // Passo 3: Core services
  initializer.registerStep({
    name: 'core-services',
    priority: 3,
    dependencies: ['database', 'cache'],
    initialize: async () => {
      console.log('🔧 [OrderedInitializer] Inicializando serviços core...');
      // Core services initialization logic here
    }
  });

  // Passo 4: Handlers
  initializer.registerStep({
    name: 'handlers',
    priority: 4,
    dependencies: ['core-services'],
    initialize: async () => {
      console.log('🔧 [OrderedInitializer] Inicializando handlers...');
      // Handlers initialization logic here
    }
  });

  // Passo 5: Commands
  initializer.registerStep({
    name: 'commands',
    priority: 5,
    dependencies: ['handlers'],
    initialize: async () => {
      console.log('🔧 [OrderedInitializer] Inicializando comandos...');
      // Commands initialization logic here
    }
  });

  // Passo 6: Final setup
  initializer.registerStep({
    name: 'final-setup',
    priority: 6,
    dependencies: ['commands'],
    initialize: async () => {
      console.log('🔧 [OrderedInitializer] Configuração final...');
      // Final setup logic here
    }
  });

  return initializer;
}
