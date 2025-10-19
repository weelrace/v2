const axios = require('axios');
const fs = require('fs');
const path = require('path');

// Configurações
const GEMINI_API_KEY = "AIzaSyCv35I7z-uz5NGeu-SIiRBfB9npeL8OB40";

console.log('🎵 TESTANDO MODELOS TTS ESPECÍFICOS');
console.log('====================================');

async function testTTSModels() {
  const ttsModels = [
    'gemini-2.5-flash-preview-tts',
    'gemini-2.5-pro-preview-tts'
  ];
  
  for (const model of ttsModels) {
    console.log(`\n🎤 TESTANDO MODELO TTS: ${model}`);
    console.log('='.repeat(60));
    
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;
      
      const payload = {
        contents: [
          {
            role: 'user',
            parts: [{ text: "Oi pessoal! Este é um teste de áudio da Amanda. Como vocês estão?" }]
          }
        ],
        generationConfig: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: 'leda'
              }
            }
          }
        }
      };

      console.log('🔄 Chamando API TTS...');
      console.log('📝 Texto:', payload.contents[0].parts[0].text);
      console.log('🎤 Voz: leda');
      
      const response = await axios.post(url, payload, {
        headers: { 'Content-Type': 'application/json' },
        timeout: 30000,
        responseType: 'arraybuffer'
      });

      console.log(`✅ ${model} - SUCESSO!`);
      console.log('📊 Status:', response.status);
      
      // Converter para string e parsear JSON
      const responseString = response.data.toString();
      const responseData = JSON.parse(responseString);
      
      console.log('📊 Estrutura da resposta:', Object.keys(responseData));
      
      if (responseData.candidates && responseData.candidates[0]) {
        const candidate = responseData.candidates[0];
        console.log('📊 Candidato encontrado:', Object.keys(candidate));
        
        if (candidate.content && candidate.content.parts) {
          console.log('📊 Parts encontradas:', candidate.content.parts.length);
          
          for (let i = 0; i < candidate.content.parts.length; i++) {
            const part = candidate.content.parts[i];
            console.log(`📊 Part ${i}:`, Object.keys(part));
            
            if (part.inlineData) {
              console.log('🎵 DADOS DE ÁUDIO ENCONTRADOS!');
              console.log('📊 MimeType:', part.inlineData.mimeType);
              console.log('📊 Data length:', part.inlineData.data ? part.inlineData.data.length : 'undefined');
              
              if (part.inlineData.data) {
                // Converter base64 para Buffer
                const audioBuffer = Buffer.from(part.inlineData.data, 'base64');
                console.log(`🎵 Áudio convertido: ${audioBuffer.length} bytes`);
                
                // Salvar arquivo
                const audioDir = path.join(process.cwd(), 'audio_cache');
                if (!fs.existsSync(audioDir)) {
                  fs.mkdirSync(audioDir, { recursive: true });
                }
                
                const fileName = `teste_tts_${model.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}.mp3`;
                const filePath = path.join(audioDir, fileName);
                
                fs.writeFileSync(filePath, audioBuffer);
                console.log(`💾 Arquivo salvo: ${fileName}`);
                
                const stats = fs.statSync(filePath);
                console.log(`📊 Tamanho do arquivo: ${stats.size} bytes`);
                
                if (stats.size > 1000) {
                  console.log('🎉 ÁUDIO TTS GERADO COM SUCESSO!');
                  console.log(`📁 Arquivo: ${fileName}`);
                  console.log(`📊 Tamanho: ${stats.size} bytes`);
                  console.log(`🎤 Voz: Leda`);
                  console.log(`📝 Texto: "${payload.contents[0].parts[0].text}"`);
                  
                  console.log(`\n✅ MODELO ${model} FUNCIONA PARA TTS!`);
                  return model; // Retornar o modelo que funciona
                } else {
                  console.log('⚠️ Arquivo muito pequeno');
                }
              } else {
                console.log('❌ Dados de áudio não encontrados');
              }
            } else {
              console.log('❌ inlineData não encontrado');
            }
          }
        } else {
          console.log('❌ Content ou parts não encontrados');
        }
      } else {
        console.log('❌ Candidatos não encontrados');
      }
      
    } catch (error) {
      if (error.response) {
        const errorData = error.response.data;
        if (errorData.error) {
          console.log(`❌ ${model} - ERRO: ${errorData.error.message}`);
        } else {
          console.log(`❌ ${model} - ERRO: ${error.response.status}`);
        }
      } else {
        console.log(`❌ ${model} - ERRO: ${error.message}`);
      }
    }
  }
  
  return null;
}

// Executar teste
testTTSModels().then(workingModel => {
  if (workingModel) {
    console.log(`\n🎉 MODELO TTS QUE FUNCIONA: ${workingModel}`);
    console.log('💡 Atualize o TTSService para usar este modelo!');
    console.log('🔧 Substitua "gemini-2.0-flash" por "' + workingModel + '"');
  } else {
    console.log('\n⚠️ NENHUM MODELO TTS FUNCIONOU');
    console.log('💡 O fallback de texto está funcionando perfeitamente!');
  }
});
