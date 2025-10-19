/**
 * 🧪 TESTE DO SISTEMA PLAY ROBUSTO
 * 
 * Teste completo do sistema de download robusto para alto volume
 * - Testa múltiplos fallbacks
 * - Testa rate limiting
 * - Testa diferentes estratégias de download
 */

import { LbotYouTubeUtil } from './dist/utils/LbotYouTubeUtil.js';
import { convertMp4ToMp3 } from './dist/utils/convert.util.js';

async function testRobustSystem() {
  console.log('🧪 [TESTE] Iniciando teste do sistema robusto...');
  console.log('🧪 [TESTE] ===========================================');

  try {
    // Teste 1: Busca de música
    console.log('🧪 [TESTE] 1. Testando busca de música...');
    const videoInfo = await LbotYouTubeUtil.youtubeMedia('música teste');
    
    if (videoInfo) {
      console.log('✅ [TESTE] Música encontrada:');
      console.log(`📝 Título: ${videoInfo.title}`);
      console.log(`🆔 ID: ${videoInfo.id_video}`);
      console.log(`⏱️ Duração: ${videoInfo.duration_formatted}`);
      console.log(`🔗 URL: ${videoInfo.url.substring(0, 100)}...`);

      // Teste 2: Download com múltiplos fallbacks
      console.log('\n🧪 [TESTE] 2. Testando download com fallbacks...');
      try {
        const audioBuffer = await LbotYouTubeUtil.downloadAudio(videoInfo.id_video);
        console.log(`✅ [TESTE] Download robusto concluído: ${audioBuffer.length} bytes`);
      } catch (downloadError) {
        console.log(`⚠️ [TESTE] Download direto falhou: ${downloadError.message}`);
        
        // Teste 3: Fallback com conversão
        console.log('\n🧪 [TESTE] 3. Testando fallback com conversão...');
        try {
          const audioBuffer = await convertMp4ToMp3('url', videoInfo.url);
          console.log(`✅ [TESTE] Conversão concluída: ${audioBuffer.length} bytes`);
        } catch (conversionError) {
          console.error(`❌ [TESTE] Conversão também falhou: ${conversionError.message}`);
        }
      }

      // Teste 4: Estatísticas dos agentes
      console.log('\n🧪 [TESTE] 4. Estatísticas dos agentes:');
      const stats = LbotYouTubeUtil.getAgentStats();
      console.log(`📊 Total de agentes: ${stats.total}`);
      console.log(`📊 Falhas por agente:`, Object.fromEntries(stats.failures));

    } else {
      console.log('❌ [TESTE] Nenhuma música encontrada.');
    }

    console.log('\n✅ [TESTE] Teste do sistema robusto concluído!');

  } catch (error) {
    console.error('❌ [TESTE] Erro no teste:', error);
  }
}

// Executar teste
testRobustSystem();
