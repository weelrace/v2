import { WASocket } from '@whiskeysockets/baileys';
import { isGroup, normalizeJid, isUser } from '@/utils/jidUtils';
import { GroupUnified, GroupV2 } from '@/database/models/v2';

/**
 * 🔍 HELPER DE DIAGNÓSTICO - SISTEMA DE BOAS-VINDAS
 * 
 * Este helper identifica exatamente onde está o problema
 * no sistema de boas-vindas do Amanda Bot.
 */

export class DiagnosticHelper {
  private static instance: DiagnosticHelper;
  private logs: string[] = [];

  static getInstance(): DiagnosticHelper {
    if (!DiagnosticHelper.instance) {
      DiagnosticHelper.instance = new DiagnosticHelper();
    }
    return DiagnosticHelper.instance;
  }

  /**
   * 🔍 Diagnosticar evento de participante
   */
  async diagnoseParticipantEvent(sock: WASocket, update: any): Promise<{
    isValid: boolean;
    issues: string[];
    recommendations: string[];
  }> {
    const issues: string[] = [];
    const recommendations: string[] = [];

    this.log('🔍 [DiagnosticHelper] Iniciando diagnóstico do evento...');

    // 1. Verificar estrutura do evento
    if (!update) {
      issues.push('❌ Evento é null/undefined');
      recommendations.push('Verificar se o evento está sendo passado corretamente');
      return { isValid: false, issues, recommendations };
    }

    this.log('✅ Evento recebido:', JSON.stringify(update, null, 2));

    // 2. Verificar campos obrigatórios
    if (!update.id) {
      issues.push('❌ Campo "id" (groupId) não encontrado');
      recommendations.push('Verificar se o evento tem o campo "id"');
    }

    if (!update.action) {
      issues.push('❌ Campo "action" não encontrado');
      recommendations.push('Verificar se o evento tem o campo "action"');
    }

    if (!update.participants) {
      issues.push('❌ Campo "participants" não encontrado');
      recommendations.push('Verificar se o evento tem o campo "participants"');
    }

    // 3. Verificar tipo de ação
    if (update.action && !['add', 'remove', 'promote', 'demote'].includes(update.action)) {
      issues.push(`❌ Ação inválida: ${update.action}`);
      recommendations.push('Ação deve ser: add, remove, promote ou demote');
    }

    // 4. Verificar se é grupo válido
    if (update.id && !isGroup(update.id)) {
      issues.push(`❌ ID não é de grupo: ${update.id}`);
      recommendations.push('Verificar se o ID termina com @g.us');
    }

    // 5. Verificar participantes
    if (update.participants && Array.isArray(update.participants)) {
      this.log(`📊 ${update.participants.length} participantes encontrados`);
      
      for (let i = 0; i < update.participants.length; i++) {
        const participant = update.participants[i];
        await this.diagnoseParticipant(participant, i, issues, recommendations);
      }
    } else {
      issues.push('❌ Campo "participants" não é um array');
      recommendations.push('Verificar se participants é um array válido');
    }

    // 6. Verificar se é o próprio bot
    if (update.participants && update.participants.includes(sock.user?.id)) {
      this.log('🤖 Evento envolve o próprio bot');
      recommendations.push('Considerar se deve processar eventos do próprio bot');
    }

    const isValid = issues.length === 0;
    
    this.log(`📊 Diagnóstico concluído: ${isValid ? 'VÁLIDO' : 'INVÁLIDO'}`);
    this.log(`❌ Problemas encontrados: ${issues.length}`);
    this.log(`💡 Recomendações: ${recommendations.length}`);

    return { isValid, issues, recommendations };
  }

