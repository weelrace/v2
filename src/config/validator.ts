import Logger from '@/utils/Logger';

export class ConfigValidator {
  static validate(): void {
    const errors: string[] = [];
    const warnings: string[] = [];
    
    console.log('[CONFIG] Validando configurações do sistema...');
    
    // ✅ VALIDAÇÃO MELHORADA - VARIÁVEIS OBRIGATÓRIAS
    const required = [
      'MONGODB_URI',
      'GEMINI_API_KEY_1' // ✅ Pelo menos uma chave Gemini obrigatória
    ];
    
    for (const key of required) {
      if (!process.env[key]) {
        errors.push(`Variável de ambiente obrigatória não encontrada: ${key}`);
      }
    }
    
    // Validar formato da URI do MongoDB
    if (process.env.MONGODB_URI) {
      try {
        const url = new URL(process.env.MONGODB_URI);
        if (!['mongodb', 'mongodb+srv'].includes(url.protocol.replace(':', ''))) {
          errors.push('MONGODB_URI deve usar protocolo mongodb:// ou mongodb+srv://');
        }
        console.log('[CONFIG] ✅ MongoDB URI válida');
      } catch {
        errors.push('MONGODB_URI não é uma URL válida');
      }
    }
    
    // Validar chaves Gemini
    const geminiKeys = this.getGeminiApiKeys();
    if (geminiKeys.length === 0) {
      errors.push('Nenhuma chave de API do Gemini encontrada');
    } else {
      console.log(`[CONFIG] ✅ ${geminiKeys.length} chave(s) de IA encontrada(s)`);
      
      // Validar formato das chaves
      for (let i = 0; i < geminiKeys.length; i++) {
        const key = geminiKeys[i];
        if (!key || key.length < 20) {
          warnings.push(`Chave Gemini ${i + 1} parece inválida (muito curta)`);
        }
      }
    }
    
    // ✅ VALIDAÇÃO MELHORADA - CONFIGURAÇÕES NUMÉRICAS
    const numericConfigs = [
      { key: 'GEMINI_MAX_RETRIES', min: 1, max: 10, default: 3 },
      { key: 'NODE_OPTIONS', min: 0, max: 0, default: 0 }, // ✅ Validar Node options
      { key: 'MAX_OLD_SPACE_SIZE', min: 512, max: 8192, default: 2048 }, // ✅ Validar heap size
      { key: 'RATE_LIMIT_MAX_REQUESTS', min: 5, max: 100, default: 10 }, // ✅ Validar rate limit
      { key: 'CACHE_TTL', min: 300, max: 86400, default: 3600 }, // ✅ Validar cache TTL
      { key: 'GEMINI_RETRY_DELAY', min: 100, max: 10000, default: 1000 },
      { key: 'GEMINI_TIMEOUT', min: 5000, max: 120000, default: 30000 },
      { key: 'WHATSAPP_MAX_RECONNECT_ATTEMPTS', min: 1, max: 50, default: 10 },
      { key: 'WHATSAPP_RETRY_DELAY', min: 1000, max: 60000, default: 5000 },
      { key: 'RATE_LIMIT_WINDOW', min: 10000, max: 300000, default: 60000 },
      { key: 'RATE_LIMIT_MAX_REQUESTS', min: 1, max: 100, default: 15 }
    ];
    
    for (const config of numericConfigs) {
      const value = parseInt(process.env[config.key] || config.default.toString());
      if (isNaN(value) || value < config.min || value > config.max) {
        warnings.push(`${config.key} deve ser um número entre ${config.min} e ${config.max} (atual: ${process.env[config.key] || 'não definido'})`);
      } else {
        console.log(`[CONFIG] ✅ ${config.key}: ${value}`);
      }
    }
    
    // Validar configurações de path
    const pathConfigs = [
      { key: 'LOCK_FILE_PATH', default: 'bot.lock' },
      { key: 'LOG_FILE_PATH', default: 'logs/bot.log' }
    ];
    
    for (const config of pathConfigs) {
      const path = process.env[config.key] || config.default;
      console.log(`[CONFIG] ✅ ${config.key}: ${path}`);
    }
    
    // Validar configuração do owner
    if (process.env.BOT_OWNER) {
      const owner = process.env.BOT_OWNER;
      if (!/^\d{10,15}$/.test(owner)) {
        warnings.push('BOT_OWNER deve conter apenas números (10-15 dígitos)');
      } else {
        console.log(`[CONFIG] ✅ BOT_OWNER: ${owner.slice(0, 4)}***${owner.slice(-4)}`);
      }
    } else {
      warnings.push('BOT_OWNER não definido - algumas funcionalidades administrativas podem não funcionar');
    }
    
    // Validar ambiente
    const nodeEnv = process.env.NODE_ENV || 'development';
    const validEnvs = ['development', 'production', 'test'];
    if (!validEnvs.includes(nodeEnv)) {
      warnings.push(`NODE_ENV deve ser um de: ${validEnvs.join(', ')} (atual: ${nodeEnv})`);
    } else {
      console.log(`[CONFIG] ✅ NODE_ENV: ${nodeEnv}`);
    }
    
    // Validar configurações opcionais mas recomendadas
    const optional = [
      'WEBHOOK_URL',
      'ALERT_WEBHOOK_URL'
    ];
    
    for (const key of optional) {
      if (!process.env[key]) {
        console.log(`[CONFIG] ⚠️  ${key} não configurado (opcional)`);
      } else {
        console.log(`[CONFIG] ✅ ${key} configurado`);
      }
    }
    
    // Exibir resumo
    console.log('\n[CONFIG] 📊 RESUMO DA VALIDAÇÃO:');
    console.log(`[CONFIG] ✅ Configurações válidas: ${this.countValidConfigs()}`);
    console.log(`[CONFIG] ⚠️  Avisos: ${warnings.length}`);
    console.log(`[CONFIG] ❌ Erros: ${errors.length}`);
    
    // Exibir avisos
    if (warnings.length > 0) {
      console.log('\n[CONFIG] ⚠️  AVISOS:');
      warnings.forEach(warning => console.log(`[CONFIG] ⚠️  ${warning}`));
    }
    
    // Exibir erros e falhar se houver
    if (errors.length > 0) {
      console.log('\n[CONFIG] ❌ ERROS CRÍTICOS:');
      errors.forEach(error => console.log(`[CONFIG] ❌ ${error}`));
      throw new Error(`Erros de configuração encontrados:\n${errors.join('\n')}`);
    }
    
    console.log('[CONFIG] ✅ Validação concluída com sucesso!\n');
  }
  
