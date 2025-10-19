/**
 * 🌐 CONFIGURAÇÃO DE PROXY PARA DOWNLOADS
 * 
 * Sistema de proxy para resolver erro 403 do YouTube
 * Suporta Bright Data e outros proxies HTTP/HTTPS
 */

import dotenv from 'dotenv';

dotenv.config();

export interface ProxyConfiguration {
  url: string;
  key?: string;
  enabled: boolean;
  timeout: number;
  maxRetries: number;
}

export class ProxyConfig {
  private static instance: ProxyConfig;
  
  private config: ProxyConfiguration;

  private constructor() {
    this.config = {
      url: process.env.PROXY_URL || '',
      key: process.env.PROXY_KEY || '',
      enabled: process.env.ENABLE_PROXY === 'true',
      timeout: parseInt(process.env.DOWNLOAD_TIMEOUT || '60000'),
      maxRetries: 3
    };

    // Log seguro (sem mostrar credenciais completas)
    if (this.config.enabled && this.config.url) {
      const safeUrl = this.maskProxyUrl(this.config.url);
      console.log(`✅ [ProxyConfig] Proxy configurado: ${safeUrl}`);
    } else {
      console.log('⚠️ [ProxyConfig] Proxy desabilitado ou não configurado');
    }
  }

  public static getInstance(): ProxyConfig {
    if (!ProxyConfig.instance) {
      ProxyConfig.instance = new ProxyConfig();
    }
    return ProxyConfig.instance;
  }

  /**
   * 🔒 Mascara a URL do proxy para logs seguros
   */
  private maskProxyUrl(url: string): string {
    try {
      const urlObj = new URL(url);
      if (urlObj.username) {
        return `${urlObj.protocol}//${urlObj.username}:***@${urlObj.host}`;
      }
      return url;
    } catch {
      return 'proxy://***';
    }
  }

  /**
   * 🌐 Obtém a URL do proxy
   */
  public getProxyUrl(): string | null {
    return this.config.enabled ? this.config.url : null;
  }

  /**
   * 🔑 Obtém a chave do proxy
   */
  public getProxyKey(): string | null {
    return this.config.key || null;
  }

  /**
   * ✅ Verifica se o proxy está habilitado
   */
  public isEnabled(): boolean {
    return this.config.enabled && !!this.config.url;
  }

  /**
   * ⏱️ Obtém o timeout configurado
   */
  public getTimeout(): number {
    return this.config.timeout;
  }

  /**
   * 🔄 Obtém o número máximo de retries
   */
  public getMaxRetries(): number {
    return this.config.maxRetries;
  }

  /**
   * 📊 Obtém todas as configurações (para debug)
   */
  public getConfig(): Omit<ProxyConfiguration, 'key'> & { key: string } {
    return {
      url: this.maskProxyUrl(this.config.url),
      key: this.config.key ? '***' : '',
      enabled: this.config.enabled,
      timeout: this.config.timeout,
      maxRetries: this.config.maxRetries
    };
  }

  /**
   * 🧪 Testa a conexão com o proxy
   */
  public async testConnection(): Promise<{ success: boolean; message: string; ip?: string }> {
    if (!this.isEnabled()) {
      return { success: false, message: 'Proxy não está habilitado' };
    }

    try {
      // ⚠️ Desabilitar verificação SSL para Bright Data
      process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
      
      const axios = (await import('axios')).default;
      const { HttpsProxyAgent } = await import('https-proxy-agent');

      const testUrl = 'https://geo.brdtest.com/welcome.txt?product=dc&method=native';
      
      console.log('🧪 [ProxyConfig] Testando conexão do proxy...');

      const response = await axios.get(testUrl, {
        httpsAgent: new HttpsProxyAgent(this.config.url),
        timeout: this.config.timeout,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });

      const data = typeof response.data === 'string' ? response.data : JSON.stringify(response.data);
      console.log('✅ [ProxyConfig] Teste de proxy bem-sucedido!');
      console.log(`📍 [ProxyConfig] Resposta: ${data.substring(0, 100)}...`);

      return {
        success: true,
        message: 'Proxy funcionando corretamente',
        ip: data
      };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      console.error('❌ [ProxyConfig] Teste de proxy falhou:', errorMsg);
      return {
        success: false,
        message: `Erro ao testar proxy: ${errorMsg}`
      };
    }
  }
}

// Exportar instância singleton
export const proxyConfig = ProxyConfig.getInstance();
