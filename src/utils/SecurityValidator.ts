/**
 * 🛡️ SECURITY VALIDATOR
 * 
 * Validador de segurança para o sistema.
 */

import { injectable } from 'inversify';

@injectable()
export class SecurityValidator {
  constructor() {}

  /**
   * 🛡️ Valida entrada
   */
  validateInput(input: string): boolean {
    return Boolean(input && input.length > 0 && input.length < 1000);
  }

  /**
   * 🔒 Valida permissões
   */
  validatePermissions(userLevel: string, requiredLevel: string): boolean {
    const levels = { member: 1, admin: 2, owner: 3 };
    return levels[userLevel as keyof typeof levels] >= levels[requiredLevel as keyof typeof levels];
  }
}