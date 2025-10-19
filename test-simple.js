/**
 * 🧪 TESTE SIMPLES DO SISTEMA DE CHAVES E IA
 */

const https = require('https');

// Testar uma chave específica
const testKey = {
  key: "AIzaSyCv35I7z-uz5NGeu-SIiRBfB9npeL8OB40",
  name: "Chave 10",
  latency: 464,
  priority: 1
};

function testGeminiAPI(key, message) {
  return new Promise((resolve, reject) => {
    const startTime = Date.now();
    
    const requestBody = JSON.stringify({
      contents: [{
        role: 'user',
        parts: [{ text: message }]
      }],
      systemInstruction: {
        parts: [{ 
          text: 'Você é Amanda, uma assistente de IA útil e amigável. Responda de forma clara e concisa.' 
        }]
      },
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 1000,
        topP: 0.9,
        topK: 10
      },
      safetySettings: [
        { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
        { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
        { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
        { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" },
        { category: "HARM_CATEGORY_CIVIC_INTEGRITY", threshold: "BLOCK_NONE" }
      ]
    });

    const options = {
      hostname: 'generativelanguage.googleapis.com',
      port: 443,
      path: `/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${key.key}`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(requestBody)
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        const latency = Date.now() - startTime;
        
        try {
          const response = JSON.parse(data);
          
          if (res.statusCode === 200 && response.candidates && response.candidates[0]) {
            const aiResponse = response.candidates[0].content.parts[0].text;
            
            console.log(`✅ [TestSimple] Sucesso!`);
            console.log(`🔑 [TestSimple] Chave: ${key.name}`);
            console.log(`⏱️ [TestSimple] Latência: ${latency}ms`);
            console.log(`📝 [TestSimple] Resposta: ${aiResponse.substring(0, 200)}...`);
            
            resolve({
              success: true,
              response: aiResponse,
              latency: latency,
              key: key.name
            });
          } else {
            console.log(`❌ [TestSimple] Erro na API: ${res.statusCode}`);
            console.log(`📄 [TestSimple] Resposta: ${data.substring(0, 500)}...`);
            reject(new Error(`API Error: ${res.statusCode}`));
          }
        } catch (parseError) {
          console.log(`❌ [TestSimple] Erro ao parsear resposta: ${parseError.message}`);
          reject(parseError);
        }
      });
    });

    req.on('error', (error) => {
      const latency = Date.now() - startTime;
      console.log(`❌ [TestSimple] Erro de rede após ${latency}ms: ${error.message}`);
      reject(error);
    });

    req.write(requestBody);
    req.end();
  });
}

async function runTest() {
  console.log('🧪 [TestSimple] ===========================================');
  console.log('🧪 [TestSimple] TESTE SIMPLES DO SISTEMA DE CHAVES E IA');
  console.log('🧪 [TestSimple] ===========================================\n');

  console.log(`🔑 [TestSimple] Testando chave: ${testKey.name}`);
  console.log(`📊 [TestSimple] Latência esperada: ${testKey.latency}ms`);
  console.log(`🎯 [TestSimple] Prioridade: ${testKey.priority}\n`);

  try {
    const result = await testGeminiAPI(testKey, 'Olá Amanda! Como você está? Me conte uma curiosidade interessante.');
    
    console.log('\n📊 [TestSimple] ===========================================');
    console.log('📊 [TestSimple] RESULTADO DO TESTE');
    console.log('📊 [TestSimple] ===========================================');
    console.log(`✅ Status: Sucesso`);
    console.log(`🔑 Chave: ${result.key}`);
    console.log(`⏱️ Latência: ${result.latency}ms`);
    console.log(`📈 Performance: ${result.latency < 1000 ? 'Excelente' : result.latency < 2000 ? 'Boa' : 'Lenta'}`);
    
    console.log('\n🎯 [TestSimple] ===========================================');
    console.log('🎯 [TestSimple] SISTEMA FUNCIONANDO CORRETAMENTE!');
    console.log('🎯 [TestSimple] ===========================================');
    
  } catch (error) {
    console.log('\n❌ [TestSimple] ===========================================');
    console.log('❌ [TestSimple] FALHA NO TESTE');
    console.log('❌ [TestSimple] ===========================================');
    console.log(`❌ Erro: ${error.message}`);
    console.log(`🔧 Possíveis causas:`);
    console.log(`  • Chave API inválida ou expirada`);
    console.log(`  • Problemas de conectividade`);
    console.log(`  • Limite de quota atingido`);
    console.log(`  • Configuração incorreta`);
  }
}

// Executar teste
runTest();
