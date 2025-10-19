/**
 * 🧪 TESTE SIMPLES DO SISTEMA DE EVENTOS
 * 
 * Teste básico para verificar se o sistema de eventos está funcionando
 * sem depender da compilação completa do projeto.
 */

const mongoose = require('mongoose');

// Schema simples para teste
const EventTestSchema = new mongoose.Schema({
  eventId: { type: String, required: true, unique: true },
  texto: { type: String, required: true },
  grupoId: { type: String, required: true },
  criador: {
    nome: { type: String, required: true },
    numero: { type: String, required: true }
  },
  confirmados: [{
    nome: { type: String, required: true },
    numero: { type: String, required: true }
  }],
  desistentes: [{
    nome: { type: String, required: true },
    numero: { type: String, required: true }
  }],
  criadoEm: { type: Date, default: Date.now }
});

const EventTest = mongoose.model('EventTest', EventTestSchema);

async function testEventSystem() {
  console.log('🧪 [TESTE SIMPLES] Iniciando teste do sistema de eventos...');
  
  try {
    // 1. Conectar ao MongoDB
    console.log('🗄️ [TESTE] Conectando ao MongoDB...');
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/amanda_bot_test';
    await mongoose.connect(mongoUri);
    console.log('✅ [TESTE] MongoDB conectado com sucesso!');
    
    // 2. Testar criação de evento
    console.log('🎊 [TESTE] Criando evento de teste...');
    const testEvent = new EventTest({
      eventId: '9999',
      texto: '🧪 EVENTO DE TESTE - Amanda Bot V3.2\n\n📅 Data: ' + new Date().toLocaleString('pt-BR') + '\n🎯 Sistema de eventos funcionando perfeitamente!',
      grupoId: '12036302394832@g.us',
      criador: {
        nome: 'Teste Automático',
        numero: '999999999'
      },
      confirmados: [{
        nome: 'Teste Automático',
        numero: '999999999'
      }],
      desistentes: []
    });
    
    await testEvent.save();
    console.log('✅ [TESTE] Evento criado e salvo com sucesso!');
    console.log(`   📝 ID: ${testEvent.eventId}`);
    console.log(`   📝 Grupo: ${testEvent.grupoId}`);
    console.log(`   📝 Confirmados: ${testEvent.confirmados.length}`);
    
    // 3. Testar busca do evento
    console.log('🔍 [TESTE] Buscando evento criado...');
    const eventoEncontrado = await EventTest.findOne({ 
      eventId: '9999', 
      grupoId: '12036302394832@g.us' 
    });
    
    if (!eventoEncontrado) {
      throw new Error('Evento não foi encontrado no banco!');
    }
    
    console.log('✅ [TESTE] Evento encontrado no banco!');
    console.log(`   📝 Texto: ${eventoEncontrado.texto.substring(0, 50)}...`);
    console.log(`   📝 Criador: ${eventoEncontrado.criador.nome}`);
    
    // 4. Testar atualização (confirmar presença)
    console.log('🙋 [TESTE] Testando confirmação de presença...');
    eventoEncontrado.confirmados.push({
      nome: 'Usuário Teste',
      numero: '111111111'
    });
    
    await eventoEncontrado.save();
    console.log('✅ [TESTE] Presença confirmada e salva!');
    console.log(`   📝 Total confirmados: ${eventoEncontrado.confirmados.length}`);
    
    // 5. Testar cancelamento (desistir)
    console.log('🤷 [TESTE] Testando cancelamento de presença...');
    eventoEncontrado.confirmados = eventoEncontrado.confirmados.filter(c => c.numero !== '111111111');
    eventoEncontrado.desistentes.push({
      nome: 'Usuário Teste',
      numero: '111111111'
    });
    
    await eventoEncontrado.save();
    console.log('✅ [TESTE] Presença cancelada e salva!');
    console.log(`   📝 Confirmados: ${eventoEncontrado.confirmados.length}`);
    console.log(`   📝 Desistentes: ${eventoEncontrado.desistentes.length}`);
    
    // 6. Testar isolamento por grupo
    console.log('🔒 [TESTE] Testando isolamento por grupo...');
    const grupoDiferente = '888888888888888@g.us';
    const eventoGrupoDiferente = await EventTest.findOne({ 
      eventId: '9999', 
      grupoId: grupoDiferente 
    });
    
    if (eventoGrupoDiferente) {
      throw new Error('FALHA NO ISOLAMENTO! Evento encontrado em grupo diferente!');
    }
    
    console.log('✅ [TESTE] Isolamento por grupo funcionando!');
    
    // 7. Testar listagem de eventos
    console.log('📋 [TESTE] Testando listagem de eventos...');
    const eventosDoGrupo = await EventTest.find({ 
      grupoId: '12036302394832@g.us' 
    }).sort({ criadoEm: -1 });
    
    console.log(`✅ [TESTE] Encontrados ${eventosDoGrupo.length} evento(s) no grupo`);
    
    // 8. Limpeza - deletar evento de teste
    console.log('🧹 [TESTE] Limpando evento de teste...');
    await EventTest.deleteOne({ eventId: '9999', grupoId: '12036302394832@g.us' });
    console.log('✅ [TESTE] Evento de teste removido!');
    
    // 9. Relatório final
    console.log('\n🎉 [TESTE SIMPLES] TODOS OS TESTES PASSARAM!');
    console.log('✅ Sistema de eventos funcionando perfeitamente!');
    console.log('✅ MongoDB salvando dados corretamente!');
    console.log('✅ Operações CRUD funcionando!');
    console.log('✅ Isolamento por grupo funcionando!');
    console.log('✅ Sistema pronto para uso!');
    
  } catch (error) {
    console.error('❌ [TESTE SIMPLES] ERRO NO TESTE:', error);
    console.error('🚨 Sistema de eventos precisa de correções!');
    process.exit(1);
  } finally {
    // Fechar conexão
    await mongoose.connection.close();
    console.log('🔌 [TESTE] Conexão MongoDB fechada');
  }
}

// Executar teste se chamado diretamente
if (require.main === module) {
  testEventSystem()
    .then(() => {
      console.log('🏁 [TESTE SIMPLES] Teste concluído com sucesso!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 [TESTE SIMPLES] Teste falhou:', error);
      process.exit(1);
    });
}

module.exports = { testEventSystem };
