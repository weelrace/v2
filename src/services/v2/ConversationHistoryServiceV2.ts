import { injectable } from 'inversify';
import fs from 'fs';
import path from 'path';

/**
 * 📝 CONVERSATION HISTORY SERVICE V2
 * 
 * Serviço para gerenciar histórico de conversas persistente.
 * Baseado no sistema do Leandro com melhorias para o Amanda Bot V3.2.
 * 
 * @author Wellington
 * @version 2.0.0
 * @since 2024-01-15
 */

export interface ConversationEntry {
  role: 'user' | 'model' | 'system';
  text: string;
  timestamp: Date;
  messageId?: string;
  metadata?: Record<string, any>;
}

export interface ConversationHistory {
  entries: ConversationEntry[];
  lastUpdated: Date;
  totalMessages: number;
  userId: string;
  groupId?: string;
}

@injectable()
export class ConversationHistoryServiceV2 {
  private readonly historyDir = path.join(process.cwd(), 'conversation_history');
  private readonly maxHistoryPerConversation = 50; // Limitar histórico para performance
  private readonly maxConversationAge = 7 * 24 * 60 * 60 * 1000; // 7 dias

  constructor() {
    this.ensureHistoryDirectory();
    this.cleanupOldConversations();
  }

  /**
   * 📝 Salva mensagem no histórico
   */
  public async saveMessage(
    userId: string,
    groupId: string | undefined,
    role: 'user' | 'model' | 'system',
    text: string,
    messageId?: string,
    metadata?: Record<string, any>
  ): Promise<void> {
    try {
      const historyKey = this.generateHistoryKey(userId, groupId);
      const history = await this.loadHistory(historyKey);
      
      const entry: ConversationEntry = {
        role,
        text,
        timestamp: new Date(),
        messageId,
        metadata
      };
      
      history.entries.push(entry);
      history.totalMessages++;
      history.lastUpdated = new Date();
      
      // Limitar histórico para performance
      if (history.entries.length > this.maxHistoryPerConversation) {
        history.entries = history.entries.slice(-this.maxHistoryPerConversation);
      }
      
      await this.saveHistory(historyKey, history);
      
      console.log(`📝 [ConversationHistoryServiceV2] Mensagem salva no histórico: ${historyKey}`);
      
    } catch (error) {
      console.error('❌ [ConversationHistoryServiceV2] Erro ao salvar mensagem:', error);
    }
  }

  /**
   * 📖 Carrega histórico de conversa
   */
  public async loadConversationHistory(
    userId: string,
    groupId: string | undefined,
    limit?: number
  ): Promise<ConversationEntry[]> {
    try {
      const historyKey = this.generateHistoryKey(userId, groupId);
      const history = await this.loadHistory(historyKey);
      
      let entries = history.entries;
      
      if (limit && limit > 0) {
        entries = entries.slice(-limit);
      }
      
      return entries;
      
    } catch (error) {
      console.error('❌ [ConversationHistoryServiceV2] Erro ao carregar histórico:', error);
      return [];
    }
  }

  /**
   * 🗑️ Limpa histórico de conversa
   */
  public async clearConversationHistory(
    userId: string,
    groupId: string | undefined
  ): Promise<void> {
    try {
      const historyKey = this.generateHistoryKey(userId, groupId);
      const historyPath = this.getHistoryPath(historyKey);
      
      if (fs.existsSync(historyPath)) {
        fs.unlinkSync(historyPath);
        console.log(`🗑️ [ConversationHistoryServiceV2] Histórico limpo: ${historyKey}`);
      }
      
    } catch (error) {
      console.error('❌ [ConversationHistoryServiceV2] Erro ao limpar histórico:', error);
    }
  }

  /**
   * 📊 Obtém estatísticas do histórico
   */
  public async getHistoryStats(): Promise<{
    totalConversations: number;
    totalMessages: number;
    oldestConversation: Date | null;
    newestConversation: Date | null;
  }> {
    try {
      if (!fs.existsSync(this.historyDir)) {
        return {
          totalConversations: 0,
          totalMessages: 0,
          oldestConversation: null,
          newestConversation: null
        };
      }

      const files = fs.readdirSync(this.historyDir);
      const historyFiles = files.filter(file => file.startsWith('hist.') && file.endsWith('.json'));
      
      let totalMessages = 0;
      let oldestDate: Date | null = null;
      let newestDate: Date | null = null;
      
      for (const file of historyFiles) {
        try {
          const filePath = path.join(this.historyDir, file);
          const content = fs.readFileSync(filePath, 'utf8');
          const history: ConversationHistory = JSON.parse(content);
          
          totalMessages += history.totalMessages;
          
          if (history.lastUpdated) {
            const date = new Date(history.lastUpdated);
            
            if (!oldestDate || date < oldestDate) {
              oldestDate = date;
            }
            
            if (!newestDate || date > newestDate) {
              newestDate = date;
            }
          }
        } catch (error) {
          console.warn(`⚠️ [ConversationHistoryServiceV2] Erro ao processar arquivo ${file}:`, error);
        }
      }
      
      return {
        totalConversations: historyFiles.length,
        totalMessages,
        oldestConversation: oldestDate,
        newestConversation: newestDate
      };
      
    } catch (error) {
      console.error('❌ [ConversationHistoryServiceV2] Erro ao obter estatísticas:', error);
      return {
        totalConversations: 0,
        totalMessages: 0,
        oldestConversation: null,
        newestConversation: null
      };
    }
  }