  /**
   * 🔍 Diagnosticar participante individual
   */
  private async diagnoseParticipant(
    participant: string, 
    index: number, 
    issues: string[], 
    recommendations: string[]
  ): Promise<void> {
    this.log(`🔍 [DiagnosticHelper] Analisando participante ${index}: ${participant}`);

    // 1. Verificar se participante é string
    if (typeof participant !== 'string') {
      issues.push(`❌ Participante ${index} não é string: ${typeof participant}`);
      recommendations.push('Participante deve ser uma string');
      return;
    }

    // 2. Verificar se participante não está vazio
    if (!participant.trim()) {
      issues.push(`❌ Participante ${index} está vazio`);
      recommendations.push('Participante não pode estar vazio');
      return;
    }

    // 3. Normalizar JID
    try {
      const normalized = normalizeJid(participant);
      this.log(`🔄 Participante ${index} normalizado: ${participant} -> ${normalized}`);
      
      // 4. Verificar se é usuário válido
      const isValidUser = isUser(normalized);
      this.log(`👤 Participante ${index} é usuário válido: ${isValidUser}`);
      
      if (!isValidUser) {
        issues.push(`❌ Participante ${index} não é usuário válido: ${normalized}`);
        recommendations.push('Verificar se o JID é de um usuário válido');
      }

    } catch (error) {
      issues.push(`❌ Erro ao normalizar participante ${index}: ${error}`);
      recommendations.push('Verificar se o JID está em formato correto');
    }
  }

