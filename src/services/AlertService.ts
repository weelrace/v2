/**
 * 🚨 ALERT SERVICE
 * 
 * Serviço para gerenciamento de alertas.
 */

import { injectable } from 'inversify';

@injectable()
export class AlertService {
  constructor() {}

  /**
   * 🚨 Envia alerta
   */
  async sendAlert(message: string, type: string = 'info'): Promise<void> {
    console.log(`🚨 [AlertService] ${type.toUpperCase()}: ${message}`);
  }

  /**
   * 📋 Lista alertas
   */
  async getAlerts(): Promise<any[]> {
    return [];
  }
}
