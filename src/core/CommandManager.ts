/**
 * 🎮 COMMAND MANAGER
 * 
 * Gerenciador de comandos do sistema V2.
 */

import { injectable } from 'inversify';
import { BaseCommandV2 } from './BaseCommandV2';
import { BaseCommandV2Legacy } from './BaseCommandV2Legacy';

@injectable()
export class CommandManager {
  private commands: Map<string, BaseCommandV2 | BaseCommandV2Legacy | any> = new Map();
  private aliases: Map<string, string> = new Map();

  constructor() {}

  /**
   * 📝 Registra comando
   */
  registerCommand(command: BaseCommandV2 | BaseCommandV2Legacy | any): void {
    const name = command.getName();
    this.commands.set(name, command);
    
    // Registrar aliases
    const aliases = command.getAliases();
    aliases.forEach((alias: string) => {
      this.aliases.set(alias, name);
    });
    
    console.log(`✅ [CommandManager] Comando registrado: ${name}`);
  }

  /**
   * 🔍 Busca comando
   */
  getCommand(name: string): BaseCommandV2 | BaseCommandV2Legacy | any | null {
    return this.commands.get(name) || this.commands.get(this.aliases.get(name) || '') || null;
  }

  /**
   * 📋 Lista todos os comandos
   */
  getAllCommands(): (BaseCommandV2 | BaseCommandV2Legacy | any)[] {
    return Array.from(this.commands.values());
  }

  /**
   * 📊 Obtém estatísticas
   */
  getStats(): { totalCommands: number; totalAliases: number } {
    return {
      totalCommands: this.commands.size,
      totalAliases: this.aliases.size
    };
  }
}
