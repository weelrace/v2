#!/usr/bin/env node

/**
 * 🧪 Script de Execução - Teste das Correções do Erro 403
 * 
 * Script para executar o teste das correções implementadas
 */

const { exec } = require('child_process');
const path = require('path');

console.log('🧪 AMANDA BOT V3.2 - TESTE DAS CORREÇÕES DO ERRO 403');
console.log('='.repeat(50));

// Caminho para o script TypeScript
const scriptPath = path.join(__dirname, 'src', 'scripts', 'test-corrections-403.ts');

console.log(`📁 Executando: ${scriptPath}`);
console.log('⏳ Aguarde...\n');

// Executar o script TypeScript
exec(`npx ts-node "${scriptPath}"`, (error, stdout, stderr) => {
  if (error) {
    console.error('❌ Erro ao executar teste das correções:', error);
    process.exit(1);
  }
  
  if (stderr) {
    console.error('⚠️ Avisos:', stderr);
  }
  
  console.log(stdout);
  
  console.log('\n🎉 Teste das correções concluído!');
  console.log('📄 Verifique o arquivo de relatório na pasta logs/');
});
