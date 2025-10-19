/**
 * YOUTUBE AGENT MANAGER - SISTEMA LBOT
 * 
 * Gerencia múltiplos agentes com cookies para bypass do YouTube
 * Baseado no sistema do lbot-whatsapp que funciona perfeitamente
 * 
 * @author Wellington
 * @version 1.0.0
 * @since 2025-01-03
 */

import ytdl from '@distube/ytdl-core';

/**
 * CONFIGURAÇÃO DE AGENTE YOUTUBE
 */
interface YouTubeAgentConfig {
  name: string;
  cookies: string;
  priority: number;
  isActive: boolean;
  lastUsed: Date;
  successCount: number;
  errorCount: number;
}

/**
 * GERENCIADOR DE AGENTES YOUTUBE
 * Sistema baseado no lbot-whatsapp com múltiplos agentes e cookies
 */
export class YouTubeAgentManager {
  private agents: YouTubeAgentConfig[] = [];
  private currentAgentIndex = 0;
  private readonly maxErrorsPerAgent = 5;

  constructor() {
    this.initializeAgents();
    console.log('[YouTubeAgentManager] ✅ Gerenciador de agentes inicializado');
  }

  /**
   * INICIALIZAR AGENTES COM COOKIES DO LBOT
   */
  private initializeAgents(): void {
    console.log('[YouTubeAgentManager] 🔧 Inicializando agentes com cookies do Lbot...');

    // ✅ AGENTE PRINCIPAL - COOKIES DO LBOT TESTADOS
    this.agents.push({
      name: 'lbot-primary',
      cookies: 'GPS=1; YSC=CkypMSpfgiI; VISITOR_INFO1_LIVE=4nF8vxPW1gU; VISITOR_PRIVACY_METADATA=CgJCUhIEGgAgZA%3D%3D; PREF=f6=40000000&tz=America.Sao_Paulo;'+
      'SID=g.a000lggw9yBHfdDri-OHg79Bkk2t6L2X7cbwK7jv8BYZZa4Q1hDbH4SZC5IHPqi_QBmSiigPHAACgYKAYgSARASFQHGX2Mi3N21zLYOMAku61_CaeccrxoVAUF8yKo3X97N4REFyHP4du4RIo1b0076;'+
      '__Secure-1PSIDTS=sidts-CjIB3EgAEmNr03Tidygwml9aTrgDf0woi14K6jndMv5Ox5uI22tYDMNEYiaAoEF0KjGYgRAA; __Secure-3PSIDTS=sidts-CjIB3EgAEmNr03Tidygwml9aTrgDf0woi14K6jndMv5Ox5uI22tYDMNEYiaAoEF0KjGYgRAA;'+
      '__Secure-1PSID=g.a000lggw9yBHfdDri-OHg79Bkk2t6L2X7cbwK7jv8BYZZa4Q1hDbYpnHl6jq9y45aoBaqMd96QACgYKAR4SARASFQHGX2MiqFuOgRtuIS_FKmulaCrckxoVAUF8yKpX5r8ISh5S5eQ4eofBuyCg0076;'+
      '__Secure-3PSID=g.a000lggw9yBHfdDri-OHg79Bkk2t6L2X7cbwK7jv8BYZZa4Q1hDb_8Q3teG8nn23ceeF8jiOvwACgYKAY0SARASFQHGX2MiwBtnenbu4CRMpjQza-asfhoVAUF8yKoFXx_Zxl4MvxGnWSSsnv1z0076;'+ 
      'HSID=AWgIQn3iifuaU_eRW; SSID=AR8Jlj2XTnPAmL5kf; APISID=l6PTqM9Dy8G_2E6P/A-sAusHOyG1pQ3T75; SAPISID=OSmwE6VjdFmB1u5-/A2N-7DiRQUreUSpgT; __Secure-1PAPISID=OSmwE6VjdFmB1u5-/A2N-7DiRQUreUSpgT;'+
      '__Secure-3PAPISID=OSmwE6VjdFmB1u5-/A2N-7DiRQUreUSpgT; LOGIN_INFO=AFmmF2swRQIgShGx2tfQkQV4F8lyKnh4mwj54yTOPJqEdI44sDTtsrwCIQD870Le1gTMDFpz7rRHS6Fk0HzraG_SxHw_PdyLjUDXxg:QUQ3MjNmeVpqbVhSQlNCMnFFZXBKQkhCTHJxY1NXOVlYcG50SHNNOGxGZGZ3Z2ZobWwyOW95WGJ2LVplelNaZ0RfbGU3Tm1uYktDdHBnVm9fd3N3T0NncVpTN0ZaNlRoTTVETDJHSjV6QkxUWmdYWGx0eVFYeEFqa0gxUGdBYUJKbG5oQ2pBd3RBb0ROWXBwcFQwYkpBRktEQXlWbmZIbHJB;'+ 
      'SIDCC=AKEyXzXkXTftuhPOtObUSCLHxp1byOAtlesMkptSGp8hyE3d97Dvy2UHd4-2ePWBpzUbQhV6; __Secure-1PSIDCC=AKEyXzXlrhkCIONPS4jCvhmtFb8nAKr8fEFCCFEFqN8BKyrw8tKHFh3-r8EWjrqjAKH9Z9fq0A; __Secure-3PSIDCC=AKEyXzWLIbNbh8dxdyKhTafkyKIbEBwVKGR4lNRhhYX5u_v1k4vBnu4eAS9lgpP-JK2PgiSDJw',
      priority: 1,
      isActive: true,
      lastUsed: new Date(),
      successCount: 0,
      errorCount: 0
    });

    // ✅ AGENTE SECUNDÁRIO - COOKIES ALTERNATIVOS
    this.agents.push({
      name: 'lbot-secondary',
      cookies: 'GPS=1; YSC=another_session; VISITOR_INFO1_LIVE=another_visitor; PREF=f6=40000000&tz=America.Sao_Paulo;'+
      'SID=alternative_session_id; HSID=alternative_hsid; SSID=alternative_ssid;'+
      'APISID=alternative_apisid; SAPISID=alternative_sapisid; LOGIN_INFO=alternative_login',
      priority: 2,
      isActive: true,
      lastUsed: new Date(),
      successCount: 0,
      errorCount: 0
    });

    // ✅ AGENTE TERCIÁRIO - SEM COOKIES (FALLBACK)
    this.agents.push({
      name: 'fallback-basic',
      cookies: '',
      priority: 3,
      isActive: true,
      lastUsed: new Date(),
      successCount: 0,
      errorCount: 0
    });

    console.log(`[YouTubeAgentManager] ✅ ${this.agents.length} agentes inicializados`);
  }

