/**
 * 👋 WELCOME SERVICE
 * 
 * Serviço para gerenciamento de mensagens de boas-vindas.
 */

import { injectable } from 'inversify';

@injectable()
export class WelcomeService {
  constructor() {}

  /**
   * 👋 Envia mensagem de boas-vindas
   */
  async sendWelcomeMessage(groupId: string, userId: string): Promise<void> {
    console.log('👋 [WelcomeService] Enviando mensagem de boas-vindas');
  }

  /**
   * ⚙️ Configura mensagem de boas-vindas
   */
  async setWelcomeMessage(groupId: string, message: string): Promise<boolean> {
    console.log('⚙️ [WelcomeService] Configurando mensagem de boas-vindas');
    return true;
  }
}
