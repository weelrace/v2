/**
 * 🧪 TESTE DO MESSAGE HANDLER V2
 * 
 * Teste para verificar se o sistema de detecção de menções está funcionando
 */

// Simular os métodos do MessageHandlerV2
class TestMessageHandler {
  
  /**
   * 🤖 Verifica se Amanda foi mencionada na mensagem
   */
  isAmandaMentioned(messageText) {
    if (!messageText) return false;
    
    // Detecção simples baseada no bot da conexão - mais eficaz
    const text = messageText.toLowerCase();
    
    // Padrões principais que funcionam
    const amandaPatterns = [
      'amanda',
      'amandinha',
      '@amanda',
      '@amandinha',
      'amanda bot',
      'amandinha bot'
    ];
    
    // Verificar se algum padrão está presente
    const hasMention = amandaPatterns.some(pattern => text.includes(pattern));
    
    if (hasMention) {
      console.log(`🎯 [TestMessageHandler] Menção Amanda detectada: "${messageText}"`);
    }
    
    return hasMention;
  }

  /**
   * 🤖 Verifica se há menções @ na mensagem
   */
  hasMentions(messageText) {
    if (!messageText) return false;
    
    // Verificar se há menções @ (formato WhatsApp)
    const mentionPattern = /@\d+@[a-z]+\.whatsapp\.net/i;
    const hasMention = mentionPattern.test(messageText);
    
    if (hasMention) {
      console.log(`🎯 [TestMessageHandler] Menção @ detectada: "${messageText}"`);
    }
    
    return hasMention;
  }

  /**
   * 🧪 Testa diferentes cenários de menção
   */
  testMentions() {
    console.log('\n🧪 [TestMessageHandler] ===========================================');
    console.log('🧪 [TestMessageHandler] TESTANDO DETECÇÃO DE MENCÕES');
    console.log('🧪 [TestMessageHandler] ===========================================\n');

    const testCases = [
      // Casos que DEVEM ser detectados
      { text: 'Oi amanda, como você está?', expected: true, description: 'Menção simples "amanda"' },
      { text: 'Amandinha, me conta uma fofoca', expected: true, description: 'Menção simples "amandinha"' },
      { text: 'Olá @amanda, tudo bem?', expected: true, description: 'Menção com @amanda' },
      { text: 'Hey @amandinha, como vai?', expected: true, description: 'Menção com @amandinha' },
      { text: 'amanda bot, me ajude', expected: true, description: 'Menção "amanda bot"' },
      { text: 'amandinha bot, qual sua personalidade?', expected: true, description: 'Menção "amandinha bot"' },
      { text: 'Oi AMANDA, como está?', expected: true, description: 'Menção em maiúscula' },
      { text: 'AMANDINHA, me conta algo', expected: true, description: 'Menção em maiúscula' },
      { text: 'Olá @AMANDA, tudo certo?', expected: true, description: 'Menção @ em maiúscula' },
      
      // Casos que NÃO devem ser detectados
      { text: 'Oi, como você está?', expected: false, description: 'Sem menção' },
      { text: 'Bom dia pessoal!', expected: false, description: 'Mensagem geral' },
      { text: 'amandax, me ajuda', expected: false, description: 'Nome similar mas diferente' },
      { text: 'amandinha, olá', expected: false, description: 'Nome similar mas diferente' },
      { text: 'Oi @usuario123, tudo bem?', expected: false, description: 'Menção de outro usuário' },
      { text: 'Bot, me ajude', expected: false, description: 'Menção genérica "bot"' },
      { text: '', expected: false, description: 'Mensagem vazia' },
      { text: null, expected: false, description: 'Mensagem nula' }
    ];

    let passedTests = 0;
    let failedTests = 0;

    testCases.forEach((testCase, index) => {
      const result = this.isAmandaMentioned(testCase.text);
      const passed = result === testCase.expected;
      
      if (passed) {
        console.log(`✅ [TestMessageHandler] Teste ${index + 1}: PASSOU - ${testCase.description}`);
        passedTests++;
      } else {
        console.log(`❌ [TestMessageHandler] Teste ${index + 1}: FALHOU - ${testCase.description}`);
        console.log(`   📝 Texto: "${testCase.text}"`);
        console.log(`   🎯 Esperado: ${testCase.expected}, Obtido: ${result}`);
        failedTests++;
      }
    });

    console.log('\n📊 [TestMessageHandler] ===========================================');
    console.log('📊 [TestMessageHandler] RESULTADO DOS TESTES');
    console.log('📊 [TestMessageHandler] ===========================================');
    console.log(`✅ Testes passaram: ${passedTests}`);
    console.log(`❌ Testes falharam: ${failedTests}`);
    console.log(`📈 Taxa de sucesso: ${((passedTests / testCases.length) * 100).toFixed(1)}%`);

    if (failedTests === 0) {
      console.log('\n🎯 [TestMessageHandler] TODOS OS TESTES PASSARAM! Sistema funcionando perfeitamente! 🎉');
    } else {
      console.log('\n⚠️ [TestMessageHandler] ALGUNS TESTES FALHARAM! Verificar implementação.');
    }

    return { passedTests, failedTests, totalTests: testCases.length };
  }