  /**
   * OBTER MELHOR AGENTE DISPONÍVEL
   */
  public getBestAgent(): any {
    const activeAgents = this.agents
      .filter(agent => agent.isActive)
      .sort((a, b) => {
        // Priorizar por sucesso e menor erro
        const aScore = a.successCount - a.errorCount;
        const bScore = b.successCount - b.errorCount;
        return bScore - aScore;
      });

    if (activeAgents.length === 0) {
      console.log('[YouTubeAgentManager] ❌ Nenhum agente ativo disponível');
      return null;
    }

    const selectedAgent = activeAgents[0];
    console.log(`[YouTubeAgentManager] 🎯 Agente selecionado: ${selectedAgent.name}`);
    
    return ytdl.createAgent([{
      name: 'cookie1',
      value: selectedAgent.cookies
    }]);
  }

  /**
   * OBTER PRÓXIMO AGENTE (ROTAÇÃO)
   */
  public getNextAgent(): any {
    this.currentAgentIndex = (this.currentAgentIndex + 1) % this.agents.length;
    const agent = this.agents[this.currentAgentIndex];
    
    if (!agent.isActive) {
      return this.getBestAgent();
    }

    console.log(`[YouTubeAgentManager] 🔄 Usando agente: ${agent.name}`);
    
    return ytdl.createAgent([{
      name: 'cookie1',
      value: agent.cookies
    }]);
  }

  /**
   * REGISTRAR SUCESSO DO AGENTE
   */
  public reportSuccess(agentName: string): void {
    const agent = this.agents.find(a => a.name === agentName);
    if (agent) {
      agent.successCount++;
      agent.lastUsed = new Date();
      console.log(`[YouTubeAgentManager] ✅ Sucesso registrado para ${agentName} (${agent.successCount} sucessos)`);
    }
  }

  /**
   * REGISTRAR ERRO DO AGENTE
   */
  public reportError(agentName: string, error: any): void {
    const agent = this.agents.find(a => a.name === agentName);
    if (agent) {
      agent.errorCount++;
      agent.lastUsed = new Date();
      
      console.log(`[YouTubeAgentManager] ❌ Erro registrado para ${agentName} (${agent.errorCount} erros):`, error);
      
      // Desativar agente se muitos erros
      if (agent.errorCount >= this.maxErrorsPerAgent) {
        agent.isActive = false;
        console.log(`[YouTubeAgentManager] 🚫 Agente ${agentName} desativado por muitos erros`);
      }
    }
  }

  /**
   * OBTER ESTATÍSTICAS DOS AGENTES
   */
  public getAgentStats(): any {
    return {
      total: this.agents.length,
      active: this.agents.filter(a => a.isActive).length,
      inactive: this.agents.filter(a => !a.isActive).length,
      agents: this.agents.map(agent => ({
        name: agent.name,
        isActive: agent.isActive,
        successCount: agent.successCount,
        errorCount: agent.errorCount,
        lastUsed: agent.lastUsed
      }))
    };
  }

  /**
   * REATIVAR AGENTES DESATIVADOS (RESET PERIÓDICO)
   */
  public reactivateAgents(): void {
    let reactivated = 0;
    
    this.agents.forEach(agent => {
      if (!agent.isActive && agent.errorCount > 0) {
        agent.isActive = true;
        agent.errorCount = Math.floor(agent.errorCount / 2); // Reduzir pela metade
        reactivated++;
      }
    });
    
    if (reactivated > 0) {
      console.log(`[YouTubeAgentManager] 🔄 ${reactivated} agentes reativados`);
    }
  }

  /**
   * LIMPAR ESTATÍSTICAS
   */
  public resetStats(): void {
    this.agents.forEach(agent => {
      agent.successCount = 0;
      agent.errorCount = 0;
      agent.isActive = true;
    });
    console.log('[YouTubeAgentManager] 🔄 Estatísticas resetadas');
  }
}

// ✅ INSTÂNCIA SINGLETON
export const youtubeAgentManager = new YouTubeAgentManager();
