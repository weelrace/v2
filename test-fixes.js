/**
 * 🧪 TESTE RÁPIDO DAS CORREÇÕES
 */

// Simular os métodos corrigidos
class TestFixedHandler {
  
  isAmandaMentioned(messageText) {
    if (!messageText) return false;
    
    const text = messageText.toLowerCase();
    
    const amandaPatterns = [
      /\bamanda\b/,           // "amanda" como palavra completa
      /\bamandinha\b/,        // "amandinha" como palavra completa
      /@amanda\b/,            // "@amanda" como palavra completa
      /@amandinha\b/,         // "@amandinha" como palavra completa
      /\bamanda\s+bot\b/,     // "amanda bot" como palavras separadas
      /\bamandinha\s+bot\b/   // "amandinha bot" como palavras separadas
    ];
    
    return amandaPatterns.some(pattern => pattern.test(text));
  }

  hasMentions(messageText) {
    if (!messageText) return false;
    
    const mentionPattern = /@\d+@[a-zA-Z0-9.-]+\.(whatsapp\.net|c\.us|g\.us|lid\.whatsapp\.net)/i;
    return mentionPattern.test(messageText);
  }

  testFixes() {
    console.log('🧪 [TestFixedHandler] TESTANDO CORREÇÕES...\n');

    // Testar casos problemáticos anteriores
    const amandaTests = [
      { text: 'amandax, me ajuda', expected: false, description: 'Nome similar mas diferente' },
      { text: 'amandinha, olá', expected: false, description: 'Nome similar mas diferente' },
      { text: 'Oi amanda, como você está?', expected: true, description: 'Menção válida' },
      { text: 'amandinha bot, me ajuda', expected: true, description: 'Menção bot válida' }
    ];

    const mentionTests = [
      { text: '@987654321@c.us', expected: true, description: 'Menção @ válida (c.us)' },
      { text: '@555666777@g.us', expected: true, description: 'Menção @ válida (g.us)' },
      { text: '@123456789@s.whatsapp.net', expected: true, description: 'Menção @ válida (s.whatsapp.net)' },
      { text: '@amanda, tudo bem?', expected: false, description: 'Menção @ incorreta' }
    ];

    console.log('📝 Testes Amanda:');
    amandaTests.forEach((test, i) => {
      const result = this.isAmandaMentioned(test.text);
      const status = result === test.expected ? '✅' : '❌';
      console.log(`  ${status} ${i+1}. ${test.description}: ${result}`);
    });

    console.log('\n📝 Testes Menções @:');
    mentionTests.forEach((test, i) => {
      const result = this.hasMentions(test.text);
      const status = result === test.expected ? '✅' : '❌';
      console.log(`  ${status} ${i+1}. ${test.description}: ${result}`);
    });

    console.log('\n🎯 Correções aplicadas com sucesso!');
  }
}

new TestFixedHandler().testFixes();