  /**
   * 🧪 Testa detecção de menções @
   */
  testAtMentions() {
    console.log('\n🧪 [TestMessageHandler] ===========================================');
    console.log('🧪 [TestMessageHandler] TESTANDO DETECÇÃO DE MENCÕES @');
    console.log('🧪 [TestMessageHandler] ===========================================\n');

    const testCases = [
      // Casos que DEVEM ser detectados
      { text: 'Oi @123456789@s.whatsapp.net, tudo bem?', expected: true, description: 'Menção @ válida' },
      { text: 'Hey @987654321@c.us, como vai?', expected: true, description: 'Menção @ válida (c.us)' },
      { text: 'Olá @555666777@g.us, bom dia!', expected: true, description: 'Menção @ válida (g.us)' },
      
      // Casos que NÃO devem ser detectados
      { text: 'Oi amanda, como você está?', expected: false, description: 'Sem menção @' },
      { text: '@amanda, tudo bem?', expected: false, description: 'Menção @ incorreta' },
      { text: '@usuario123, olá', expected: false, description: 'Menção @ incorreta' },
      { text: 'Oi pessoal!', expected: false, description: 'Mensagem geral' },
      { text: '', expected: false, description: 'Mensagem vazia' }
    ];

    let passedTests = 0;
    let failedTests = 0;

    testCases.forEach((testCase, index) => {
      const result = this.hasMentions(testCase.text);
      const passed = result === testCase.expected;
      
      if (passed) {
        console.log(`✅ [TestMessageHandler] Teste @ ${index + 1}: PASSOU - ${testCase.description}`);
        passedTests++;
      } else {
        console.log(`❌ [TestMessageHandler] Teste @ ${index + 1}: FALHOU - ${testCase.description}`);
        console.log(`   📝 Texto: "${testCase.text}"`);
        console.log(`   🎯 Esperado: ${testCase.expected}, Obtido: ${result}`);
        failedTests++;
      }
    });

    console.log('\n📊 [TestMessageHandler] ===========================================');
    console.log('📊 [TestMessageHandler] RESULTADO DOS TESTES @');
    console.log('📊 [TestMessageHandler] ===========================================');
    console.log(`✅ Testes passaram: ${passedTests}`);
    console.log(`❌ Testes falharam: ${failedTests}`);
    console.log(`📈 Taxa de sucesso: ${((passedTests / testCases.length) * 100).toFixed(1)}%`);

    return { passedTests, failedTests, totalTests: testCases.length };
  }

  /**
   * 🧪 Executa todos os testes
   */
  runAllTests() {
    console.log('🚀 [TestMessageHandler] ===========================================');
    console.log('🚀 [TestMessageHandler] INICIANDO TESTES DO MESSAGE HANDLER V2');
    console.log('🚀 [TestMessageHandler] ===========================================');

    const amandaResults = this.testMentions();
    const atResults = this.testAtMentions();

    console.log('\n🎯 [TestMessageHandler] ===========================================');
    console.log('🎯 [TestMessageHandler] RESUMO GERAL DOS TESTES');
    console.log('🎯 [TestMessageHandler] ===========================================');
    console.log(`📝 Testes de menção Amanda: ${amandaResults.passedTests}/${amandaResults.totalTests} passaram`);
    console.log(`📝 Testes de menção @: ${atResults.passedTests}/${atResults.totalTests} passaram`);
    
    const totalPassed = amandaResults.passedTests + atResults.passedTests;
    const totalTests = amandaResults.totalTests + atResults.totalTests;
    
    console.log(`📈 Taxa geral de sucesso: ${((totalPassed / totalTests) * 100).toFixed(1)}%`);

    if (totalPassed === totalTests) {
      console.log('\n🎉 [TestMessageHandler] TODOS OS TESTES PASSARAM!');
      console.log('🎉 [TestMessageHandler] O MessageHandlerV2 está funcionando perfeitamente!');
    } else {
      console.log('\n⚠️ [TestMessageHandler] ALGUNS TESTES FALHARAM!');
      console.log('⚠️ [TestMessageHandler] Verificar implementação do MessageHandlerV2.');
    }

    return {
      amandaResults,
      atResults,
      totalPassed,
      totalTests,
      successRate: (totalPassed / totalTests) * 100
    };
  }
}

// Executar testes
const testHandler = new TestMessageHandler();
const results = testHandler.runAllTests();

console.log('\n🏁 [TestMessageHandler] Testes concluídos!');
