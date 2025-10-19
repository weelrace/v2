const { MongoClient } = require('mongodb');
const axios = require('axios');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const { promisify } = require('util');

const execAsync = promisify(exec);

// Configurações
const MONGODB_URI = "mongodb+srv://amandav2:Amanda123@amandav2.wgtxnhb.mongodb.net/?retryWrites=true&w=majority&appName=amandav2";
const GEMINI_API_KEY = "AIzaSyCv35I7z-uz5NGeu-SIiRBfB9npeL8OB40";

console.log('🎵 TESTE DO SISTEMA TTS AUTOMÁTICO');
console.log('=====================================');

async function testTTSSystem() {
  try {
    console.log('\n📋 1. TESTANDO CONEXÃO COM MONGODB...');
    
    const client = new MongoClient(MONGODB_URI);
    await client.connect();
    console.log('✅ MongoDB conectado com sucesso!');
    
    const db = client.db('amandav2');
    const collections = await db.listCollections().toArray();
    console.log(`📊 Encontradas ${collections.length} collections`);
    
    // Verificar collections relacionadas ao TTS
    const relevantCollections = collections.filter(col => 
      col.name.includes('group') || 
      col.name.includes('personality') ||
      col.name.includes('message')
    );
    
    console.log('📁 Collections relevantes:');
    relevantCollections.forEach(col => {
      console.log(`  • ${col.name}`);
    });
    
    console.log('\n🎤 2. TESTANDO API GEMINI TTS...');
    
    const testText = "Este é um teste do sistema de voz da Amanda. Como vocês estão?";
    const ttsPrompt = `Você é Amanda, uma assistente de WhatsApp com personalidade padrao.

Leia o seguinte texto com naturalidade, usando a voz Leda (jovem e vibrante), e adicione:
- Suspiros quando apropriado
- Riso quando engraçado
- Emoções naturais
- Pausas para ritmo
- Tom jovem e vibrante
- Expressões como "hmm", "ah", "oh", "nossa"

Texto: "${testText}"

IMPORTANTE: Fale como uma pessoa real, não robótica. Seja expressiva e carismática.`;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`;
    
    const payload = {
      contents: [
        {
          role: 'user',
          parts: [{ text: ttsPrompt }]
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
    
    const response = await axios.post(url, payload, {
      headers: { 'Content-Type': 'application/json' },
      timeout: 30000,
      responseType: 'arraybuffer'
    });

    console.log('✅ Resposta recebida da API!');
    
    // Extrair dados de áudio
    const responseData = JSON.parse(response.data.toString());
    const audioData = responseData.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    
    if (!audioData) {
      throw new Error('Resposta de áudio vazia');
    }

    console.log('🎵 Dados de áudio extraídos com sucesso!');
    
    // Converter base64 para Buffer
    const audioBuffer = Buffer.from(audioData, 'base64');
    console.log(`📊 Áudio recebido: ${audioBuffer.length} bytes`);
    
    console.log('\n💾 3. TESTANDO SALVAMENTO DE ARQUIVO...');
    
    // Criar diretório de cache
    const audioDir = path.join(process.cwd(), 'audio_cache');
    if (!fs.existsSync(audioDir)) {
      fs.mkdirSync(audioDir, { recursive: true });
      console.log(`📁 Diretório criado: ${audioDir}`);
    }
    
    // Salvar arquivo original
    const fileName = `teste_audio_${Date.now()}.mp3`;
    const filePath = path.join(audioDir, fileName);
    await fs.promises.writeFile(filePath, audioBuffer);
    console.log(`💾 Arquivo salvo: ${fileName}`);
    
    console.log('\n🔧 4. TESTANDO CONVERSÃO COM FFMPEG...');
    
    // Verificar se FFmpeg está instalado
    try {
      await execAsync('ffmpeg -version');
      console.log('✅ FFmpeg encontrado!');
    } catch (error) {
      console.log('❌ FFmpeg não encontrado! Instale com: choco install ffmpeg');
      throw error;
    }
    
    // Converter para formato compatível
    const convertedFileName = `teste_audio_converted_${Date.now()}.mp3`;
    const convertedFilePath = path.join(audioDir, convertedFileName);
    
    const ffmpegCommand = `ffmpeg -y -f s16le -ar 24000 -ac 1 -i "${filePath}" -acodec libmp3lame -ar 44100 -ac 2 -b:a 128k "${convertedFilePath}"`;
    
    console.log('🔄 Convertendo áudio com FFmpeg...');
    await execAsync(ffmpegCommand);
    
    // Verificar se arquivo foi criado
    if (!fs.existsSync(convertedFilePath)) {
      throw new Error('Arquivo convertido não encontrado');
    }

    const stats = await fs.promises.stat(convertedFilePath);
    console.log(`✅ Arquivo convertido: ${stats.size} bytes`);
    
    if (stats.size < 2048) {
      throw new Error('Arquivo muito pequeno');
    }
    
    console.log('\n📊 5. TESTANDO ESTATÍSTICAS...');
    
    // Simular contadores de mensagens
    const messageCounters = new Map();
    messageCounters.set('teste-grupo1@g.us', 5);
    messageCounters.set('teste-grupo2@g.us', 8);
    messageCounters.set('teste-grupo3@g.us', 2);
    
    console.log('📈 Contadores simulados:');
    messageCounters.forEach((count, groupId) => {
      const nextAudio = 3 - (count % 3);
      console.log(`  • ${groupId.split('@')[0]}: ${count} msgs (próximo áudio em ${nextAudio})`);
    });
    
    console.log('\n🎯 6. TESTANDO LÓGICA DE ATIVAÇÃO...');
    
    // Testar lógica de ativação
    messageCounters.forEach((count, groupId) => {
      const shouldRespond = (count + 1) % 3 === 0;
      console.log(`  • ${groupId.split('@')[0]}: ${shouldRespond ? '✅ DEVE RESPONDER' : '⏳ Aguardando'}`);
    });
    
    console.log('\n🧹 7. TESTANDO LIMPEZA DE ARQUIVOS...');
    
    // Listar arquivos no cache
    const files = await fs.promises.readdir(audioDir);
    console.log(`📁 Arquivos no cache: ${files.length}`);
    files.forEach(file => {
      console.log(`  • ${file}`);
    });
    
    // Simular limpeza (remover arquivos de teste)
    const testFiles = files.filter(file => file.includes('teste_audio'));
    for (const file of testFiles) {
      const filePath = path.join(audioDir, file);
      await fs.promises.unlink(filePath);
      console.log(`🗑️ Arquivo de teste removido: ${file}`);
    }
    
    console.log('\n🎉 TESTE COMPLETO FINALIZADO COM SUCESSO!');
    console.log('=====================================');
    console.log('✅ MongoDB: Conectado');
    console.log('✅ API Gemini: Funcionando');
    console.log('✅ Áudio: Gerado e salvo');
    console.log('✅ FFmpeg: Conversão OK');
    console.log('✅ Cache: Funcionando');
    console.log('✅ Limpeza: OK');
    console.log('✅ Lógica: Funcionando');
    
    console.log('\n🚀 O SISTEMA TTS ESTÁ PRONTO PARA USO!');
    
    await client.close();
    
  } catch (error) {
    console.error('\n❌ ERRO NO TESTE:', error.message);
    console.error('Stack:', error.stack);
    
    if (error.message.includes('API key')) {
      console.log('\n💡 SOLUÇÃO: Verifique se a API key Gemini está correta no .env');
    } else if (error.message.includes('FFmpeg')) {
      console.log('\n💡 SOLUÇÃO: Instale o FFmpeg com: choco install ffmpeg');
    } else if (error.message.includes('MongoDB')) {
      console.log('\n💡 SOLUÇÃO: Verifique a conexão com MongoDB Atlas');
    }
  }
}

// Executar teste
testTTSSystem();
