const axios = require('axios');

// Configurações
const GEMINI_API_KEY = "AIzaSyCv35I7z-uz5NGeu-SIiRBfB9npeL8OB40";

console.log('🔍 VERIFICANDO ERRO ESPECÍFICO DA API GEMINI');
console.log('==============================================');

async function checkAPIError() {
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`;
    
    const payload = {
      contents: [
        {
          role: 'user',
          parts: [{ text: "Teste simples" }]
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

    console.log('🔄 Testando API...');
    console.log('📝 Payload:', JSON.stringify(payload, null, 2));
    
    const response = await axios.post(url, payload, {
      headers: { 'Content-Type': 'application/json' },
      timeout: 30000
    });

    console.log('✅ Sucesso!');
    
  } catch (error) {
    console.log('❌ Erro capturado');
    
    if (error.response) {
      console.log('📊 Status:', error.response.status);
      console.log('📊 Headers:', error.response.headers);
      
      // Capturar dados do erro
      let errorData;
      if (Buffer.isBuffer(error.response.data)) {
        errorData = error.response.data.toString();
      } else {
        errorData = error.response.data;
      }
      
      console.log('📊 Erro completo:', errorData);
      
      try {
        const errorJson = JSON.parse(errorData);
        console.log('📊 Erro JSON:', JSON.stringify(errorJson, null, 2));
        
        if (errorJson.error) {
          console.log('\n🔍 DETALHES DO ERRO:');
          console.log('• Código:', errorJson.error.code);
          console.log('• Mensagem:', errorJson.error.message);
          console.log('• Status:', errorJson.error.status);
          
          if (errorJson.error.details) {
            console.log('• Detalhes:', errorJson.error.details);
          }
        }
        
      } catch (parseError) {
        console.log('📊 Erro não é JSON válido');
        console.log('📊 Erro bruto:', errorData);
      }
    } else {
      console.log('📊 Erro sem response:', error.message);
    }
  }
}

// Executar verificação
checkAPIError();
