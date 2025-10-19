/**
 * 🧪 SCRIPT DE TESTE RÁPIDO - SISTEMA DE EVENTOS V2
 * 
 * Script para testar rapidamente se o sistema de eventos está funcionando
 * e salvando corretamente no banco de dados MongoDB.
 */

const mongoose = require('mongoose');
const { EventV2 } = require('./src/database/models/v2/EventV2Schema');

// Configuração de teste
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/amanda_bot_test';
const TEST_GROUP_ID = '12036302394832@g.us';

async function testEventSystem() {
  console.log('🧪 [TESTE RÁPIDO] Iniciando teste do sistema de eventos...');
  
  try {
    // 1. Conectar ao MongoDB
    console.log('🗄️ [TESTE] Conectando ao MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ [TESTE] MongoDB conectado com sucesso!');
    
    // 2. Testar criação de evento
    console.log('🎊 [TESTE] Criando evento de teste...');
    const testEvent = new EventV2({
      eventId: '9999',
      texto: '🧪 EVENTO DE TESTE - Amanda Bot V3.2\n\n📅 Data: ' + new Date().toLocaleString('pt-BR') + '\n🎯 Sistema de eventos funcionando perfeitamente!',
      grupoId: TEST_GROUP_ID,
      criador: {
        nome: 'Teste Automático',
        numero: '999999999',
        jid: '999999999@s.whatsapp.net'
      },
      confirmados: [{
        nome: 'Teste Automático',
        numero: '999999999',
        jid: '999999999@s.whatsapp.net',
        confirmadoEm: new Date()
      }],
      desistentes: [],
      criadoEm: new Date(),
      atualizadoEm: new Date(),
      isActive: true,
      metadata: {
        totalConfirmados: 1,
        totalDesistentes: 0,
        ultimaAtualizacao: new Date(),
        versao: 1
      }
    });
    
    await testEvent.save();
    console.log('✅ [TESTE] Evento criado e salvo com sucesso!');
    console.log(`   📝 ID: ${testEvent.eventId}`);
    console.log(`   📝 Grupo: ${testEvent.grupoId}`);
    console.log(`   📝 Confirmados: ${testEvent.confirmados.length}`);
    
    // 3. Testar busca do evento
    console.log('🔍 [TESTE] Buscando evento criado...');
    const eventoEncontrado = await EventV2.findOne({ 
      eventId: '9999', 
      grupoId: TEST_GROUP_ID 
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
      numero: '111111111',
      jid: '111111111@s.whatsapp.net',
      confirmadoEm: new Date()
    });
    eventoEncontrado.metadata.totalConfirmados = eventoEncontrado.confirmados.length;
    eventoEncontrado.metadata.ultimaAtualizacao = new Date();
    eventoEncontrado.atualizadoEm = new Date();
    
    await eventoEncontrado.save();
    console.log('✅ [TESTE] Presença confirmada e salva!');
    console.log(`   📝 Total confirmados: ${eventoEncontrado.confirmados.length}`);
    
    // 5. Testar cancelamento (desistir)
    console.log('🤷 [TESTE] Testando cancelamento de presença...');
    eventoEncontrado.confirmados = eventoEncontrado.confirmados.filter(c => c.jid !== '111111111@s.whatsapp.net');
    eventoEncontrado.desistentes.push({
      nome: 'Usuário Teste',
      numero: '111111111',
      jid: '111111111@s.whatsapp.net',
      desistidoEm: new Date()
    });
    eventoEncontrado.metadata.totalConfirmados = eventoEncontrado.confirmados.length;
    eventoEncontrado.metadata.totalDesistentes = eventoEncontrado.desistentes.length;
    eventoEncontrado.metadata.ultimaAtualizacao = new Date();
    eventoEncontrado.atualizadoEm = new Date();
    
    await eventoEncontrado.save();
    console.log('✅ [TESTE] Presença cancelada e salva!');
    console.log(`   📝 Confirmados: ${eventoEncontrado.confirmados.length}`);
    console.log(`   📝 Desistentes: ${eventoEncontrado.desistentes.length}`);
    
    // 6. Testar isolamento por grupo
    console.log('🔒 [TESTE] Testando isolamento por grupo...');
    const grupoDiferente = '888888888888888@g.us';
    const eventoGrupoDiferente = await EventV2.findOne({ 
      eventId: '9999', 
      grupoId: grupoDiferente 
    });
    
    if (eventoGrupoDiferente) {
      throw new Error('FALHA NO ISOLAMENTO! Evento encontrado em grupo diferente!');
    }
    
    console.log('✅ [TESTE] Isolamento por grupo funcionando!');
    
    // 7. Testar listagem de eventos
    console.log('📋 [TESTE] Testando listagem de eventos...');
    const eventosDoGrupo = await EventV2.find({ 
      grupoId: TEST_GROUP_ID, 
      isActive: true 
    }).sort({ criadoEm: -1 });
    
    console.log(`✅ [TESTE] Encontrados ${eventosDoGrupo.length} evento(s) no grupo`);
    
    // 8. Testar soft delete
    console.log('🗑️ [TESTE] Testando soft delete...');
    eventoEncontrado.isActive = false;
    eventoEncontrado.atualizadoEm = new Date();
    await eventoEncontrado.save();
    
    const eventoAtivo = await EventV2.findOne({ 
      eventId: '9999', 
      grupoId: TEST_GROUP_ID, 
      isActive: true 
    });
    
    if (eventoAtivo) {
      throw new Error('Soft delete não funcionou! Evento ainda está ativo!');
    }
    
    console.log('✅ [TESTE] Soft delete funcionando!');
    
    // 9. Limpeza - deletar evento de teste
    console.log('🧹 [TESTE] Limpando evento de teste...');
    await EventV2.deleteOne({ eventId: '9999', grupoId: TEST_GROUP_ID });
    console.log('✅ [TESTE] Evento de teste removido!');
    
    // 10. Relatório final
    console.log('\n🎉 [TESTE RÁPIDO] TODOS OS TESTES PASSARAM!');
    console.log('✅ Sistema de eventos funcionando perfeitamente!');
    console.log('✅ MongoDB salvando dados corretamente!');
    console.log('✅ Operações CRUD funcionando!');
    console.log('✅ Isolamento por grupo funcionando!');
    console.log('✅ Soft delete funcionando!');
    console.log('✅ Sistema pronto para uso!');
    
  } catch (error) {
    console.error('❌ [TESTE RÁPIDO] ERRO NO TESTE:', error);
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
      console.log('🏁 [TESTE RÁPIDO] Teste concluído com sucesso!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 [TESTE RÁPIDO] Teste falhou:', error);
      process.exit(1);
    });
}

module.exports = { testEventSystem };
