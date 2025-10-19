/**
 * 🧪 TESTE DO SISTEMA DE ROTATIVIDADE DE CHAVES E IA
 * 
 * Script para testar:
 * - Sistema de rotatividade de chaves
 * - Integração com Gemini 2.0 Flash Exp
 * - Histórico persistente
 * - Performance das chaves
 */

const fs = require('fs');
const path = require('path');

// Simular o sistema de rotatividade
class TestKeyRotation {
  constructor() {
    this.keys = [];
    this.stats = new Map();
    this.loadKeys();
  }

  loadKeys() {
    try {
      const configPath = path.join(__dirname, 'config/api/api-keys-optimized.json');
      const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
      
      // Carregar chaves rápidas
      config.gemini.keys.fast.forEach((keyConfig) => {
        this.keys.push({
          key: keyConfig.key,
          name: keyConfig.name,
          latency: keyConfig.latency,
          priority: keyConfig.priority,
          isActive: true,
          successCount: 0,
          errorCount: 0,
          successRate: 100
        });
      });

      // Carregar chaves médias
      config.gemini.keys.medium.forEach((keyConfig) => {
        this.keys.push({
          key: keyConfig.key,
          name: keyConfig.name,
          latency: keyConfig.latency,
          priority: keyConfig.priority,
          isActive: true,
          successCount: 0,
          errorCount: 0,
          successRate: 100
        });
      });

      console.log(`🔑 [TestKeyRotation] ${this.keys.length} chaves carregadas`);
      this.keys.forEach(key => {
        console.log(`  • ${key.name}: ${key.latency}ms (Prioridade: ${key.priority})`);
      });
      
    } catch (error) {
      console.error('❌ [TestKeyRotation] Erro ao carregar chaves:', error);
    }
  }

  selectKeyByPerformance() {
    const activeKeys = this.keys.filter(key => key.isActive);
    if (activeKeys.length === 0) {
      throw new Error('Nenhuma chave ativa disponível');
    }

    // Selecionar por menor latência
    const bestKey = activeKeys.reduce((best, current) => {
      return current.latency < best.latency ? current : best;
    });

    console.log(`🎯 [TestKeyRotation] Chave selecionada: ${bestKey.name} (${bestKey.latency}ms)`);
    return bestKey;
  }

  selectKeyByRoundRobin() {
    const activeKeys = this.keys.filter(key => key.isActive);
    if (activeKeys.length === 0) {
      throw new Error('Nenhuma chave ativa disponível');
    }

    const randomIndex = Math.floor(Math.random() * activeKeys.length);
    const selectedKey = activeKeys[randomIndex];
    
    console.log(`🎲 [TestKeyRotation] Chave selecionada: ${selectedKey.name} (${selectedKey.latency}ms)`);
    return selectedKey;
  }

  testGeminiAPI(key, message) {
    return new Promise((resolve, reject) => {
      const startTime = Date.now();
      
      // Simular chamada para Gemini 2.0 Flash Exp
      const requestBody = {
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
      };

      const https = require('https');
      
      fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${key.key}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody)
      })
      .then(response => {
        const latency = Date.now() - startTime;
        
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        return response.json();
      })
      .then(data => {
        const latency = Date.now() - startTime;
        
        if (data.candidates && data.candidates[0] && data.candidates[0].content) {
          const response = data.candidates[0].content.parts[0].text;
          
          console.log(`✅ [TestKeyRotation] Resposta recebida em ${latency}ms`);
          console.log(`📝 [TestKeyRotation] Resposta: ${response.substring(0, 100)}...`);
          
          resolve({
            success: true,
            response: response,
            latency: latency,
            key: key.name
          });
        } else {
          throw new Error('Resposta inválida da API Gemini');
        }
      })
      .catch(error => {
        const latency = Date.now() - startTime;
        console.log(`❌ [TestKeyRotation] Erro após ${latency}ms: ${error.message}`);
        
        reject({
          success: false,
          error: error.message,
          latency: latency,
          key: key.name
        });
      });
    });
  }

  async testAllKeys() {
    console.log('\n🧪 [TestKeyRotation] ===========================================');
    console.log('🧪 [TestKeyRotation] INICIANDO TESTE DE TODAS AS CHAVES');
    console.log('🧪 [TestKeyRotation] ===========================================\n');

    const testMessage = 'Olá Amanda! Como você está?';
    const results = [];

    for (const key of this.keys) {
      try {
        console.log(`\n🔑 [TestKeyRotation] Testando ${key.name}...`);
        const result = await this.testGeminiAPI(key, testMessage);
        results.push(result);
        
        // Pequeno delay entre testes
        await new Promise(resolve => setTimeout(resolve, 1000));
        
      } catch (error) {
        console.log(`❌ [TestKeyRotation] Falha na ${key.name}: ${error.message}`);
        results.push({
          success: false,
          error: error.message,
          key: key.name
        });
      }
    }

    return results;
  }

  generateReport(results) {
    console.log('\n📊 [TestKeyRotation] ===========================================');
    console.log('📊 [TestKeyRotation] RELATÓRIO DE TESTES');
    console.log('📊 [TestKeyRotation] ===========================================\n');

    const successful = results.filter(r => r.success);
    const failed = results.filter(r => !r.success);

    console.log(`✅ Sucessos: ${successful.length}/${results.length}`);
    console.log(`❌ Falhas: ${failed.length}/${results.length}`);
    
    if (successful.length > 0) {
      const avgLatency = successful.reduce((sum, r) => sum + r.latency, 0) / successful.length;
      const fastest = successful.reduce((best, current) => 
        current.latency < best.latency ? current : best
      );
      const slowest = successful.reduce((worst, current) => 
        current.latency > worst.latency ? current : worst
      );

      console.log(`\n📈 Performance:`);
      console.log(`  • Latência média: ${avgLatency.toFixed(2)}ms`);
      console.log(`  • Mais rápida: ${fastest.key} (${fastest.latency}ms)`);
      console.log(`  • Mais lenta: ${slowest.key} (${slowest.latency}ms)`);
    }

    if (failed.length > 0) {
      console.log(`\n❌ Chaves com falha:`);
      failed.forEach(f => {
        console.log(`  • ${f.key}: ${f.error}`);
      });
    }

    console.log('\n🎯 [TestKeyRotation] ===========================================');
    console.log('🎯 [TestKeyRotation] TESTE CONCLUÍDO');
    console.log('🎯 [TestKeyRotation] ===========================================\n');
  }
}

// Executar teste
async function runTest() {
  const tester = new TestKeyRotation();
  
  try {
    const results = await tester.testAllKeys();
    tester.generateReport(results);
  } catch (error) {
    console.error('❌ [TestKeyRotation] Erro no teste:', error);
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  runTest();
}

module.exports = TestKeyRotation;