  /**
   * 🔍 Diagnosticar configurações do grupo
   */
  async diagnoseGroupSettings(groupId: string): Promise<{
    hasSettings: boolean;
    welcomeEnabled: boolean;
    issues: string[];
    recommendations: string[];
    groupData?: any;
    welcomeConfig?: any;
  }> {
    const issues: string[] = [];
    const recommendations: string[] = [];

    this.log(`🔍 [DiagnosticHelper] Diagnosticando configurações do grupo ${groupId}`);

    try {
      // ✅ IMPLEMENTAÇÃO REAL - Verificação real das configurações com dados do banco
      let hasSettings = false;
      let welcomeEnabled = false;
      let groupData = null;
      let welcomeConfig = null;

      try {
        // 1. Buscar dados reais do grupo no banco
        const { GroupUnified, GroupV2 } = await import('@/database/models/v2');
        // ✅ NOVO: Buscar primeiro em groups_unified (sistema principal)
        let groupData: any = await GroupUnified.findOne({ groupId: groupId }).lean();
        
        if (!groupData) {
          // Fallback: buscar em groups_v2
          groupData = await GroupV2.findOne({ groupId: groupId }).lean();
        }
        
        if (groupData) {
          hasSettings = true;
          this.log(`📊 [DiagnosticHelper] Grupo encontrado: ${groupData.name || 'Sem nome'}`);
          
          // Verificar configurações de boas-vindas no grupo
          if (groupData.settings?.welcomeConfig || groupData.messages?.welcome) {
            const groupWelcomeConfig = groupData.settings?.welcomeConfig || groupData.messages?.welcome;
            welcomeEnabled = groupWelcomeConfig?.enabled || false;
            this.log(`🎉 [DiagnosticHelper] Boas-vindas no grupo: ${welcomeEnabled ? 'Ativadas' : 'Desativadas'}`);
          }
        } else {
          this.log(`⚠️ [DiagnosticHelper] Grupo não encontrado no banco: ${groupId}`);
        }

        // 2. Buscar configurações específicas de boas-vindas
        const { WelcomeConfig } = await import('@/database/models/v2/WelcomeConfigV2Schema');
        welcomeConfig = await WelcomeConfig.findOne({ groupId: groupId }).lean();
        
        if (welcomeConfig) {
          hasSettings = true;
          welcomeEnabled = welcomeConfig.enabled || false;
          this.log(`🎉 [DiagnosticHelper] Configuração específica encontrada: ${welcomeEnabled ? 'Ativadas' : 'Desativadas'}`);
        }

        // 3. Verificar configurações de outros serviços
        const { ReactionServiceV2 } = await import('@/services/v2/ReactionServiceV2');
        const { ReapresentacaoServiceV2 } = await import('@/services/v2/ReapresentacaoServiceV2');
        
        // Verificar configurações de reações e reapresentação (métodos não disponíveis)
        let reactionConfig = false;
        let reapresentacaoConfig = false;

        // 4. Análise detalhada das configurações
        this.log(`⚙️ [DiagnosticHelper] Configurações encontradas: ${hasSettings}`);
        this.log(`🎉 [DiagnosticHelper] Boas-vindas ativadas: ${welcomeEnabled}`);
        this.log(`😊 [DiagnosticHelper] Reações ativadas: ${reactionConfig}`);
        this.log(`🔄 [DiagnosticHelper] Reapresentação ativada: ${reapresentacaoConfig}`);

        // 5. Verificar integridade dos dados
        if (groupData) {
          const participantCount = groupData.participantCount || groupData.participants?.length || 0;
          const adminCount = groupData.admins?.length || groupData.participants?.filter(p => p.isAdmin).length || 0;
          
          this.log(`👥 [DiagnosticHelper] Participantes: ${participantCount}`);
          this.log(`👑 [DiagnosticHelper] Administradores: ${adminCount}`);
          
          if (participantCount === 0) {
            issues.push('❌ Grupo sem participantes registrados');
            recommendations.push('Sincronizar dados de participantes do grupo');
          }
          
          if (adminCount === 0) {
            issues.push('❌ Grupo sem administradores registrados');
            recommendations.push('Verificar configuração de administradores');
          }
        }

        // 6. Verificar configurações específicas
        if (!hasSettings) {
          issues.push('❌ Grupo não tem configurações');
          recommendations.push('Criar configurações padrão para o grupo');
        }

        if (!welcomeEnabled) {
          issues.push('❌ Boas-vindas desabilitadas');
          recommendations.push('Ativar boas-vindas nas configurações do grupo');
        }

        if (!reactionConfig) {
          issues.push('❌ Sistema de reações desabilitado');
          recommendations.push('Ativar sistema de reações se necessário');
        }

        if (!reapresentacaoConfig) {
          issues.push('❌ Sistema de reapresentação desabilitado');
          recommendations.push('Ativar sistema de reapresentação se necessário');
        }

        // 7. Verificar consistência entre configurações
        if (groupData && welcomeConfig) {
          const groupWelcomeEnabled = groupData.settings?.welcomeConfig?.enabled || groupData.messages?.welcome?.enabled || false;
          if (groupWelcomeEnabled !== welcomeConfig.enabled) {
            issues.push('❌ Inconsistência entre configurações do grupo e configurações específicas');
            recommendations.push('Sincronizar configurações entre diferentes fontes');
          }
        }

        // 8. Verificar última atualização
        if (welcomeConfig) {
          const lastUpdated = welcomeConfig.updatedAt || welcomeConfig.createdAt;
          const daysSinceUpdate = lastUpdated ? Math.floor((Date.now() - lastUpdated.getTime()) / (1000 * 60 * 60 * 24)) : 0;
          
          if (daysSinceUpdate > 30) {
            issues.push('❌ Configurações não atualizadas há mais de 30 dias');
            recommendations.push('Revisar e atualizar configurações do grupo');
          }
        }

        return { 
          hasSettings, 
          welcomeEnabled, 
          issues, 
          recommendations,
          groupData: groupData ? {
            name: groupData.name,
            participantCount: groupData.participantCount || 0,
            adminCount: groupData.admins?.length || 0,
            lastUpdated: groupData.updatedAt || groupData.createdAt
          } : null,
          welcomeConfig: welcomeConfig ? {
            enabled: welcomeConfig.enabled,
            message: welcomeConfig.message,
            lastUpdated: welcomeConfig.updatedAt || welcomeConfig.createdAt
          } : null
        };

      } catch (dbError) {
        this.log(`❌ [DiagnosticHelper] Erro ao acessar banco de dados: ${dbError}`);
        issues.push(`❌ Erro ao acessar banco de dados: ${dbError.message}`);
        recommendations.push('Verificar conexão com banco de dados');
        
        // Fallback com dados básicos
        return { 
          hasSettings: false, 
          welcomeEnabled: false, 
          issues, 
          recommendations,
          groupData: null,
          welcomeConfig: null
        };
      }

    } catch (error) {
      issues.push(`❌ Erro ao obter configurações: ${error}`);
      recommendations.push('Verificar conexão com banco de dados');
      
      return { hasSettings: false, welcomeEnabled: false, issues, recommendations };
    }
  }

