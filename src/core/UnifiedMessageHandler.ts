/**
 * 💬 UNIFIED MESSAGE HANDLER
 * 
 * Handler unificado para mensagens.
 */

import { injectable } from 'inversify';

@injectable()
export class UnifiedMessageHandler {
  constructor() {}

  /**
   * 📨 Processa mensagem
   */
  async processMessage(sock: any, message: any): Promise<void> {
    console.log('📨 [UnifiedMessageHandler] Processando mensagem:', message);
  }

  /**
   * 📨 Processa mensagem (alias)
   */
  async handleMessage(messageData: any): Promise<void> {
    console.log('📨 [UnifiedMessageHandler] Processando mensagem:', messageData);
  }

  /**
   * 🔄 Processa resposta
   */
  async handleResponse(responseData: any): Promise<void> {
    console.log('🔄 [UnifiedMessageHandler] Processando resposta:', responseData);
  }
}
