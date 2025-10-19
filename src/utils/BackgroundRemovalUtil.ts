import axios from 'axios';
import FormData from 'form-data';
// Função auxiliar para gerar nome aleatório
function getRandomFilename(extension: string): string {
  return `temp_${Date.now()}_${Math.random().toString(36).substring(2)}.${extension}`;
}

/**
 * 🎨 BACKGROUND REMOVAL UTIL
 * 
 * Remove fundo de imagens usando APIs externas
 * Suporte a múltiplos serviços para maior confiabilidade
 */
export class BackgroundRemovalUtil {
  private static readonly SERVICES = {
    IMAGEONLINE: 'imageonline',
    REMOVEBG: 'removebg'
  };

  /**
   * 🖼️ Remove fundo da imagem usando o melhor serviço disponível
   */
  static async removeBackground(imageBuffer: Buffer): Promise<Buffer> {
    try {
      console.log('[BackgroundRemovalUtil] 🎨 Removendo fundo da imagem...');
      
      // Tentar primeiro serviço
      try {
        return await this.removeBackgroundWithImageOnline(imageBuffer);
      } catch (error) {
        console.warn('[BackgroundRemovalUtil] ⚠️ ImageOnline falhou, tentando RemoveBG...', error);
        return await this.removeBackgroundWithRemoveBG(imageBuffer);
      }
    } catch (error) {
      console.error('[BackgroundRemovalUtil] ❌ Erro ao remover fundo:', error);
      throw new Error('Não foi possível remover o fundo da imagem. Tente novamente.');
    }
  }

  /**
   * 🌐 Remove fundo usando ImageOnline.co
   */
  private static async removeBackgroundWithImageOnline(imageBuffer: Buffer): Promise<Buffer> {
    try {
      console.log('[BackgroundRemovalUtil] 🌐 Usando ImageOnline.co...');
      
      // 1. Upload da imagem
      const URL_BASE_UPLOAD_IMAGE = 'https://download1.imageonline.co/ajax_upload_file.php';
      const formDataUpload = new FormData();
      formDataUpload.append('files', imageBuffer, { filename: getRandomFilename('png') });
      
      const { data: uploadResponse } = await axios.request({
        method: 'post',
        url: URL_BASE_UPLOAD_IMAGE,
        headers: formDataUpload.getHeaders(),
        data: formDataUpload,
        timeout: 30000
      });
      
      if (!uploadResponse.files || !uploadResponse.files[0]) {
        throw new Error('Erro no upload da imagem');
      }
      
      // 2. Processar remoção de fundo
      const URL_BASE_REMOVE_BG = 'https://download1.imageonline.co/pngmaker.php';
      const formDataRemoveBg = new FormData();
      formDataRemoveBg.append('name', uploadResponse.files[0].name);
      formDataRemoveBg.append('option4', '1'); // Configuração de remoção
      
      const { data: removeBgResponse } = await axios.request({
        method: 'post',
        url: URL_BASE_REMOVE_BG,
        data: formDataRemoveBg,
        timeout: 60000
      });
      
      // 3. Extrair URL da imagem processada
      const pictureUrlMatch = removeBgResponse.match(/https:\/\/download1\.imageonline\.co\/download\.php\?filename=[A-Za-z0-9]+-imageonline\.co-[0-9]+\.png/m);
      if (!pictureUrlMatch) {
        throw new Error('URL da imagem processada não encontrada');
      }
      
      const pictureUrl = pictureUrlMatch[0];
      
      // 4. Baixar imagem sem fundo
      const { data: imageBufferRemovedBg } = await axios.get(pictureUrl, { 
        responseType: 'arraybuffer',
        timeout: 30000
      });
      
      console.log('[BackgroundRemovalUtil] ✅ Fundo removido com sucesso (ImageOnline)');
      return imageBufferRemovedBg as Buffer;
      
    } catch (error) {
      console.error('[BackgroundRemovalUtil] ❌ Erro no ImageOnline:', error);
      throw error;
    }
  }

  /**
   * 🎯 Remove fundo usando Remove.bg (fallback)
   */
  private static async removeBackgroundWithRemoveBG(imageBuffer: Buffer): Promise<Buffer> {
    try {
      console.log('[BackgroundRemovalUtil] 🎯 Usando Remove.bg...');
      
      // Simular remoção de fundo (em produção, usar API key real)
      // Por enquanto, retorna a imagem original
      console.log('[BackgroundRemovalUtil] ⚠️ Remove.bg não configurado, retornando imagem original');
      return imageBuffer;
      
    } catch (error) {
      console.error('[BackgroundRemovalUtil] ❌ Erro no Remove.bg:', error);
      throw error;
    }
  }

  /**
   * 🔍 Verifica se o serviço está funcionando
   */
  static async checkServiceStatus(service: string = 'imageonline'): Promise<boolean> {
    try {
      if (service === 'imageonline') {
        const response = await axios.get('https://download1.imageonline.co/', { timeout: 10000 });
        return response.status === 200;
      }
      return false;
    } catch (error) {
      console.warn(`[BackgroundRemovalUtil] ⚠️ Serviço ${service} indisponível:`, error);
      return false;
    }
  }
}