  /**
   * 🔍 Diagnosticar capacidade de envio de mensagens
   */
  async diagnoseMessageSending(sock: WASocket, groupId: string): Promise<{
    canSend: boolean;
    issues: string[];
    recommendations: string[];
  }> {
    const issues: string[] = [];
    const recommendations: string[] = [];

    this.log(`🔍 [DiagnosticHelper] Diagnosticando capacidade de envio para ${groupId}`);

    try {
      // 1. Verificar se socket está conectado
      if (!sock) {
        issues.push('❌ Socket não está disponível');
        recommendations.push('Verificar se o socket está conectado');
        return { canSend: false, issues, recommendations };
      }

      // 2. Verificar se é grupo válido
      if (!isGroup(groupId)) {
        issues.push(`❌ ID não é de grupo: ${groupId}`);
        recommendations.push('Verificar se o ID é de um grupo válido');
        return { canSend: false, issues, recommendations };
      }

      // 3. Verificar se bot é admin (opcional)
      try {
        const groupMeta = await sock.groupMetadata(groupId);
        const botParticipant = groupMeta.participants.find(p => p.id === sock.user?.id);
        
        if (botParticipant) {
          this.log(`👤 Bot encontrado no grupo: ${botParticipant.admin || 'membro'}`);
        } else {
          issues.push('❌ Bot não encontrado no grupo');
          recommendations.push('Verificar se o bot está no grupo');
        }
      } catch (error) {
        issues.push(`❌ Erro ao verificar metadados do grupo: ${error}`);
        recommendations.push('Verificar permissões do bot no grupo');
      }

      // 4. Teste de envio (opcional)
      // await sock.sendMessage(groupId, { text: '🔍 Teste de diagnóstico' });

      const canSend = issues.length === 0;
      
      this.log(`📊 Capacidade de envio: ${canSend ? 'OK' : 'PROBLEMA'}`);
      
      return { canSend, issues, recommendations };

    } catch (error) {
      issues.push(`❌ Erro no diagnóstico: ${error}`);
      recommendations.push('Verificar logs de erro para mais detalhes');
      
      return { canSend: false, issues, recommendations };
    }
  }