  private static getGeminiApiKeys(): string[] {
    const keys: string[] = [];
    let i = 1;
    while (process.env[`GEMINI_API_KEY_${i}`]) {
      keys.push(process.env[`GEMINI_API_KEY_${i}`] as string);
      i++;
    }
    if (keys.length === 0 && process.env.GEMINI_API_KEY) {
      keys.push(process.env.GEMINI_API_KEY);
    }
    return keys.filter(key => key && key.trim().length > 0);
  }
  
  private static countValidConfigs(): number {
    let count = 0;
    
    // Contar configurações obrigatórias
    const required = ['MONGODB_URI'];
    count += required.filter(key => process.env[key]).length;
    
    // Contar chaves Gemini como configuração válida
    const geminiKeys = this.getGeminiApiKeys();
    if (geminiKeys.length > 0) {
      count += 1; // Contar como uma configuração válida
    }
    
    // Contar configurações numéricas válidas
    const numericConfigs = [
      'GEMINI_MAX_RETRIES', 'GEMINI_RETRY_DELAY', 'GEMINI_TIMEOUT',
      'WHATSAPP_MAX_RECONNECT_ATTEMPTS', 'WHATSAPP_RETRY_DELAY',
      'RATE_LIMIT_WINDOW', 'RATE_LIMIT_MAX_REQUESTS'
    ];
    count += numericConfigs.filter(key => {
      const value = parseInt(process.env[key] || '0');
      return !isNaN(value) && value > 0;
    }).length;
    
    // Contar configurações opcionais presentes
    const optional = ['BOT_OWNER', 'NODE_ENV', 'WEBHOOK_URL'];
    count += optional.filter(key => process.env[key]).length;
    
    return count;
  }
  
  // NOVO: Método para validar configurações em runtime
  static validateRuntime(): { isValid: boolean; errors: string[]; warnings: string[] } {
    const errors: string[] = [];
    const warnings: string[] = [];
    
    try {
      // Verificar se as chaves do Gemini ainda são válidas
      const geminiKeys = this.getGeminiApiKeys();
      if (geminiKeys.length === 0) {
        errors.push('Nenhuma chave do Gemini disponível');
      }
      
      // Verificar se a conexão com MongoDB está ativa
      // (isso seria implementado com uma verificação real do mongoose)
      
      // Verificar uso de memória
      const memoryUsage = process.memoryUsage();
      const memoryUsageMB = memoryUsage.heapUsed / 1024 / 1024;
      if (memoryUsageMB > 500) {
        warnings.push(`Alto uso de memória: ${memoryUsageMB.toFixed(2)}MB`);
      }
      
      // Verificar uptime
      const uptimeHours = process.uptime() / 3600;
      if (uptimeHours > 24) {
        console.log(`[CONFIG] Bot rodando há ${uptimeHours.toFixed(1)} horas`);
      }
      
      return {
        isValid: errors.length === 0,
        errors,
        warnings
      };
    } catch (error) {
      return {
        isValid: false,
        errors: [`Erro na validação runtime: ${error}`],
        warnings: []
      };
    }
  }
} 
