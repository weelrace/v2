const axios = require('axios');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const { promisify } = require('util');

const execAsync = promisify(exec);

// Configurações
const GEMINI_API_KEY = "AIzaSyCv35I7z-uz5NGeu-SIiRBfB9npeL8OB40";

console.log('🎵 TESTE ESPECÍFICO DE GERAÇÃO DE ÁUDIO');
console.log('========================================');

async function testAudioGeneration() {
  try {
    console.log('\n🎤 1. TESTANDO API GEMINI TTS DIRETAMENTE...');
    
    const testText = "Oi pessoal! Este é um teste de áudio da Amanda. Como vocês estão?";
    
    // Prompt mais simples para teste
    const simplePrompt = `Leia este texto com naturalidade: "${testText}"`;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`;
    
    const payload = {
      contents: [
        {
          role: 'user',
          parts: [{ text: simplePrompt }]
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
    console.log('📝 Prompt:', simplePrompt);
    console.log('🎤 Voz:', 'leda');
    
    const response = await axios.post(url, payload, {
      headers: { 'Content-Type': 'application/json' },
      timeout: 30000,
      responseType: 'arraybuffer'
    });

    console.log('✅ Resposta recebida da API!');
    console.log('📊 Status:', response.status);
    console.log('📊 Headers:', Object.keys(response.headers));
    
    // Verificar se é JSON ou dados binários
    const responseString = response.data.toString();
    console.log('📊 Tipo de resposta:', typeof responseString);
    console.log('📊 Primeiros 100 caracteres:', responseString.substring(0, 100));
    
    // Tentar parsear como JSON
    try {
      const responseData = JSON.parse(responseString);
      console.log('📊 JSON parseado com sucesso!');
      console.log('📊 Estrutura:', Object.keys(responseData));
      
      if (responseData.candidates) {
        console.log('📊 Candidatos encontrados:', responseData.candidates.length);
        
        if (responseData.candidates[0]) {
          const candidate = responseData.candidates[0];
          console.log('📊 Candidato 0:', Object.keys(candidate));
          
          if (candidate.content) {
            console.log('📊 Content:', Object.keys(candidate.content));
            
            if (candidate.content.parts) {
              console.log('📊 Parts encontradas:', candidate.content.parts.length);
              
              candidate.content.parts.forEach((part, index) => {
                console.log(`📊 Part ${index}:`, Object.keys(part));
                
                if (part.inlineData) {
                  console.log('🎵 Dados de áudio encontrados!');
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
                    
                    const fileName = `teste_audio_real_${Date.now()}.mp3`;
                    const filePath = path.join(audioDir, fileName);
                    
                    try {
                      await fs.promises.writeFile(filePath, audioBuffer);
                      console.log(`💾 Arquivo salvo: ${fileName}`);
                      
                      // Verificar FFmpeg
                      try {
                        await execAsync('ffmpeg -version');
                        console.log('✅ FFmpeg encontrado!');
                        
                        // Converter para formato compatível
                        const convertedFileName = `teste_audio_converted_${Date.now()}.mp3`;
                        const convertedFilePath = path.join(audioDir, convertedFileName);
                        
                        const ffmpegCommand = `ffmpeg -y -f s16le -ar 24000 -ac 1 -i "${filePath}" -acodec libmp3lame -ar 44100 -ac 2 -b:a 128k "${convertedFilePath}"`;
                        
                        console.log('🔄 Convertendo áudio com FFmpeg...');
                        await execAsync(ffmpegCommand);
                        
                        if (fs.existsSync(convertedFilePath)) {
                          const stats = await fs.promises.stat(convertedFilePath);
                          console.log(`✅ Arquivo convertido: ${stats.size} bytes`);
                          
                          if (stats.size > 2048) {
                            console.log('🎉 ÁUDIO GERADO COM SUCESSO!');
                            console.log(`📁 Arquivo original: ${fileName}`);
                            console.log(`📁 Arquivo convertido: ${convertedFileName}`);
                            console.log(`📊 Tamanho: ${stats.size} bytes`);
                            console.log(`🎤 Voz: Leda`);
                            console.log(`📝 Texto: "${testText}"`);
                          } else {
                            console.log('⚠️ Arquivo convertido muito pequeno');
                          }
                        } else {
                          console.log('❌ Arquivo convertido não foi criado');
                        }
                        
                      } catch (ffmpegError) {
                        console.log('❌ Erro no FFmpeg:', ffmpegError.message);
                      }
                      
                    } catch (writeError) {
                      console.log('❌ Erro ao salvar arquivo:', writeError.message);
                    }
                    
                  } else {
                    console.log('❌ Dados de áudio não encontrados');
                  }
                } else {
                  console.log('❌ inlineData não encontrado');
                }
              });
            } else {
              console.log('❌ Parts não encontradas');
            }
          } else {
            console.log('❌ Content não encontrado');
          }
        } else {
          console.log('❌ Candidato 0 não encontrado');
        }
      } else {
        console.log('❌ Candidatos não encontrados');
      }
      
    } catch (parseError) {
      console.log('❌ Erro ao parsear JSON:', parseError.message);
      console.log('📊 Resposta bruta:', responseString.substring(0, 200));
    }
    
  } catch (error) {
    console.error('\n❌ ERRO NO TESTE:', error.message);
    
    if (error.response) {
      console.error('📊 Status:', error.response.status);
      console.error('📊 Headers:', error.response.headers);
      console.error('📊 Data:', error.response.data);
    }
    
    if (error.message.includes('400')) {
      console.log('\n💡 ERRO 400 - Possíveis causas:');
      console.log('• API key inválida');
      console.log('• Formato de payload incorreto');
      console.log('• Modelo não suporta áudio');
      console.log('• Parâmetros inválidos');
    } else if (error.message.includes('403')) {
      console.log('\n💡 ERRO 403 - Possíveis causas:');
      console.log('• API key sem permissão');
      console.log('• Quota excedida');
      console.log('• Serviço não habilitado');
    } else if (error.message.includes('429')) {
      console.log('\n💡 ERRO 429 - Possíveis causas:');
      console.log('• Rate limit excedido');
      console.log('• Muitas requisições');
    }
  }
}

// Executar teste
testAudioGeneration();
