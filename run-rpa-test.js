#!/usr/bin/env node

/**
 * 🚀 Script de Execução RPA Simplificado - Amanda Bot V3.2
 * 
 * Script simplificado para executar o teste RPA do comando play
 * sem necessidade de configuração complexa.
 * 
 * Uso: node run-rpa-test.js
 */

const { exec } = require('child_process');
const path = require('path');

console.log('🤖 AMANDA BOT V3.2 - EXECUTOR RPA TESTE PLAY');
console.log('='.repeat(50));

// Caminho para o script TypeScript simplificado
const scriptPath = path.join(__dirname, 'src', 'scripts', 'rpa-test-simple.ts');

console.log(`📁 Executando: ${scriptPath}`);
console.log('⏳ Aguarde...\n');

// Executar o script TypeScript
exec(`npx ts-node "${scriptPath}"`, (error, stdout, stderr) => {
  if (error) {
    console.error('❌ Erro ao executar teste RPA:', error);
    process.exit(1);
  }
  
  if (stderr) {
    console.error('⚠️ Avisos:', stderr);
  }
  
  console.log(stdout);
  
  console.log('\n🎉 Teste RPA concluído!');
  console.log('📄 Verifique o arquivo de relatório na pasta logs/');
});
