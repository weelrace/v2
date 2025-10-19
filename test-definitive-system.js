/**
 * 🧪 TESTE DO SISTEMA DEFINITIVO COM YT-DLP
 * 
 * Teste do sistema que resolve erro 403 usando yt-dlp
 */

const { DefinitiveYouTubeUtil } = require('./dist/utils/DefinitiveYouTubeUtil.js');

async function testDefinitiveSystem() {
  console.log('🧪 [TESTE] Iniciando teste do sistema definitivo...');
  console.log('🧪 [TESTE] ===========================================');

  try {
    // Teste 1: Verificar versão do yt-dlp
    console.log('🧪 [TESTE] 1. Verificando versão do yt-dlp...');
    const version = await DefinitiveYouTubeUtil.getVersion();
    console.log(`✅ [TESTE] Versão do yt-dlp: ${version}`);

    // Teste 2: Busca de música
    console.log('\n🧪 [TESTE] 2. Testando busca de música...');
    const videoInfo = await DefinitiveYouTubeUtil.youtubeMedia('música teste');
    
    if (videoInfo) {
      console.log('✅ [TESTE] Música encontrada:');
      console.log(`📝 Título: ${videoInfo.title}`);
      console.log(`🆔 ID: ${videoInfo.id_video}`);
      console.log(`⏱️ Duração: ${videoInfo.duration_formatted}`);
      console.log(`📺 Canal: ${videoInfo.channel}`);

      // Teste 3: Download com yt-dlp
      console.log('\n🧪 [TESTE] 3. Testando download com yt-dlp...');
      try {
        const audioBuffer = await DefinitiveYouTubeUtil.downloadAudio(videoInfo.id_video);
        console.log(`✅ [TESTE] Download definitivo concluído: ${audioBuffer.length} bytes`);
        console.log('🎉 [TESTE] SUCESSO! Sistema definitivo funcionando!');
      } catch (downloadError) {
        console.error(`❌ [TESTE] Download falhou: ${downloadError.message}`);
      }

    } else {
      console.log('❌ [TESTE] Nenhuma música encontrada.');
    }

    console.log('\n✅ [TESTE] Teste do sistema definitivo concluído!');

  } catch (error) {
    console.error('❌ [TESTE] Erro no teste:', error);
  }
}

// Executar teste
testDefinitiveSystem();
