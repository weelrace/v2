/**
 * ⚠️ WARNING SERVICE
 * 
 * Serviço para gerenciamento de avisos.
 */

import { injectable } from 'inversify';

@injectable()
export class WarningService {
  constructor() {}

  /**
   * ⚠️ Adiciona aviso
   */
  async addWarning(userId: string, reason: string): Promise<boolean> {
    console.log('⚠️ [WarningService] Adicionando aviso para:', userId);
    return true;
  }

  /**
   * 📋 Obtém avisos do usuário
   */
  async getUserWarnings(userId: string): Promise<any[]> {
    return [];
  }
}
