#!/usr/bin/env ts-node

/**
 * 🚀 Script de Execução Avançada - Amanda Bot V3.2
 * 
 * Script que permite executar diferentes tipos de testes RPA
 * com opções configuráveis.
 * 
 * Uso: node run-advanced-test.js [opções]
 */

const { exec } = require('child_process');
const path = require('path');

// Parse argumentos da linha de comando
const args = process.argv.slice(2);
const options = {
  type: 'simple',
  count: 5,
  delay: 1000,
  music: null,
  implementation: null
};

// Parse argumentos
for (let i = 0; i < args.length; i++) {
  switch (args[i]) {
    case '--type':
      options.type = args[++i];
      break;
    case '--count':
      options.count = parseInt(args[++i]);
      break;
    case '--delay':
      options.delay = parseInt(args[++i]);
      break;
    case '--music':
      options.music = args[++i];
      break;
    case '--implementation':
      options.implementation = args[++i];
      break;
    case '--help':
      showHelp();
      process.exit(0);
      break;
  }
}

function showHelp() {
  console.log('🤖 AMANDA BOT V3.2 - EXECUTOR DE TESTES AVANÇADOS');
  console.log('='.repeat(50));
  console.log('');
  console.log('Uso: node run-advanced-test.js [opções]');
  console.log('');
  console.log('Opções disponíveis:');
  console.log('  --type <tipo>           Tipo de teste (simple|stress|compare)');
  console.log('  --count <número>       Número de testes (padrão: 5)');
  console.log('  --delay <ms>           Delay entre testes em ms (padrão: 1000)');
  console.log('  --music <nome>         Música específica para testar');
  console.log('  --implementation <impl> Implementação específica');
  console.log('  --help                 Mostra esta ajuda');
  console.log('');
  console.log('Exemplos:');
  console.log('  node run-advanced-test.js --type simple');
  console.log('  node run-advanced-test.js --type stress --count 10');
  console.log('  node run-advanced-test.js --music "Bohemian Rhapsody Queen"');
  console.log('  node run-advanced-test.js --type compare --music "Imagine"');
  console.log('');
}

console.log('🤖 AMANDA BOT V3.2 - EXECUTOR DE TESTES AVANÇADOS');
console.log('='.repeat(50));

// Determinar qual script executar
let scriptPath;
let command;

switch (options.type) {
  case 'simple':
    scriptPath = path.join(__dirname, 'src', 'scripts', 'rpa-test-simple.ts');
    command = `npx ts-node "${scriptPath}"`;
    break;
    
  case 'stress':
    scriptPath = path.join(__dirname, 'src', 'scripts', 'test-rpa-specific.ts');
    command = `npx ts-node "${scriptPath}" --stress-test --count ${options.count} --delay ${options.delay}`;
    break;
    
  case 'compare':
    if (!options.music) {
      console.log('❌ Erro: --music é obrigatório para teste comparativo');
      process.exit(1);
    }
    scriptPath = path.join(__dirname, 'src', 'scripts', 'test-rpa-specific.ts');
    command = `npx ts-node "${scriptPath}" --music "${options.music}"`;
    break;
    
  case 'specific':
    if (!options.music) {
      console.log('❌ Erro: --music é obrigatório para teste específico');
      process.exit(1);
    }
    scriptPath = path.join(__dirname, 'src', 'scripts', 'test-rpa-specific.ts');
    let cmd = `npx ts-node "${scriptPath}" --music "${options.music}"`;
    if (options.implementation) {
      cmd += ` --implementation "${options.implementation}"`;
    }
    command = cmd;
    break;
    
  default:
    console.log(`❌ Tipo de teste inválido: ${options.type}`);
    console.log('Tipos disponíveis: simple, stress, compare, specific');
    process.exit(1);
}

console.log(`📁 Executando: ${scriptPath}`);
console.log(`🔧 Comando: ${command}`);
console.log('⏳ Aguarde...\n');

// Executar o script
exec(command, (error, stdout, stderr) => {
  if (error) {
    console.error('❌ Erro ao executar teste:', error);
    process.exit(1);
  }
  
  if (stderr) {
    console.error('⚠️ Avisos:', stderr);
  }
  
  console.log(stdout);
  
  console.log('\n🎉 Teste avançado concluído!');
  console.log('📄 Verifique o arquivo de relatório na pasta logs/');
});
