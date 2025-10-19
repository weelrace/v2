/**
 * 🌐 SISTEMA DE ROTAÇÃO DE PROXIES E IPs
 * 
 * Sistema para evitar timeouts usando múltiplas requisições
 * com IPs diferentes e rotação de proxies.
 * 
 * @author Amanda Bot
 * @version 2.0
 * @created 2024
 */

import axios from 'axios';
import { HttpsProxyAgent } from 'https-proxy-agent';
import { SocksProxyAgent } from 'socks-proxy-agent';

export interface ProxyConfig {
  host: string;
  port: number;
  username?: string;
  password?: string;
  type: 'http' | 'https' | 'socks4' | 'socks5';
}

export interface RequestConfig {
  url: string;
  timeout: number;
  retries: number;
  useProxy: boolean;
  userAgent: string;
}

export class ProxyRotationSystem {
  private static proxies: ProxyConfig[] = [];
  private static currentProxyIndex = 0;
  private static userAgents: string[] = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:89.0) Gecko/20100101 Firefox/89.0',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:89.0) Gecko/20100101 Firefox/89.0'
  ];

  /**
   * 🔧 CONFIGURAR PROXIES
   */
  public static configureProxies(proxies: ProxyConfig[]): void {
    this.proxies = proxies;
    console.log(`🌐 [ProxyRotationSystem] ${proxies.length} proxies configurados`);
  }

  /**
   * 🌐 ADICIONAR PROXIES GRATUITOS
   */
  public static addFreeProxies(): void {
    const freeProxies: ProxyConfig[] = [
      // Proxies HTTP gratuitos (exemplos)
      { host: '8.8.8.8', port: 8080, type: 'http' },
      { host: '1.1.1.1', port: 8080, type: 'http' },
      { host: '9.9.9.9', port: 8080, type: 'http' },
      
      // Proxies SOCKS5 gratuitos
      { host: '127.0.0.1', port: 1080, type: 'socks5' },
      { host: '127.0.0.1', port: 1081, type: 'socks5' },
      
      // Proxies de tor (se disponível)
      { host: '127.0.0.1', port: 9050, type: 'socks5' },
      { host: '127.0.0.1', port: 9051, type: 'socks5' }
    ];

    this.proxies.push(...freeProxies);
    console.log(`🌐 [ProxyRotationSystem] ${freeProxies.length} proxies gratuitos adicionados`);
  }

  /**
   * 🔄 ROTACIONAR PROXY
   */
  public static getNextProxy(): ProxyConfig | null {
    if (this.proxies.length === 0) {
      return null;
    }

    const proxy = this.proxies[this.currentProxyIndex];
    this.currentProxyIndex = (this.currentProxyIndex + 1) % this.proxies.length;
    
    console.log(`🔄 [ProxyRotationSystem] Usando proxy: ${proxy.host}:${proxy.port}`);
    return proxy;
  }

  /**
   * 🎭 ROTACIONAR USER AGENT
   */
  public static getRandomUserAgent(): string {
    const randomIndex = Math.floor(Math.random() * this.userAgents.length);
    return this.userAgents[randomIndex];
  }

  /**
   * 🌐 FAZER REQUISIÇÃO COM PROXY
   */
  public static async makeRequestWithProxy(
    url: string, 
    config: Partial<RequestConfig> = {}
  ): Promise<any> {
    const requestConfig: RequestConfig = {
      url,
      timeout: 15000,
      retries: 3,
      useProxy: true,
      userAgent: this.getRandomUserAgent(),
      ...config
    };

    for (let attempt = 0; attempt < requestConfig.retries; attempt++) {
      try {
        console.log(`🌐 [ProxyRotationSystem] Tentativa ${attempt + 1}/${requestConfig.retries} para ${url}`);
        
        const proxy = this.getNextProxy();
        const userAgent = this.getRandomUserAgent();
        
        const axiosConfig: any = {
          timeout: requestConfig.timeout,
          headers: {
            'User-Agent': userAgent,
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8',
            'Accept-Encoding': 'gzip, deflate',
            'Connection': 'keep-alive',
            'Upgrade-Insecure-Requests': '1'
          }
        };

        // Configurar proxy se disponível
        if (proxy && requestConfig.useProxy) {
          const proxyUrl = this.buildProxyUrl(proxy);
          axiosConfig.httpsAgent = new HttpsProxyAgent(proxyUrl);
          axiosConfig.httpAgent = new HttpsProxyAgent(proxyUrl);
        }

        const response = await axios.get(url, axiosConfig);
        console.log(`✅ [ProxyRotationSystem] Sucesso com proxy: ${proxy?.host || 'direto'}`);
        return response.data;

      } catch (error) {
        console.log(`❌ [ProxyRotationSystem] Tentativa ${attempt + 1} falhou:`, (error as Error).message);
        
        if (attempt === requestConfig.retries - 1) {
          throw error;
        }
        
        // Aguardar antes da próxima tentativa
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }
  }

  /**
   * 🔗 CONSTRUIR URL DO PROXY
   */
  private static buildProxyUrl(proxy: ProxyConfig): string {
    let url = `${proxy.type}://`;
    
    if (proxy.username && proxy.password) {
      url += `${proxy.username}:${proxy.password}@`;
    }
    
    url += `${proxy.host}:${proxy.port}`;
    return url;
  }

  /**
   * 🌐 REQUISIÇÃO PARALELA COM MÚLTIPLOS IPs
   */
  public static async makeParallelRequests(
    url: string,
    numRequests: number = 3
  ): Promise<any> {
    console.log(`🌐 [ProxyRotationSystem] Fazendo ${numRequests} requisições paralelas para ${url}`);
    
    const requests = Array.from({ length: numRequests }, (_, i) => 
      this.makeRequestWithProxy(url, { 
        timeout: 10000,
        retries: 2 
      }).catch(error => ({ error, index: i }))
    );

    const results = await Promise.allSettled(requests);
    
    // Encontrar primeiro sucesso
    for (const result of results) {
      if (result.status === 'fulfilled' && !result.value.error) {
        console.log(`✅ [ProxyRotationSystem] Sucesso em requisição paralela`);
        return result.value;
      }
    }

    // Se todas falharam, tentar sem proxy
    console.log(`🔄 [ProxyRotationSystem] Todas as requisições paralelas falharam, tentando direto`);
    return await this.makeRequestWithProxy(url, { useProxy: false });
  }

  /**
   * 🎯 REQUISIÇÃO INTELIGENTE COM FALLBACK
   */
  public static async makeSmartRequest(url: string): Promise<any> {
    console.log(`🎯 [ProxyRotationSystem] Iniciando requisição inteligente para ${url}`);
    
    try {
      // 1. Tentar com proxy
      console.log(`🔄 [ProxyRotationSystem] Tentativa 1: Com proxy`);
      return await this.makeRequestWithProxy(url, { useProxy: true });
    } catch (proxyError) {
      console.log(`❌ [ProxyRotationSystem] Proxy falhou, tentando paralelo`);
      
      try {
        // 2. Tentar requisições paralelas
        console.log(`🔄 [ProxyRotationSystem] Tentativa 2: Requisições paralelas`);
        return await this.makeParallelRequests(url, 3);
      } catch (parallelError) {
        console.log(`❌ [ProxyRotationSystem] Paralelo falhou, tentando direto`);
        
        // 3. Tentar direto
        console.log(`🔄 [ProxyRotationSystem] Tentativa 3: Direto`);
        return await this.makeRequestWithProxy(url, { useProxy: false });
      }
    }
  }

  /**
   * 📊 ESTATÍSTICAS DO SISTEMA
   */
  public static getStats(): {
    totalProxies: number;
    currentProxyIndex: number;
    userAgentsCount: number;
  } {
    return {
      totalProxies: this.proxies.length,
      currentProxyIndex: this.currentProxyIndex,
      userAgentsCount: this.userAgents.length
    };
  }

  /**
   * 🧹 LIMPAR CONFIGURAÇÕES
   */
  public static clearConfig(): void {
    this.proxies = [];
    this.currentProxyIndex = 0;
    console.log(`🧹 [ProxyRotationSystem] Configurações limpas`);
  }
}
