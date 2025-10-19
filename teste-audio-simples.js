const axios = require('axios');
const fs = require('fs');
const path = require('path');

// Configurações
const GEMINI_API_KEY = "AIzaSyCv35I7z-uz5NGeu-SIiRBfB9npeL8OB40";

console.log('🎵 TESTE SIMPLES DE GERAÇÃO DE ÁUDIO');
console.log('====================================');

async function testSimpleAudio() {
  try {
    console.log('\n🎤 TESTANDO API GEMINI TTS...');
    
    const testText = "Oi pessoal! Este é um teste de áudio da Amanda.";
    
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`;
    
    const payload = {
      contents: [
        {
          role: 'user',
          parts: [{ text: testText }]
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

    console.log('🔄 Chamando API Gemini TTS...');
    console.log('📝 Texto:', testText);
    console.log('🎤 Voz: leda');
    
    const response = await axios.post(url, payload, {
      headers: { 'Content-Type': 'application/json' },
      timeout: 30000,
      responseType: 'arraybuffer'
    });

    console.log('✅ Resposta recebida!');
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
              
              const fileName = `teste_audio_${Date.now()}.mp3`;
              const filePath = path.join(audioDir, fileName);
              
              fs.writeFileSync(filePath, audioBuffer);
              console.log(`💾 Arquivo salvo: ${fileName}`);
              
              const stats = fs.statSync(filePath);
              console.log(`📊 Tamanho do arquivo: ${stats.size} bytes`);
              
              if (stats.size > 1000) {
                console.log('🎉 ÁUDIO GERADO COM SUCESSO!');
                console.log(`📁 Arquivo: ${fileName}`);
                console.log(`📊 Tamanho: ${stats.size} bytes`);
                console.log(`🎤 Voz: Leda`);
                console.log(`📝 Texto: "${testText}"`);
                
                console.log('\n✅ O SISTEMA ESTÁ RESPONDENDO COM ÁUDIO!');
                return true;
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
    
    return false;
    
  } catch (error) {
    console.error('\n❌ ERRO NO TESTE:', error.message);
    
    if (error.response) {
      console.error('📊 Status:', error.response.status);
      console.error('📊 Data:', error.response.data);
    }
    
    if (error.message.includes('400')) {
      console.log('\n💡 ERRO 400 - Possíveis causas:');
      console.log('• API key inválida');
      console.log('• Formato de payload incorreto');
      console.log('• Modelo não suporta áudio');
    } else if (error.message.includes('403')) {
      console.log('\n💡 ERRO 403 - Possíveis causas:');
      console.log('• API key sem permissão');
      console.log('• Quota excedida');
    } else if (error.message.includes('429')) {
      console.log('\n💡 ERRO 429 - Possíveis causas:');
      console.log('• Rate limit excedido');
    }
    
    return false;
  }
}

// Executar teste
testSimpleAudio().then(success => {
  if (success) {
    console.log('\n🎉 RESULTADO: SISTEMA RESPONDE COM ÁUDIO!');
  } else {
    console.log('\n⚠️ RESULTADO: SISTEMA NÃO CONSEGUIU GERAR ÁUDIO');
    console.log('💡 Usando fallback de texto como implementado');
  }
});
