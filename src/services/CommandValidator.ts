/**
 * ✅ COMMAND VALIDATOR
 * 
 * Validador de comandos.
 */

import { injectable } from 'inversify';

@injectable()
export class CommandValidator {
  constructor() {}

  /**
   * ✅ Valida comando
   */
  validateCommand(command: string): boolean {
    return Boolean(command && command.length > 0 && command.startsWith('!'));
  }

  /**
   * 🔍 Valida argumentos
   */
  validateArguments(args: string[]): boolean {
    return Array.isArray(args);
  }
}
