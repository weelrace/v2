/**
 * 🎵 TESTE SIMPLES DO COMANDO PLAY
 * 
 * Teste direto do sistema simplificado baseado no lbot
 * Para verificar se o download do YouTube funciona
 */

const { LbotYouTubeUtil } = require('./dist/utils/LbotYouTubeUtil');
const { convertMp4ToMp3 } = require('./dist/utils/convert.util');

async function testPlay() {
  console.log('🎵 [TESTE] Iniciando teste do comando play simplificado...');
  
  try {
    // Teste 1: Buscar música
    console.log('🎵 [TESTE] 1. Buscando música...');
    const searchQuery = 'música teste';
    const videoInfo = await LbotYouTubeUtil.youtubeMedia(searchQuery);
    
    if (!videoInfo) {
      console.log('❌ [TESTE] Nenhuma música encontrada');
      return;
    }
    
    console.log('✅ [TESTE] Música encontrada:');
    console.log(`📝 Título: ${videoInfo.title}`);
    console.log(`🆔 ID: ${videoInfo.id_video}`);
    console.log(`⏱️ Duração: ${videoInfo.duration_formatted}`);
    console.log(`🔗 URL: ${videoInfo.url.substring(0, 100)}...`);
    
    // Teste 2: Conversão para MP3
    console.log('🎵 [TESTE] 2. Convertendo para MP3...');
    const audioBuffer = await convertMp4ToMp3('url', videoInfo.url);
    
    console.log(`✅ [TESTE] Conversão concluída: ${audioBuffer.length} bytes`);
    
    // Teste 3: Salvar arquivo de teste
    console.log('🎵 [TESTE] 3. Salvando arquivo de teste...');
    const fs = require('fs');
    const fileName = `teste-${Date.now()}.mp3`;
    fs.writeFileSync(fileName, audioBuffer);
    
    console.log(`✅ [TESTE] Arquivo salvo: ${fileName}`);
    console.log('🎉 [TESTE] TESTE CONCLUÍDO COM SUCESSO!');
    
  } catch (error) {
    console.error('❌ [TESTE] Erro no teste:', error);
  }
}

// Executar teste
testPlay();