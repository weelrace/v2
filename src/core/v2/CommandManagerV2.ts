/**
 * 🎮 COMMAND MANAGER V2 - GERENCIADOR DE COMANDOS
 * 
 * Gerenciador unificado de comandos do sistema V2.
 * Versão V2 com melhor performance, organização e funcionalidades.
 * 
 * @author Wellington
 * @version 2.0.0
 */

import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { BaseCommandV2 } from './BaseCommandV2';
// import { BaseCommandV2Legacy } from './BaseCommandV2Legacy'; // TODO: Implementar se necessário
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';

/**
 * 📊 ESTATÍSTICAS DO GERENCIADOR
 */
interface ManagerStats {
  totalCommands: number;
  totalAliases: number;
  activeCommands: number;
  disabledCommands: number;
  mostUsedCommand: string;
  leastUsedCommand: string;
  averageUsage: number;
  lastActivity: Date;
}

/**
 * 🔍 RESULTADO DE BUSCA DE COMANDO
 */
interface CommandSearchResult {
  command: BaseCommandV2 | any | null;
  foundBy: 'name' | 'alias' | 'category';
  searchTerm: string;
  executionTime: number;
}

@injectable()
export class CommandManagerV2 {
  private commands: Map<string, BaseCommandV2 | any> = new Map();
  private aliases: Map<string, string> = new Map();
  private categories: Map<string, Set<string>> = new Map();
  private disabledCommands: Set<string> = new Set();
  private commandUsage: Map<string, number> = new Map();
  private commandLastUsed: Map<string, Date> = new Map();

