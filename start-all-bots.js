/**
 * 🚀 AMANDA BOT V3.2 - INICIADOR DE TODOS OS BOTS
 * 
 * Script para iniciar todos os bots simultaneamente
 * usando as credenciais corretas de cada pasta
 */

const { spawn } = require('child_process');
const path = require('path');

// Lista de todos os bots disponíveis
const bots = [
  'auth_bot1',
  'auth_bot2', 
  'auth_bot3',
  'auth_bot4',
  'auth_bot5',
  'auth_bot6',
  'auth_bot7',
  'auth_bot8'
];

console.log('🚀 [AMANDA BOT V3.2] Iniciando todos os bots...\n');

// Função para iniciar um bot específico
function startBot(botId) {
  return new Promise((resolve, reject) => {
    console.log(`🔌 [${botId}] Iniciando bot...`);
    
    const authDir = `D:\\LINK\\chaves\\${botId}`;
    
    // Configurar variáveis de ambiente
    const env = {
      ...process.env,
      WHATSAPP_AUTH_DIR: authDir,
      BOT_ID: botId,
      OWNER_NUMBER: '5521967233931',
      OWNER_NUMBERS: '5521967233931'
    };
    
    // Iniciar o bot
    const botProcess = spawn('npm', ['start'], {
      cwd: process.cwd(),
      env: env,
      stdio: 'pipe'
    });
    
    // Capturar saída do bot
    botProcess.stdout.on('data', (data) => {
      const output = data.toString();
      if (output.includes('QR CODE') || output.includes('Conectado') || output.includes('iniciado')) {
        console.log(`📱 [${botId}] ${output.trim()}`);
      }
    });
    
    botProcess.stderr.on('data', (data) => {
      const error = data.toString();
      if (error.includes('error') || error.includes('Error')) {
        console.error(`❌ [${botId}] ${error.trim()}`);
      }
    });
    
    botProcess.on('close', (code) => {
      if (code === 0) {
        console.log(`✅ [${botId}] Bot finalizado normalmente`);
      } else {
        console.log(`⚠️ [${botId}] Bot finalizado com código: ${code}`);
      }
      resolve();
    });
    
    botProcess.on('error', (error) => {
      console.error(`❌ [${botId}] Erro ao iniciar:`, error.message);
      reject(error);
    });
    
    // Armazenar referência do processo
    botProcess.botId = botId;
    return botProcess;
  });
}

// Função para iniciar todos os bots
async function startAllBots() {
  console.log(`📋 [AMANDA BOT V3.2] Encontrados ${bots.length} bots:`);
  bots.forEach(bot => console.log(`   - ${bot}`));
  console.log('');
  
  const processes = [];
  
  try {
    // Iniciar todos os bots
    for (const botId of bots) {
      try {
        const process = await startBot(botId);
        processes.push(process);
        
        // Aguardar um pouco entre cada inicialização
        await new Promise(resolve => setTimeout(resolve, 2000));
      } catch (error) {
        console.error(`❌ [${botId}] Falha ao iniciar:`, error.message);
      }
    }
    
    console.log(`\n🎉 [AMANDA BOT V3.2] ${processes.length} bots iniciados!`);
    console.log('📱 [AMANDA BOT V3.2] Aguardando QR codes para escaneamento...');
    console.log('💡 [AMANDA BOT V3.2] Pressione Ctrl+C para parar todos os bots');
    
    // Manter o script rodando
    process.on('SIGINT', () => {
      console.log('\n🛑 [AMANDA BOT V3.2] Parando todos os bots...');
      processes.forEach(proc => {
        if (proc && !proc.killed) {
          proc.kill('SIGINT');
        }
      });
      process.exit(0);
    });
    
  } catch (error) {
    console.error('❌ [AMANDA BOT V3.2] Erro geral:', error);
  }
}

// Iniciar todos os bots
startAllBots().catch(error => {
  console.error('💥 [AMANDA BOT V3.2] Erro fatal:', error);
  process.exit(1);
});
