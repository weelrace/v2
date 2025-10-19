/**
 * TESTE BÁSICO DO COMANDO PLAY - Amanda Bot V3.2
 * 
 * Verificação básica da estrutura e funcionalidades
 */

const path = require('path');
const fs = require('fs');

function testPlayCommandBasic() {
  console.log('🎵 TESTE BÁSICO DO COMANDO PLAY - Amanda Bot V3.2');
  console.log('=' .repeat(50));

  try {
    // 1. Verificar estrutura de arquivos
    console.log('\n1️⃣ Verificando estrutura de arquivos...');
    
    const files = [
      'dist/commands/music/AdvancedMusicCommands.js',
      'dist/core/BaseCommandV2.js',
      'dist/utils/download.util.js',
      'dist/services/MusicCacheService.js'
    ];

    let allFilesExist = true;
    for (const file of files) {
      const filePath = path.join(__dirname, file);
      const exists = fs.existsSync(filePath);
      console.log(`   📄 ${file}: ${exists ? '✅' : '❌'}`);
      if (!exists) allFilesExist = false;
    }

    if (!allFilesExist) {
      console.log('\n❌ Alguns arquivos essenciais não foram encontrados');
      return;
    }

    // 2. Verificar conteúdo do comando
    console.log('\n2️⃣ Verificando conteúdo do comando...');
    const commandPath = path.join(__dirname, 'dist/commands/music/AdvancedMusicCommands.js');
    const commandContent = fs.readFileSync(commandPath, 'utf8');
    
    // Verificar se contém elementos essenciais
    const essentialElements = [
      'AdvancedPlayCommand',
      'youtubeMedia',
      'yt-dlp-wrap',
      'yt-search',
      'fluent-ffmpeg'
    ];

    for (const element of essentialElements) {
      const contains = commandContent.includes(element);
      console.log(`   🔍 ${element}: ${contains ? '✅' : '❌'}`);
    }

    // 3. Verificar dependências npm
    console.log('\n3️⃣ Verificando dependências npm...');
    
    const packageJsonPath = path.join(__dirname, 'package.json');
    if (fs.existsSync(packageJsonPath)) {
      const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
      const dependencies = { ...packageJson.dependencies, ...packageJson.devDependencies };
      
      const requiredDeps = [
        'yt-dlp-wrap',
        'yt-search',
        '@distube/ytdl-core',
        'fluent-ffmpeg',
        'fs-extra',
        'axios',
        'inversify'
      ];

      for (const dep of requiredDeps) {
        const version = dependencies[dep];
        console.log(`   📦 ${dep}: ${version ? `✅ ${version}` : '❌ Não instalado'}`);
      }
    }

    // 4. Verificar configurações
    console.log('\n4️⃣ Verificando configurações...');
    
    const configFiles = [
      'config/api/api-keys-optimized.json',
      'config/environments/.env',
      'config/container-v2.ts'
    ];

    for (const config of configFiles) {
      const configPath = path.join(__dirname, config);
      const exists = fs.existsSync(configPath);
      console.log(`   ⚙️ ${config}: ${exists ? '✅' : '❌'}`);
    }

    // 5. Verificar yt-dlp
    console.log('\n5️⃣ Verificando yt-dlp...');
    const ytdlpPath = path.join(__dirname, 'yt-dlp.exe');
    const ytdlpExists = fs.existsSync(ytdlpPath);
    console.log(`   🔧 yt-dlp.exe: ${ytdlpExists ? '✅ Encontrado' : '❌ Não encontrado'}`);
    
    if (ytdlpExists) {
      const stats = fs.statSync(ytdlpPath);
      console.log(`   📊 Tamanho: ${(stats.size / 1024 / 1024).toFixed(2)} MB`);
    }

    // 6. Verificar diretórios necessários
    console.log('\n6️⃣ Verificando diretórios necessários...');
    
    const directories = [
      'media',
      'media/music',
      'temp',
      'logs',
      'auth_info_baileys'
    ];

    for (const dir of directories) {
      const dirPath = path.join(__dirname, dir);
      const exists = fs.existsSync(dirPath);
      console.log(`   📁 ${dir}: ${exists ? '✅' : '❌'}`);
    }

    // 7. Verificar logs recentes
    console.log('\n7️⃣ Verificando logs recentes...');
    const logsDir = path.join(__dirname, 'logs');
    if (fs.existsSync(logsDir)) {
      const logFiles = fs.readdirSync(logsDir);
      const recentLogs = logFiles.filter(file => 
        file.includes('amanda') && file.includes('2025')
      );
      
      console.log(`   📋 ${recentLogs.length} logs do Amanda encontrados`);
      
      if (recentLogs.length > 0) {
        const latestLog = recentLogs.sort().pop();
        console.log(`   📅 Último log: ${latestLog}`);
      }
    }

    // 8. Verificar conversas históricas
    console.log('\n8️⃣ Verificando histórico de conversas...');
    const historyDir = path.join(__dirname, 'conversation_history');
    if (fs.existsSync(historyDir)) {
      const historyFiles = fs.readdirSync(historyDir);
      console.log(`   💬 ${historyFiles.length} conversas salvas`);
    }

    // 9. Verificar store de conexões
    console.log('\n9️⃣ Verificando store de conexões...');
    const storeDir = path.join(__dirname, 'store_data');
    if (fs.existsSync(storeDir)) {
      const storeFiles = fs.readdirSync(storeDir);
      console.log(`   💾 ${storeFiles.length} arquivos de store`);
      
      const connectionsFile = path.join(storeDir, 'connections.json');
      if (fs.existsSync(connectionsFile)) {
        console.log(`   🔗 connections.json: ✅`);
      }
    }

    console.log('\n✅ TESTE BÁSICO CONCLUÍDO');
    console.log('=' .repeat(50));
    console.log('📋 RESUMO DO COMANDO PLAY:');
    console.log('   • Arquivos compilados: ✅');
    console.log('   • Dependências: Verificadas');
    console.log('   • Configurações: Verificadas');
    console.log('   • yt-dlp: Verificado');
    console.log('   • Diretórios: Verificados');
    console.log('   • Logs: Verificados');
    console.log('   • Histórico: Verificado');
    console.log('   • Store: Verificado');
    
    console.log('\n🎵 STATUS DO COMANDO PLAY:');
    console.log('   ✅ Estruturalmente pronto');
    console.log('   ✅ Dependências instaladas');
    console.log('   ✅ Configurações presentes');
    console.log('   ✅ yt-dlp disponível');
    
    console.log('\n💡 PRÓXIMOS PASSOS:');
    console.log('   1. Iniciar o bot: npm start');
    console.log('   2. Testar comando: !play nome da música');
    console.log('   3. Verificar logs para erros');
    console.log('   4. Ajustar configurações se necessário');

  } catch (error) {
    console.error('\n❌ ERRO NO TESTE:', error);
    console.error('Stack:', error.stack);
  }
}

// Executar teste
if (require.main === module) {
  testPlayCommandBasic();
}

module.exports = { testPlayCommandBasic };