  constructor(
    @inject(TYPES.CommandLogServiceV2) private commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) private statsService: StatsServiceV2
  ) {
    this.initializeCategories();
  }

  /**
   * 📝 Registra comando
   */
  registerCommand(command: BaseCommandV2 | any): boolean {
    try {
      const name = command.name || command.getName?.();
      if (!name) {
        console.error('❌ [CommandManagerV2] Comando sem nome válido');
        return false;
      }

      // Verificar se já existe
      if (this.commands.has(name)) {
        console.warn(`⚠️ [CommandManagerV2] Comando ${name} já registrado, sobrescrevendo`);
      }

      // Registrar comando
      this.commands.set(name, command);
      this.commandUsage.set(name, 0);
      this.commandLastUsed.set(name, new Date());

      // Registrar aliases
      const aliases = command.aliases || command.getAliases?.() || [];
      aliases.forEach((alias: string) => {
        if (this.aliases.has(alias)) {
          console.warn(`⚠️ [CommandManagerV2] Alias ${alias} já existe, sobrescrevendo`);
        }
        this.aliases.set(alias, name);
      });

      // Registrar categoria
      const category = command.category || 'misc';
      if (!this.categories.has(category)) {
        this.categories.set(category, new Set());
      }
      this.categories.get(category)!.add(name);

      console.log(`✅ [CommandManagerV2] Comando registrado: ${name} (${aliases.length} aliases)`);
      return true;

    } catch (error) {
      console.error('❌ [CommandManagerV2] Erro ao registrar comando:', error);
      return false;
    }
  }

  /**
   * 🔍 Busca comando
   */
  getCommand(name: string): BaseCommandV2 | any | null {
    const startTime = Date.now();
    
    try {
      // Buscar por nome direto
      if (this.commands.has(name)) {
        const command = this.commands.get(name)!;
        this.updateUsage(name, Date.now() - startTime);
        return command;
      }

      // Buscar por alias
      if (this.aliases.has(name)) {
        const actualName = this.aliases.get(name)!;
        const command = this.commands.get(actualName)!;
        this.updateUsage(actualName, Date.now() - startTime);
        return command;
      }

      // Buscar por categoria (comando.categoria)
      for (const [category, commands] of this.categories) {
        if (commands.has(name)) {
          const command = this.commands.get(name)!;
          this.updateUsage(name, Date.now() - startTime);
          return command;
        }
      }

      return null;

    } catch (error) {
      console.error('❌ [CommandManagerV2] Erro ao buscar comando:', error);
      return null;
    }
  }

  /**
   * 🔍 Busca comando com resultado detalhado
   */
  searchCommand(searchTerm: string): CommandSearchResult {
    const startTime = Date.now();
    
    try {
      const term = searchTerm.toLowerCase();

      // Buscar por nome direto
      if (this.commands.has(term)) {
        return {
          command: this.commands.get(term)!,
          foundBy: 'name',
          searchTerm: term,
          executionTime: Date.now() - startTime
        };
      }

      // Buscar por alias
      if (this.aliases.has(term)) {
        const actualName = this.aliases.get(term)!;
        return {
          command: this.commands.get(actualName)!,
          foundBy: 'alias',
          searchTerm: term,
          executionTime: Date.now() - startTime
        };
      }

      // Buscar por categoria
      for (const [category, commands] of this.categories) {
        if (commands.has(term)) {
          return {
            command: this.commands.get(term)!,
            foundBy: 'category',
            searchTerm: term,
            executionTime: Date.now() - startTime
          };
        }
      }

      return {
        command: null,
        foundBy: 'name',
        searchTerm: term,
        executionTime: Date.now() - startTime
      };

    } catch (error) {
      console.error('❌ [CommandManagerV2] Erro ao buscar comando:', error);
      return {
        command: null,
        foundBy: 'name',
        searchTerm: searchTerm,
        executionTime: Date.now() - startTime
      };
    }
  }

  /**
   * 📋 Lista todos os comandos
   */
  getAllCommands(): (BaseCommandV2 | any)[] {
    return Array.from(this.commands.values());
  }

  /**
   * 📋 Lista comandos por categoria
   */
  getCommandsByCategory(category: string): (BaseCommandV2 | any)[] {
    const categoryCommands = this.categories.get(category);
    if (!categoryCommands) {
      return [];
    }

    return Array.from(categoryCommands)
      .map(name => this.commands.get(name))
      .filter(command => command !== undefined);
  }

  /**
   * 📋 Lista todas as categorias
   */
  getCategories(): string[] {
    return Array.from(this.categories.keys());
  }

  /**
   * 📊 Obtém estatísticas
   */
  getStats(): ManagerStats {
    const totalCommands = this.commands.size;
    const totalAliases = this.aliases.size;
    const activeCommands = totalCommands - this.disabledCommands.size;
    const disabledCommands = this.disabledCommands.size;

    // Encontrar comando mais usado
    let mostUsedCommand = '';
    let maxUsage = 0;
    for (const [name, usage] of this.commandUsage) {
      if (usage > maxUsage) {
        maxUsage = usage;
        mostUsedCommand = name;
      }
    }

    // Encontrar comando menos usado
    let leastUsedCommand = '';
    let minUsage = Infinity;
    for (const [name, usage] of this.commandUsage) {
      if (usage < minUsage) {
        minUsage = usage;
        leastUsedCommand = name;
      }
    }

    // Calcular uso médio
    const totalUsage = Array.from(this.commandUsage.values()).reduce((sum, usage) => sum + usage, 0);
    const averageUsage = totalCommands > 0 ? totalUsage / totalCommands : 0;

    // Encontrar última atividade
    let lastActivity = new Date(0);
    for (const date of this.commandLastUsed.values()) {
      if (date > lastActivity) {
        lastActivity = date;
      }
    }

    return {
      totalCommands,
      totalAliases,
      activeCommands,
      disabledCommands,
      mostUsedCommand,
      leastUsedCommand,
      averageUsage,
      lastActivity
    };
  }

  /**
   * 🚫 Desabilita comando
   */
  disableCommand(commandName: string): boolean {
    try {
      if (!this.commands.has(commandName)) {
        console.warn(`⚠️ [CommandManagerV2] Comando ${commandName} não encontrado`);
        return false;
      }

      this.disabledCommands.add(commandName);
      console.log(`🚫 [CommandManagerV2] Comando ${commandName} desabilitado`);
      return true;

    } catch (error) {
      console.error('❌ [CommandManagerV2] Erro ao desabilitar comando:', error);
      return false;
    }
  }

  /**
   * ✅ Habilita comando
   */
  enableCommand(commandName: string): boolean {
    try {
      if (!this.commands.has(commandName)) {
        console.warn(`⚠️ [CommandManagerV2] Comando ${commandName} não encontrado`);
        return false;
      }

      this.disabledCommands.delete(commandName);
      console.log(`✅ [CommandManagerV2] Comando ${commandName} habilitado`);
      return true;

    } catch (error) {
      console.error('❌ [CommandManagerV2] Erro ao habilitar comando:', error);
      return false;
    }
  }

  /**
   * 🔍 Verifica se comando está habilitado
   */
  isCommandEnabled(commandName: string): boolean {
    return !this.disabledCommands.has(commandName);
  }

  /**
   * 📊 Atualiza uso do comando
   */
  private updateUsage(commandName: string, executionTime: number): void {
    try {
      const currentUsage = this.commandUsage.get(commandName) || 0;
      this.commandUsage.set(commandName, currentUsage + 1);
      this.commandLastUsed.set(commandName, new Date());

      // Registrar no serviço de estatísticas
      this.statsService.recordCommandUsage(commandName, executionTime);

    } catch (error) {
      console.error('❌ [CommandManagerV2] Erro ao atualizar uso:', error);
    }
  }

  /**
   * 🏗️ Inicializa categorias
   */
  private initializeCategories(): void {
    const defaultCategories = [
      'admin', 'user', 'owner', 'utility', 'entertainment',
      'music', 'download', 'ai', 'brincadeiras', 'misc',
      'info', 'general', 'utils'
    ];

    defaultCategories.forEach(category => {
      this.categories.set(category, new Set());
    });
  }

  /**
   * 🔄 Reinicia gerenciador
   */
  async restart(): Promise<void> {
    try {
      console.log('🔄 [CommandManagerV2] Reiniciando gerenciador...');
      
      // Limpar dados
      this.commands.clear();
      this.aliases.clear();
      this.categories.clear();
      this.disabledCommands.clear();
      this.commandUsage.clear();
      this.commandLastUsed.clear();
      
      // Reinicializar categorias
      this.initializeCategories();
      
      console.log('✅ [CommandManagerV2] Gerenciador reiniciado');
    } catch (error) {
      console.error('❌ [CommandManagerV2] Erro ao reiniciar gerenciador:', error);
    }
  }
}