  /**
   * 🔧 Gera chave única para histórico
   */
  private generateHistoryKey(userId: string, groupId: string | undefined): string {
    if (groupId) {
      return `hist.${groupId}.${userId}`;
    }
    return `hist.pm.${userId}`;
  }

  /**
   * 📁 Obtém caminho do arquivo de histórico
   */
  private getHistoryPath(historyKey: string): string {
    return path.join(this.historyDir, `${historyKey}.json`);
  }

  /**
   * 📖 Carrega histórico do arquivo
   */
  private async loadHistory(historyKey: string): Promise<ConversationHistory> {
    const historyPath = this.getHistoryPath(historyKey);
    
    try {
      if (fs.existsSync(historyPath)) {
        const content = fs.readFileSync(historyPath, 'utf8');
        const history: ConversationHistory = JSON.parse(content);
        
        // Converter timestamps de string para Date
        history.entries.forEach(entry => {
          if (typeof entry.timestamp === 'string') {
            entry.timestamp = new Date(entry.timestamp);
          }
        });
        
        if (typeof history.lastUpdated === 'string') {
          history.lastUpdated = new Date(history.lastUpdated);
        }
        
        return history;
      }
    } catch (error) {
      console.warn(`⚠️ [ConversationHistoryServiceV2] Erro ao carregar histórico ${historyKey}:`, error);
    }
    
    // Retornar histórico vazio se não existir ou houver erro
    return {
      entries: [],
      lastUpdated: new Date(),
      totalMessages: 0,
      userId: historyKey.split('.').pop() || '',
      groupId: historyKey.includes('.pm.') ? undefined : historyKey.split('.')[1]
    };
  }

  /**
   * 💾 Salva histórico no arquivo
   */
  private async saveHistory(historyKey: string, history: ConversationHistory): Promise<void> {
    const historyPath = this.getHistoryPath(historyKey);
    
    try {
      fs.writeFileSync(historyPath, JSON.stringify(history, null, 2), 'utf8');
    } catch (error) {
      console.error(`❌ [ConversationHistoryServiceV2] Erro ao salvar histórico ${historyKey}:`, error);
      throw error;
    }
  }

  /**
   * 📁 Garante que o diretório de histórico existe
   */
  private ensureHistoryDirectory(): void {
    if (!fs.existsSync(this.historyDir)) {
      fs.mkdirSync(this.historyDir, { recursive: true });
      console.log(`📁 [ConversationHistoryServiceV2] Diretório de histórico criado: ${this.historyDir}`);
    }
  }

  /**
   * 🧹 Limpa conversas antigas
   */
  private cleanupOldConversations(): void {
    try {
      if (!fs.existsSync(this.historyDir)) {
        return;
      }

      const files = fs.readdirSync(this.historyDir);
      const historyFiles = files.filter(file => file.startsWith('hist.') && file.endsWith('.json'));
      
      const now = new Date();
      let cleanedCount = 0;
      
      for (const file of historyFiles) {
        try {
          const filePath = path.join(this.historyDir, file);
          const stats = fs.statSync(filePath);
          const fileAge = now.getTime() - stats.mtime.getTime();
          
          if (fileAge > this.maxConversationAge) {
            fs.unlinkSync(filePath);
            cleanedCount++;
          }
        } catch (error) {
          console.warn(`⚠️ [ConversationHistoryServiceV2] Erro ao processar arquivo ${file} para limpeza:`, error);
        }
      }
      
      if (cleanedCount > 0) {
        console.log(`🧹 [ConversationHistoryServiceV2] ${cleanedCount} conversas antigas removidas`);
      }
      
    } catch (error) {
      console.error('❌ [ConversationHistoryServiceV2] Erro na limpeza de conversas antigas:', error);
    }
  }
}
