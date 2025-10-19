/**
 * 👥 PARTICIPANT SERVICE
 * 
 * Serviço para gerenciamento de participantes.
 */

import { injectable } from 'inversify';

@injectable()
export class ParticipantService {
  constructor() {}

  /**
   * 👥 Adiciona participante
   */
  async addParticipant(groupId: string, userId: string): Promise<boolean> {
    console.log('👥 [ParticipantService] Adicionando participante:', userId);
    return true;
  }

  /**
   * 🗑️ Remove participante
   */
  async removeParticipant(groupId: string, userId: string): Promise<boolean> {
    console.log('🗑️ [ParticipantService] Removendo participante:', userId);
    return true;
  }
}
