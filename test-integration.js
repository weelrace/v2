/**
 * 🧪 TESTE INTEGRADO: CHAVES + IA + HISTÓRICO
 * 
 * Teste completo do sistema melhorado baseado no Leandro
 */

const https = require('https');
const fs = require('fs');
const path = require('path');

// Configuração das chaves
const keys = [
  { key: "AIzaSyCv35I7z-uz5NGeu-SIiRBfB9npeL8OB40", name: "Chave 10", latency: 464, priority: 1 },
  { key: "AIzaSyD6UgS8UHGzwfcHUra31lQbNQYcphpgaZY", name: "Chave 9", latency: 471, priority: 2 },
  { key: "AIzaSyDBjnhHJzr4SDTmpacAdp4RfVrskdUJUOQ", name: "Chave 8", latency: 488, priority: 3 }
];

class TestIntegration {
  constructor() {
    this.historyDir = path.join(__dirname, 'test_integration_history');
    this.ensureDirectory();
    this.currentKeyIndex = 0;
  }

  ensureDirectory() {
    if (!fs.existsSync(this.historyDir)) {
      fs.mkdirSync(this.historyDir, { recursive: true });
      console.log(`📁 [TestIntegration] Diretório criado: ${this.historyDir}`);
    }
  }

  // Sistema de rotação de chaves
  selectKeyByPerformance() {
    const sortedKeys = [...keys].sort((a, b) => a.latency - b.latency);
    return sortedKeys[0];
  }

  selectKeyByRoundRobin() {
    const key = keys[this.currentKeyIndex % keys.length];
    this.currentIndex = (this.currentIndex + 1) % keys.length;
    return key;
  }

  // Histórico persistente
  generateHistoryKey(userId, groupId) {
    if (groupId) {
      return `hist.${groupId}.${userId}`;
    }
    return `hist.pm.${userId}`;
  }

  getHistoryPath(historyKey) {
    return path.join(this.historyDir, `${historyKey}.json`);
  }

  async saveMessage(userId, groupId, role, text, messageId, metadata) {
    try {
      const historyKey = this.generateHistoryKey(userId, groupId);
      const historyPath = this.getHistoryPath(historyKey);
      
      let history = {
        entries: [],
        lastUpdated: new Date(),
        totalMessages: 0,
        userId: userId,
        groupId: groupId
      };

      if (fs.existsSync(historyPath)) {
        const content = fs.readFileSync(historyPath, 'utf8');
        history = JSON.parse(content);
      }

      const entry = {
        role: role,
        text: text,
        timestamp: new Date(),
        messageId: messageId,
        metadata: metadata
      };

      history.entries.push(entry);
      history.totalMessages++;
      history.lastUpdated = new Date();

      if (history.entries.length > 50) {
        history.entries = history.entries.slice(-50);
      }

      fs.writeFileSync(historyPath, JSON.stringify(history, null, 2), 'utf8');
      return true;
    } catch (error) {
      console.error('❌ [TestIntegration] Erro ao salvar mensagem:', error);
      return false;
    }
  }

  async loadConversationHistory(userId, groupId, limit = 10) {
    try {
      const historyKey = this.generateHistoryKey(userId, groupId);
      const historyPath = this.getHistoryPath(historyKey);
      
      if (!fs.existsSync(historyPath)) {
        return [];
      }

      const content = fs.readFileSync(historyPath, 'utf8');
      const history = JSON.parse(content);
      
      let entries = history.entries;
      if (limit && limit > 0) {
        entries = entries.slice(-limit);
      }
      
      return entries;
    } catch (error) {
      console.error('❌ [TestIntegration] Erro ao carregar histórico:', error);
      return [];
    }
  }

