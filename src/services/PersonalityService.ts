/**
 * 🎭 PERSONALITY SERVICE
 * 
 * Serviço para gerenciamento de personalidades.
 */

import { injectable } from 'inversify';

@injectable()
export class PersonalityService {
  constructor() {}

  /**
   * 🎭 Obtém personalidade
   */
  async getPersonality(name: string): Promise<any> {
    console.log('🎭 [PersonalityService] Obtendo personalidade:', name);
    return { name, description: 'Personalidade teste' };
  }

  /**
   * 📝 Atualiza personalidade
   */
  async updatePersonality(name: string, data: any): Promise<boolean> {
    console.log('📝 [PersonalityService] Atualizando personalidade:', name);
    return true;
  }
}
