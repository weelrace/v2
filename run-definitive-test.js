#!/usr/bin/env node

/**
 * 🎵 Script de Execução do Teste DefinitivePlayCommandV2
 * 
 * Executa o teste do DefinitivePlayCommandV2 de forma simples
 * 
 * @author Wellington
 * @version 3.2.5
 * @since 2025-01-15
 */

const { spawn } = require('child_process');
const path = require('path');

console.log('🎵 AMANDA BOT V3.2 - TESTE DEFINITIVEPLAYCOMMANDV2');
console.log('==================================================');

const scriptPath = path.join(__dirname, 'src', 'scripts', 'test-definitive-play.ts');
console.log(`📁 Executando: ${scriptPath}`);
console.log('⏳ Aguarde...');
console.log('');

const child = spawn('npx', ['ts-node', scriptPath], {
  stdio: 'inherit',
  cwd: process.cwd()
});

child.on('close', (code) => {
  console.log('');
  if (code === 0) {
    console.log('✅ Teste concluído com sucesso!');
  } else {
    console.log(`❌ Teste falhou com código: ${code}`);
  }
});

child.on('error', (error) => {
  console.error('❌ Erro ao executar teste:', error);
});