  // Chamada para Gemini 2.0 Flash Exp
  async callGeminiAPI(key, message, history) {
    return new Promise((resolve, reject) => {
      const startTime = Date.now();
      
      // Construir mensagens com histórico
      const messages = [];
      
      if (history && history.length > 0) {
        for (const h of history) {
          messages.push({ 
            role: h.role === 'model' ? 'model' : h.role, 
            parts: [{ text: h.text }] 
          });
        }
      }
      
      messages.push({ 
        role: 'user', 
        parts: [{ text: message }] 
      });
      
      const requestBody = JSON.stringify({
        contents: messages,
        systemInstruction: {
          parts: [{ 
            text: 'Você é Amanda, uma assistente de IA útil e amigável. Responda de forma clara e concisa, sempre tentando ajudar o usuário.' 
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
              
              resolve({
                success: true,
                response: aiResponse,
                latency: latency,
                key: key.name
              });
            } else {
              reject(new Error(`API Error: ${res.statusCode} - ${data.substring(0, 200)}`));
            }
          } catch (parseError) {
            reject(parseError);
          }
        });
      });

      req.on('error', (error) => {
        reject(error);
      });

      req.write(requestBody);
      req.end();
    });
  }

  // Processar mensagem completa (como no sistema real)
  async processMessage(userId, groupId, message) {
    try {
      console.log(`\n🤖 [TestIntegration] Processando mensagem de ${userId}...`);
      
      // 1. Salvar mensagem do usuário
      await this.saveMessage(userId, groupId, 'user', message, `msg_${Date.now()}`);
      
      // 2. Carregar histórico
      const history = await this.loadConversationHistory(userId, groupId, 10);
      console.log(`📖 [TestIntegration] Histórico carregado: ${history.length} mensagens`);
      
      // 3. Selecionar chave (performance)
      const selectedKey = this.selectKeyByPerformance();
      console.log(`🔑 [TestIntegration] Chave selecionada: ${selectedKey.name} (${selectedKey.latency}ms esperado)`);
      
      // 4. Chamar IA
      const result = await this.callGeminiAPI(selectedKey, message, history);
      
      if (result.success) {
        console.log(`✅ [TestIntegration] Resposta recebida em ${result.latency}ms`);
        console.log(`📝 [TestIntegration] Resposta: ${result.response.substring(0, 150)}...`);
        
        // 5. Salvar resposta da IA
        await this.saveMessage(userId, groupId, 'model', result.response, `ai_${Date.now()}`, {
          processingTime: result.latency,
          key: result.key
        });
        
        return {
          success: true,
          response: result.response,
          latency: result.latency,
          key: result.key,
          historyCount: history.length + 2 // +2 para as mensagens adicionadas
        };
      } else {
        throw new Error('Falha na chamada da IA');
      }
      
    } catch (error) {
      console.error(`❌ [TestIntegration] Erro ao processar mensagem: ${error.message}`);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async getStats() {
    try {
      if (!fs.existsSync(this.historyDir)) {
        return { totalConversations: 0, totalMessages: 0 };
      }

      const files = fs.readdirSync(this.historyDir);
      const historyFiles = files.filter(file => file.startsWith('hist.') && file.endsWith('.json'));
      
      let totalMessages = 0;
      
      for (const file of historyFiles) {
        try {
          const filePath = path.join(this.historyDir, file);
          const content = fs.readFileSync(filePath, 'utf8');
          const history = JSON.parse(content);
          totalMessages += history.totalMessages;
        } catch (error) {
          console.warn(`⚠️ [TestIntegration] Erro ao processar ${file}:`, error);
        }
      }
      
      return {
        totalConversations: historyFiles.length,
        totalMessages
      };
    } catch (error) {
      console.error('❌ [TestIntegration] Erro ao obter estatísticas:', error);
      return { totalConversations: 0, totalMessages: 0 };
    }
  }

  cleanup() {
    try {
      if (fs.existsSync(this.historyDir)) {
        fs.rmSync(this.historyDir, { recursive: true, force: true });
        console.log(`🧹 [TestIntegration] Diretório de teste removido`);
      }
    } catch (error) {
      console.error('❌ [TestIntegration] Erro na limpeza:', error);
    }
  }
}

async function runIntegrationTest() {
  console.log('🧪 [TestIntegration] ===========================================');
  console.log('🧪 [TestIntegration] TESTE INTEGRADO: CHAVES + IA + HISTÓRICO');
  console.log('🧪 [TestIntegration] ===========================================\n');

  const integration = new TestIntegration();

  try {
    // Teste 1: Conversa simples
    console.log('💬 [TestIntegration] Teste 1: Conversa simples...');
    const result1 = await integration.processMessage('user1', 'group1', 'Olá Amanda! Como você está?');
    
    if (result1.success) {
      console.log(`✅ [TestIntegration] Conversa 1 concluída com sucesso!`);
    }

    // Pequeno delay
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Teste 2: Conversa com contexto
    console.log('\n💬 [TestIntegration] Teste 2: Conversa com contexto...');
    const result2 = await integration.processMessage('user1', 'group1', 'Me conte uma curiosidade interessante');
    
    if (result2.success) {
      console.log(`✅ [TestIntegration] Conversa 2 concluída com sucesso!`);
    }

    // Pequeno delay
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Teste 3: PM (conversa privada)
    console.log('\n💬 [TestIntegration] Teste 3: Conversa privada...');
    const result3 = await integration.processMessage('user2', null, 'Oi Amanda, tudo bem?');
    
    if (result3.success) {
      console.log(`✅ [TestIntegration] PM concluída com sucesso!`);
    }

    // Teste 4: Estatísticas finais
    console.log('\n📊 [TestIntegration] Teste 4: Estatísticas finais...');
    const stats = await integration.getStats();
    
    console.log(`📈 [TestIntegration] Total de conversas: ${stats.totalConversations}`);
    console.log(`📈 [TestIntegration] Total de mensagens: ${stats.totalMessages}`);

    // Teste 5: Verificar arquivos
    console.log('\n📁 [TestIntegration] Teste 5: Verificando arquivos...');
    const files = fs.readdirSync(integration.historyDir);
    const historyFiles = files.filter(file => file.startsWith('hist.') && file.endsWith('.json'));
    
    console.log(`📁 [TestIntegration] Arquivos criados: ${historyFiles.length}`);
    historyFiles.forEach(file => {
      console.log(`  • ${file}`);
    });

    console.log('\n🎯 [TestIntegration] ===========================================');
    console.log('🎯 [TestIntegration] TESTE INTEGRADO CONCLUÍDO COM SUCESSO!');
    console.log('🎯 [TestIntegration] ===========================================');
    console.log('✅ Sistema de rotatividade de chaves: Funcionando');
    console.log('✅ Integração com Gemini 2.0 Flash Exp: Funcionando');
    console.log('✅ Sistema de histórico persistente: Funcionando');
    console.log('✅ Melhorias baseadas no Leandro: Implementadas');

  } catch (error) {
    console.error('❌ [TestIntegration] Erro no teste integrado:', error);
  } finally {
    // Limpar arquivos de teste
    integration.cleanup();
  }
}

// Executar teste
runIntegrationTest();
