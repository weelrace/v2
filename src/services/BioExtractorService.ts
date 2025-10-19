/**
 * 📄 BIO EXTRACTOR SERVICE
 * 
 * Serviço para extração de informações de biografia.
 */

import { injectable } from 'inversify';

@injectable()
export class BioExtractorService {
  constructor() {}

  /**
   * 📄 Extrai informações da biografia
   */
  async extractBioInfo(bio: string): Promise<any> {
    console.log('📄 [BioExtractorService] Extraindo informações da biografia');
    return { bio, extracted: true };
  }
}