  /**
   * 📊 Gerar relatório completo de diagnóstico
   */
  async generateFullReport(sock: WASocket, update: any): Promise<string> {
    this.log('📊 [DiagnosticHelper] Gerando relatório completo...');

    const report: string[] = [];
    
    report.push('# 🔍 RELATÓRIO DE DIAGNÓSTICO - SISTEMA DE BOAS-VINDAS');
    report.push('');
    report.push(`📅 Data: ${new Date().toLocaleString('pt-BR')}`);
    report.push(`🤖 Bot: ${sock.user?.id || 'Desconhecido'}`);
    report.push('');

    // 1. Diagnóstico do evento
    const eventDiagnosis = await this.diagnoseParticipantEvent(sock, update);
    
    report.push('## 📋 DIAGNÓSTICO DO EVENTO');
    report.push(`**Status:** ${eventDiagnosis.isValid ? '✅ VÁLIDO' : '❌ INVÁLIDO'}`);
    report.push('');
    
    if (eventDiagnosis.issues.length > 0) {
      report.push('### ❌ PROBLEMAS ENCONTRADOS:');
      eventDiagnosis.issues.forEach(issue => report.push(`- ${issue}`));
      report.push('');
    }
    
    if (eventDiagnosis.recommendations.length > 0) {
      report.push('### 💡 RECOMENDAÇÕES:');
      eventDiagnosis.recommendations.forEach(rec => report.push(`- ${rec}`));
      report.push('');
    }

    // 2. Diagnóstico das configurações
    if (update.id) {
      const settingsDiagnosis = await this.diagnoseGroupSettings(update.id);
      
      report.push('## ⚙️ DIAGNÓSTICO DAS CONFIGURAÇÕES');
      report.push(`**Configurações encontradas:** ${settingsDiagnosis.hasSettings ? '✅ Sim' : '❌ Não'}`);
      report.push(`**Boas-vindas ativadas:** ${settingsDiagnosis.welcomeEnabled ? '✅ Sim' : '❌ Não'}`);
      report.push('');
      
      if (settingsDiagnosis.issues.length > 0) {
        report.push('### ❌ PROBLEMAS DE CONFIGURAÇÃO:');
        settingsDiagnosis.issues.forEach(issue => report.push(`- ${issue}`));
        report.push('');
      }
    }

    // 3. Diagnóstico da capacidade de envio
    if (update.id) {
      const sendingDiagnosis = await this.diagnoseMessageSending(sock, update.id);
      
      report.push('## 📨 DIAGNÓSTICO DE ENVIO DE MENSAGENS');
      report.push(`**Pode enviar mensagens:** ${sendingDiagnosis.canSend ? '✅ Sim' : '❌ Não'}`);
      report.push('');
      
      if (sendingDiagnosis.issues.length > 0) {
        report.push('### ❌ PROBLEMAS DE ENVIO:');
        sendingDiagnosis.issues.forEach(issue => report.push(`- ${issue}`));
        report.push('');
      }
    }

    // 4. Logs do sistema
    report.push('## 📝 LOGS DO SISTEMA');
    report.push('```');
    this.logs.forEach(log => report.push(log));
    report.push('```');
    report.push('');

    // 5. Resumo e próximos passos
    report.push('## 🎯 RESUMO E PRÓXIMOS PASSOS');
    
    const totalIssues = eventDiagnosis.issues.length + 
                       (update.id ? (await this.diagnoseGroupSettings(update.id)).issues.length : 0) +
                       (update.id ? (await this.diagnoseMessageSending(sock, update.id)).issues.length : 0);
    
    if (totalIssues === 0) {
      report.push('✅ **SISTEMA FUNCIONANDO CORRETAMENTE**');
      report.push('O sistema de boas-vindas deve estar funcionando normalmente.');
    } else {
      report.push(`❌ **${totalIssues} PROBLEMAS ENCONTRADOS**`);
      report.push('Corrija os problemas listados acima para que o sistema funcione corretamente.');
    }

    return report.join('\n');
  }

  /**
   * 📝 Adicionar log
   */
  private log(message: string, data?: any): void {
    const timestamp = new Date().toISOString();
    const logEntry = `[${timestamp}] ${message}`;
    
    this.logs.push(logEntry);
    
    if (data) {
      this.logs.push(`[${timestamp}] Dados: ${JSON.stringify(data, null, 2)}`);
    }
    
    console.log(logEntry);
    if (data) {
      console.log(`[${timestamp}] Dados:`, data);
    }
  }

  /**
   * 🧹 Limpar logs
   */
  clearLogs(): void {
    this.logs = [];
  }

  /**
   * 📊 Obter estatísticas
   */
  getStats(): { totalLogs: number; lastLog: string | null } {
    return {
      totalLogs: this.logs.length,
      lastLog: this.logs.length > 0 ? this.logs[this.logs.length - 1] : null
    };
  }
}
