#!/usr/bin/env ts-node

/**
 * 🔑 Script de Teste de Chaves Gemini - Amanda Bot V3.2
 * 
 * Este script testa todas as chaves API do Google Gemini configuradas no sistema,
 * verificando sua validade, latência e status de funcionamento.
 * 
 * Funcionalidades:
 * - Testa todas as chaves encontradas nos arquivos de configuração
 * - Mede latência de resposta
 * - Verifica limites de rate
 * - Gera relatório detalhado
 * - Identifica chaves problemáticas
 */

import { config } from '../config';
import { GoogleGenerativeAI } from '@google/generative-ai';
import * as fs from 'fs';
import * as path from 'path';

interface KeyTestResult {
  keyIndex: number;
  key: string;
  status: 'success' | 'error' | 'rate_limited' | 'invalid';
  latency: number;
  error?: string;
  response?: string;
  timestamp: Date;
}

interface TestSummary {
  totalKeys: number;
  workingKeys: number;
  failedKeys: number;
  averageLatency: number;
  fastestKey: KeyTestResult | null;
  slowestKey: KeyTestResult | null;
  results: KeyTestResult[];
}

class GeminiKeyTester {
  private results: KeyTestResult[] = [];
  private readonly testPrompt = "Responda apenas 'OK' para confirmar que esta chave está funcionando.";
  private readonly timeout = 10000; // 10 segundos

  /**
   * 🔍 Coleta todas as chaves disponíveis no sistema
   */
  private collectAllKeys(): string[] {
    const keys: string[] = [];
    
    // 1. Chaves do arquivo de configuração principal
    console.log('🔍 Coletando chaves do arquivo de configuração...');
    const configKeys = config.gemini.apiKeys;
    keys.push(...configKeys);
    console.log(`   ✅ ${configKeys.length} chaves encontradas na configuração`);

    // 2. Chaves do arquivo production.env
    console.log('🔍 Coletando chaves do arquivo production.env...');
    const productionEnvPath = path.join(process.cwd(), 'config', 'environments', 'production.env');
    if (fs.existsSync(productionEnvPath)) {
      const envContent = fs.readFileSync(productionEnvPath, 'utf8');
      const envKeys = this.extractKeysFromEnv(envContent);
      keys.push(...envKeys);
      console.log(`   ✅ ${envKeys.length} chaves encontradas no production.env`);
    }

    // 3. Chaves do arquivo JSON otimizado
    console.log('🔍 Coletando chaves do arquivo JSON otimizado...');
    const jsonPath = path.join(process.cwd(), 'config', 'api', 'api-keys-optimized.json');
    if (fs.existsSync(jsonPath)) {
      const jsonKeys = this.extractKeysFromJson(jsonPath);
      keys.push(...jsonKeys);
      console.log(`   ✅ ${jsonKeys.length} chaves encontradas no JSON`);
    }

    // 4. Chaves de variáveis de ambiente diretas
    console.log('🔍 Coletando chaves das variáveis de ambiente...');
    const envKeys = this.extractKeysFromProcessEnv();
    keys.push(...envKeys);
    console.log(`   ✅ ${envKeys.length} chaves encontradas nas variáveis de ambiente`);

    // Remove duplicatas
    const uniqueKeys = [...new Set(keys)];
    console.log(`\n📊 Total de chaves únicas encontradas: ${uniqueKeys.length}`);
    
    return uniqueKeys;
  }

