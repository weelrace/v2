const axios = require('axios');

// Configurações
const GEMINI_API_KEY = "AIzaSyCv35I7z-uz5NGeu-SIiRBfB9npeL8OB40";

console.log('🔍 VERIFICANDO MODELOS DISPONÍVEIS NA API GEMINI');
console.log('================================================');

async function listAvailableModels() {
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${GEMINI_API_KEY}`;
    
    console.log('🔄 Listando modelos disponíveis...');
    
    const response = await axios.get(url, {
      headers: { 'Content-Type': 'application/json' },
      timeout: 30000
    });

    console.log('✅ Modelos encontrados!');
    
    const models = response.data.models || [];
    console.log(`📊 Total de modelos: ${models.length}`);
    
    console.log('\n📋 MODELOS DISPONÍVEIS:');
    console.log('='.repeat(50));
    
    models.forEach((model, index) => {
      console.log(`${index + 1}. ${model.name}`);
      console.log(`   • Display Name: ${model.displayName || 'N/A'}`);
      console.log(`   • Description: ${model.description || 'N/A'}`);
      console.log(`   • Supported Methods: ${model.supportedGenerationMethods?.join(', ') || 'N/A'}`);
      console.log(`   • Version: ${model.version || 'N/A'}`);
      console.log('');
    });
    
    // Procurar por modelos que suportam áudio
    console.log('\n🎵 PROCURANDO MODELOS COM SUPORTE A ÁUDIO:');
    console.log('='.repeat(50));
    
    const audioModels = models.filter(model => 
      model.supportedGenerationMethods?.includes('generateContent') &&
      model.name.toLowerCase().includes('audio')
    );
    
    if (audioModels.length > 0) {
      audioModels.forEach(model => {
        console.log(`🎵 ${model.name}`);
        console.log(`   • ${model.description || 'Sem descrição'}`);
      });
    } else {
      console.log('❌ Nenhum modelo específico para áudio encontrado');
    }
    
    // Verificar modelos experimentais
    console.log('\n🧪 MODELOS EXPERIMENTAIS:');
    console.log('='.repeat(50));
    
    const expModels = models.filter(model => 
      model.name.toLowerCase().includes('exp') || 
      model.name.toLowerCase().includes('experimental')
    );
    
    if (expModels.length > 0) {
      expModels.forEach(model => {
        console.log(`🧪 ${model.name}`);
        console.log(`   • ${model.description || 'Sem descrição'}`);
        console.log(`   • Methods: ${model.supportedGenerationMethods?.join(', ') || 'N/A'}`);
      });
    } else {
      console.log('❌ Nenhum modelo experimental encontrado');
    }
    
  } catch (error) {
    console.error('\n❌ ERRO AO LISTAR MODELOS:', error.message);
    
    if (error.response) {
      console.error('📊 Status:', error.response.status);
      console.error('📊 Data:', error.response.data);
    }
  }
}

// Executar listagem
listAvailableModels();
