#!/usr/bin/env node

/**
 * 🚨 Script de Execução - Teste Específico Erro 403
 * 
 * Script para executar o teste específico do erro 403 Forbidden
 */

const { exec } = require('child_process');
const path = require('path');

console.log('🚨 AMANDA BOT V3.2 - TESTE ESPECÍFICO ERRO 403');
console.log('='.repeat(50));

// Caminho para o script TypeScript
const scriptPath = path.join(__dirname, 'src', 'scripts', 'rpa-test-403-error.ts');

console.log(`📁 Executando: ${scriptPath}`);
console.log('⏳ Aguarde...\n');

// Executar o script TypeScript
exec(`npx ts-node "${scriptPath}"`, (error, stdout, stderr) => {
  if (error) {
    console.error('❌ Erro ao executar teste erro 403:', error);
    process.exit(1);
  }
  
  if (stderr) {
    console.error('⚠️ Avisos:', stderr);
  }
  
  console.log(stdout);
  
  console.log('\n🎉 Teste erro 403 concluído!');
  console.log('📄 Verifique o arquivo de relatório na pasta logs/');
});
