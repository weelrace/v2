/**
 * 🧪 TESTE DO SISTEMA DE HISTÓRICO PERSISTENTE
 */

const fs = require('fs');
const path = require('path');

// Simular o ConversationHistoryServiceV2
class TestConversationHistory {
  constructor() {
    this.historyDir = path.join(__dirname, 'test_conversation_history');
    this.ensureDirectory();
  }

  ensureDirectory() {
    if (!fs.existsSync(this.historyDir)) {
      fs.mkdirSync(this.historyDir, { recursive: true });
      console.log(`📁 [TestHistory] Diretório criado: ${this.historyDir}`);
    }
  }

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

      // Carregar histórico existente se disponível
      if (fs.existsSync(historyPath)) {
        const content = fs.readFileSync(historyPath, 'utf8');
        history = JSON.parse(content);
      }

      // Adicionar nova mensagem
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

      // Limitar histórico a 50 mensagens
      if (history.entries.length > 50) {
        history.entries = history.entries.slice(-50);
      }

      // Salvar histórico
      fs.writeFileSync(historyPath, JSON.stringify(history, null, 2), 'utf8');
      
      console.log(`💾 [TestHistory] Mensagem salva: ${historyKey}`);
      return true;
      
    } catch (error) {
      console.error('❌ [TestHistory] Erro ao salvar mensagem:', error);
      return false;
    }
  }

  async loadConversationHistory(userId, groupId, limit) {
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
      
      console.log(`📖 [TestHistory] Histórico carregado: ${entries.length} mensagens`);
      return entries;
      
    } catch (error) {
      console.error('❌ [TestHistory] Erro ao carregar histórico:', error);
      return [];
    }
  }

  async getHistoryStats() {
    try {
      if (!fs.existsSync(this.historyDir)) {
        return {
          totalConversations: 0,
          totalMessages: 0,
          oldestConversation: null,
          newestConversation: null
        };
      }

      const files = fs.readdirSync(this.historyDir);
      const historyFiles = files.filter(file => file.startsWith('hist.') && file.endsWith('.json'));
      
      let totalMessages = 0;
      let oldestDate = null;
      let newestDate = null;
      
      for (const file of historyFiles) {
        try {
          const filePath = path.join(this.historyDir, file);
          const content = fs.readFileSync(filePath, 'utf8');
          const history = JSON.parse(content);
          
          totalMessages += history.totalMessages;
          
          if (history.lastUpdated) {
            const date = new Date(history.lastUpdated);
            
            if (!oldestDate || date < oldestDate) {
              oldestDate = date;
            }
            
            if (!newestDate || date > newestDate) {
              newestDate = date;
            }
          }
        } catch (error) {
          console.warn(`⚠️ [TestHistory] Erro ao processar arquivo ${file}:`, error);
        }
      }
      
      return {
        totalConversations: historyFiles.length,
        totalMessages,
        oldestConversation: oldestDate,
        newestConversation: newestDate
      };
      
    } catch (error) {
      console.error('❌ [TestHistory] Erro ao obter estatísticas:', error);
      return {
        totalConversations: 0,
        totalMessages: 0,
        oldestConversation: null,
        newestConversation: null
      };
    }
  }

  cleanup() {
    try {
      if (fs.existsSync(this.historyDir)) {
        fs.rmSync(this.historyDir, { recursive: true, force: true });
        console.log(`🧹 [TestHistory] Diretório de teste removido`);
      }
    } catch (error) {
      console.error('❌ [TestHistory] Erro na limpeza:', error);
    }
  }
}

async function runHistoryTest() {
  console.log('🧪 [TestHistory] ===========================================');
  console.log('🧪 [TestHistory] TESTE DO SISTEMA DE HISTÓRICO PERSISTENTE');
  console.log('🧪 [TestHistory] ===========================================\n');

  const historyService = new TestConversationHistory();

  try {
    // Teste 1: Salvar mensagens
    console.log('📝 [TestHistory] Teste 1: Salvando mensagens...');
    
    await historyService.saveMessage('user1', 'group1', 'user', 'Olá Amanda!', 'msg1');
    await historyService.saveMessage('user1', 'group1', 'model', 'Olá! Como posso ajudar?', 'msg2');
    await historyService.saveMessage('user1', 'group1', 'user', 'Me conte uma curiosidade', 'msg3');
    await historyService.saveMessage('user1', 'group1', 'model', 'Uma curiosidade: o mel nunca estraga!', 'msg4');
    
    await historyService.saveMessage('user2', null, 'user', 'Oi Amanda', 'msg5');
    await historyService.saveMessage('user2', null, 'model', 'Oi! Tudo bem?', 'msg6');

    console.log('✅ [TestHistory] Mensagens salvas com sucesso!\n');

    // Teste 2: Carregar histórico
    console.log('📖 [TestHistory] Teste 2: Carregando histórico...');
    
    const groupHistory = await historyService.loadConversationHistory('user1', 'group1', 10);
    const pmHistory = await historyService.loadConversationHistory('user2', null, 10);
    
    console.log(`📊 [TestHistory] Histórico do grupo: ${groupHistory.length} mensagens`);
    console.log(`📊 [TestHistory] Histórico PM: ${pmHistory.length} mensagens\n`);

    // Teste 3: Estatísticas
    console.log('📊 [TestHistory] Teste 3: Estatísticas...');
    
    const stats = await historyService.getHistoryStats();
    
    console.log(`📈 [TestHistory] Total de conversas: ${stats.totalConversations}`);
    console.log(`📈 [TestHistory] Total de mensagens: ${stats.totalMessages}`);
    
    if (stats.oldestConversation) {
      console.log(`📈 [TestHistory] Conversa mais antiga: ${stats.oldestConversation.toLocaleString()}`);
    }
    
    if (stats.newestConversation) {
      console.log(`📈 [TestHistory] Conversa mais recente: ${stats.newestConversation.toLocaleString()}`);
    }

    // Teste 4: Verificar arquivos
    console.log('\n📁 [TestHistory] Teste 4: Verificando arquivos...');
    
    const files = fs.readdirSync(historyService.historyDir);
    const historyFiles = files.filter(file => file.startsWith('hist.') && file.endsWith('.json'));
    
    console.log(`📁 [TestHistory] Arquivos criados: ${historyFiles.length}`);
    historyFiles.forEach(file => {
      console.log(`  • ${file}`);
    });

    console.log('\n🎯 [TestHistory] ===========================================');
    console.log('🎯 [TestHistory] TESTE DO HISTÓRICO CONCLUÍDO COM SUCESSO!');
    console.log('🎯 [TestHistory] ===========================================');

    // Mostrar conteúdo de um arquivo como exemplo
    if (historyFiles.length > 0) {
      const exampleFile = historyFiles[0];
      const examplePath = path.join(historyService.historyDir, exampleFile);
      const content = fs.readFileSync(examplePath, 'utf8');
      const history = JSON.parse(content);
      
      console.log(`\n📄 [TestHistory] Exemplo de arquivo (${exampleFile}):`);
      console.log(`  • Usuário: ${history.userId}`);
      console.log(`  • Grupo: ${history.groupId || 'PM'}`);
      console.log(`  • Total de mensagens: ${history.totalMessages}`);
      console.log(`  • Última atualização: ${new Date(history.lastUpdated).toLocaleString()}`);
      console.log(`  • Entradas: ${history.entries.length}`);
    }

  } catch (error) {
    console.error('❌ [TestHistory] Erro no teste:', error);
  } finally {
    // Limpar arquivos de teste
    historyService.cleanup();
  }
}

// Executar teste
runHistoryTest();