  /**
   * 📄 Extrai chaves de arquivo .env
   */
  private extractKeysFromEnv(content: string): string[] {
    const keys: string[] = [];
    const lines = content.split('\n');
    
    for (const line of lines) {
      const match = line.match(/^GEMINI_API_KEY_(\d+)=(.*?)(?:\s*#.*)?$/);
      if (match) {
        const key = match[2].trim();
        if (key && key !== 'sua_chave_aqui' && !key.includes('your_')) {
          keys.push(key);
        }
      }
    }
    
    return keys;
  }

  /**
   * 📄 Extrai chaves de arquivo JSON
   */
  private extractKeysFromJson(filePath: string): string[] {
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      const data = JSON.parse(content);
      const keys: string[] = [];
      
      if (data.gemini?.keys) {
        // Chaves rápidas
        if (data.gemini.keys.fast) {
          for (const keyData of data.gemini.keys.fast) {
            if (keyData.key) {
              keys.push(keyData.key);
            }
          }
        }
        
        // Chaves médias
        if (data.gemini.keys.medium) {
          for (const keyData of data.gemini.keys.medium) {
            if (keyData.key) {
              keys.push(keyData.key);
            }
          }
        }
      }
      
      return keys;
    } catch (error) {
      console.error(`❌ Erro ao ler arquivo JSON: ${error}`);
      return [];
    }
  }

  /**
   * 🌍 Extrai chaves das variáveis de ambiente do processo
   */
  private extractKeysFromProcessEnv(): string[] {
    const keys: string[] = [];
    
    // Chave principal
    if (process.env.GEMINI_API_KEY) {
      keys.push(process.env.GEMINI_API_KEY);
    }
    
    // Chaves numeradas (1-50)
    for (let i = 1; i <= 50; i++) {
      const key = process.env[`GEMINI_API_KEY_${i}`];
      if (key && key !== 'sua_chave_aqui' && !key.includes('your_')) {
        keys.push(key);
      }
    }
    
    return keys;
  }

  /**
   * 🧪 Testa uma chave individual
   */
  private async testKey(keyIndex: number, key: string): Promise<KeyTestResult> {
    const startTime = Date.now();
    
    try {
      console.log(`🔑 Testando chave ${keyIndex}...`);
      
      const genAI = new GoogleGenerativeAI(key);
      const model = genAI.getGenerativeModel({ 
        model: "gemini-2.0-flash-exp",
        generationConfig: {
          maxOutputTokens: 10,
          temperature: 0.1,
        }
      });

      const result = await Promise.race([
        model.generateContent(this.testPrompt),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Timeout')), this.timeout)
        )
      ]);

      const latency = Date.now() - startTime;
      const response = (result as any).response?.text() || '';

      console.log(`   ✅ Chave ${keyIndex} funcionando (${latency}ms)`);

      return {
        keyIndex,
        key: key.substring(0, 20) + '...', // Mascarar chave por segurança
        status: 'success',
        latency,
        response: response.substring(0, 50),
        timestamp: new Date()
      };

    } catch (error: any) {
      const latency = Date.now() - startTime;
      let status: KeyTestResult['status'] = 'error';
      let errorMessage = error.message || 'Erro desconhecido';

      // Identificar tipo de erro
      if (errorMessage.includes('quota') || errorMessage.includes('limit')) {
        status = 'rate_limited';
      } else if (errorMessage.includes('invalid') || errorMessage.includes('unauthorized')) {
        status = 'invalid';
      }

      console.log(`   ❌ Chave ${keyIndex} falhou: ${errorMessage}`);

      return {
        keyIndex,
        key: key.substring(0, 20) + '...',
        status,
        latency,
        error: errorMessage,
        timestamp: new Date()
      };
    }
  }

