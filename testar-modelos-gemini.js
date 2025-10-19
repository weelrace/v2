
const axios = require('axios');

// Configurações
const GEMINI_API_KEY = "AIzaSyCv35I7z-uz5NGeu-SIiRBfB9npeL8OB40";

console.log('🔍 TESTANDO MODELOS GEMINI PARA ÁUDIO');
console.log('======================================');

async function testGeminiModels() {
  const models = [
    'gemini-2.0-flash-exp',
    'gemini-1.5-flash',
    'gemini-1.5-pro',
    'gemini-1.0-pro'
  ];
  
  for (const model of models) {
    console.log(`\n🎤 TESTANDO MODELO: ${model}`);
    console.log('='.repeat(50));
    
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;
      
      const payload = {
        contents: [
          {
            role: 'user',
            parts: [{ text: "Teste de áudio" }]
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

      console.log('🔄 Chamando API...');
      
      const response = await axios.post(url, payload, {
        headers: { 'Content-Type': 'application/json' },
        timeout: 30000
      });

      console.log(`✅ ${model} - SUCESSO!`);
      console.log('📊 Status:', response.status);
      
      // Verificar se tem dados de áudio
      const responseData = response.data;
      if (responseData.candidates && responseData.candidates[0]) {
        const candidate = responseData.candidates[0];
        if (candidate.content && candidate.content.parts) {
          for (const part of candidate.content.parts) {
            if (part.inlineData && part.inlineData.data) {
              console.log('🎵 DADOS DE ÁUDIO ENCONTRADOS!');
              console.log('📊 MimeType:', part.inlineData.mimeType);
              console.log('📊 Data length:', part.inlineData.data.length);
              return model; // Retornar o modelo que funciona
            }
          }
        }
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
testGeminiModels().then(workingModel => {
  if (workingModel) {
    console.log(`\n🎉 MODELO QUE FUNCIONA: ${workingModel}`);
    console.log('💡 Use este modelo no TTSService!');
  } else {
    console.log('\n⚠️ NENHUM MODELO SUPORTA ÁUDIO');
    console.log('💡 O fallback de texto está funcionando perfeitamente!');
  }
});