  /**
   * 🚀 Executa todos os testes
   */
  public async runTests(): Promise<TestSummary> {
    console.log('🚀 Iniciando teste de chaves Gemini...\n');
    
    const keys = this.collectAllKeys();
    
    if (keys.length === 0) {
      console.log('❌ Nenhuma chave encontrada para testar!');
      return {
        totalKeys: 0,
        workingKeys: 0,
        failedKeys: 0,
        averageLatency: 0,
        fastestKey: null,
        slowestKey: null,
        results: []
      };
    }

    console.log(`\n🧪 Testando ${keys.length} chaves...\n`);

    // Testar cada chave com delay para evitar rate limiting
    for (let i = 0; i < keys.length; i++) {
      const result = await this.testKey(i + 1, keys[i]);
      this.results.push(result);
      
      // Delay entre testes para evitar rate limiting
      if (i < keys.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    return this.generateSummary();
  }

  /**
   * 📊 Gera resumo dos testes
   */
  private generateSummary(): TestSummary {
    const workingKeys = this.results.filter(r => r.status === 'success');
    const failedKeys = this.results.filter(r => r.status !== 'success');
    
    const averageLatency = workingKeys.length > 0 
      ? workingKeys.reduce((sum, r) => sum + r.latency, 0) / workingKeys.length 
      : 0;

    const fastestKey = workingKeys.length > 0 
      ? workingKeys.reduce((fastest, current) => 
          current.latency < fastest.latency ? current : fastest
        )
      : null;

    const slowestKey = workingKeys.length > 0 
      ? workingKeys.reduce((slowest, current) => 
          current.latency > slowest.latency ? current : slowest
        )
      : null;

    return {
      totalKeys: this.results.length,
      workingKeys: workingKeys.length,
      failedKeys: failedKeys.length,
      averageLatency: Math.round(averageLatency),
      fastestKey,
      slowestKey,
      results: this.results
    };
  }

  /**
   * 📄 Gera relatório detalhado
   */
  public generateReport(summary: TestSummary): string {
    const report = [];
    
    report.push('='.repeat(80));
    report.push('🔑 RELATÓRIO DE TESTE DE CHAVES GEMINI - AMANDA BOT V3.2');
    report.push('='.repeat(80));
    report.push('');
    
    // Resumo geral
    report.push('📊 RESUMO GERAL:');
    report.push(`   Total de chaves testadas: ${summary.totalKeys}`);
    report.push(`   Chaves funcionando: ${summary.workingKeys} (${Math.round(summary.workingKeys/summary.totalKeys*100)}%)`);
    report.push(`   Chaves com falha: ${summary.failedKeys} (${Math.round(summary.failedKeys/summary.totalKeys*100)}%)`);
    report.push(`   Latência média: ${summary.averageLatency}ms`);
    report.push('');
    
    // Chave mais rápida
    if (summary.fastestKey) {
      report.push('⚡ CHAVE MAIS RÁPIDA:');
      report.push(`   Chave ${summary.fastestKey.keyIndex}: ${summary.fastestKey.latency}ms`);
      report.push('');
    }
    
    // Chave mais lenta
    if (summary.slowestKey) {
      report.push('🐌 CHAVE MAIS LENTA:');
      report.push(`   Chave ${summary.slowestKey.keyIndex}: ${summary.slowestKey.latency}ms`);
      report.push('');
    }
    
    // Detalhes por chave
    report.push('🔍 DETALHES POR CHAVE:');
    report.push('-'.repeat(80));
    
    for (const result of summary.results) {
      const statusIcon = result.status === 'success' ? '✅' : '❌';
      const statusText = {
        'success': 'FUNCIONANDO',
        'error': 'ERRO',
        'rate_limited': 'RATE LIMITED',
        'invalid': 'INVÁLIDA'
      }[result.status];
      
      report.push(`${statusIcon} Chave ${result.keyIndex}: ${statusText}`);
      report.push(`   Chave: ${result.key}`);
      report.push(`   Latência: ${result.latency}ms`);
      report.push(`   Timestamp: ${result.timestamp.toISOString()}`);
      
      if (result.error) {
        report.push(`   Erro: ${result.error}`);
      }
      
      if (result.response) {
        report.push(`   Resposta: ${result.response}`);
      }
      
      report.push('');
    }
    
    // Chaves problemáticas
    const problematicKeys = summary.results.filter(r => r.status !== 'success');
    if (problematicKeys.length > 0) {
      report.push('⚠️ CHAVES PROBLEMÁTICAS:');
      report.push('-'.repeat(40));
      
      for (const key of problematicKeys) {
        report.push(`❌ Chave ${key.keyIndex}: ${key.error || 'Erro desconhecido'}`);
      }
      report.push('');
    }
    
    // Recomendações
    report.push('💡 RECOMENDAÇÕES:');
    report.push('-'.repeat(40));
    
    if (summary.workingKeys < summary.totalKeys * 0.8) {
      report.push('⚠️  Menos de 80% das chaves estão funcionando. Considere:');
      report.push('   - Verificar configurações das chaves');
      report.push('   - Renovar chaves expiradas');
      report.push('   - Adicionar novas chaves');
    }
    
    if (summary.averageLatency > 2000) {
      report.push('⚠️  Latência média alta. Considere:');
      report.push('   - Otimizar configurações de timeout');
      report.push('   - Usar chaves mais rápidas');
      report.push('   - Implementar cache de respostas');
    }
    
    if (summary.workingKeys >= summary.totalKeys * 0.9) {
      report.push('✅ Sistema funcionando bem!');
      report.push('   - Boa taxa de sucesso');
      report.push('   - Sistema de fallback funcionando');
    }
    
    report.push('');
    report.push('='.repeat(80));
    report.push(`Relatório gerado em: ${new Date().toISOString()}`);
    report.push('='.repeat(80));
    
    return report.join('\n');
  }

  /**
   * 💾 Salva relatório em arquivo
   */
  public async saveReport(report: string): Promise<void> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `gemini-keys-test-report-${timestamp}.txt`;
    const filepath = path.join(process.cwd(), 'logs', filename);
    
    // Criar diretório logs se não existir
    const logsDir = path.dirname(filepath);
    if (!fs.existsSync(logsDir)) {
      fs.mkdirSync(logsDir, { recursive: true });
    }
    
    fs.writeFileSync(filepath, report, 'utf8');
    console.log(`\n📄 Relatório salvo em: ${filepath}`);
  }
}

/**
 * 🚀 Função principal
 */
async function main() {
  try {
    console.log('🔑 AMANDA BOT V3.2 - TESTE DE CHAVES GEMINI');
    console.log('='.repeat(50));
    
    const tester = new GeminiKeyTester();
    const summary = await tester.runTests();
    const report = tester.generateReport(summary);
    
    // Exibir relatório no console
    console.log('\n' + report);
    
    // Salvar relatório em arquivo
    await tester.saveReport(report);
    
    // Status de saída baseado nos resultados
    if (summary.workingKeys === 0) {
      console.log('\n❌ CRÍTICO: Nenhuma chave funcionando!');
      process.exit(1);
    } else if (summary.workingKeys < summary.totalKeys * 0.5) {
      console.log('\n⚠️  ATENÇÃO: Menos de 50% das chaves funcionando!');
      process.exit(2);
    } else {
      console.log('\n✅ Teste concluído com sucesso!');
      process.exit(0);
    }
    
  } catch (error) {
    console.error('\n❌ Erro durante o teste:', error);
    process.exit(1);
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  main();
}

export { GeminiKeyTester };
