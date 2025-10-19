/**
 * MUSIC QUEUE MANAGER - SISTEMA DE FILAS
 * 
 * Gerencia filas de processamento de músicas com prioridades
 * Sistema baseado no lbot-whatsapp para processamento eficiente
 * 
 * @author Wellington
 * @version 1.0.0
 * @since 2025-01-03
 */

import { CommandContextV2 } from '@/core/BaseCommandV2';

/**
 * ITEM DA FILA DE MÚSICA
 */
interface MusicQueueItem {
  id: string;
  context: CommandContextV2;
  searchQuery: string;
  priority: number;
  timestamp: Date;
  attempts: number;
  maxAttempts: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  result?: any;
  error?: string;
}

/**
 * CONFIGURAÇÃO DA FILA
 */
interface QueueConfig {
  maxConcurrent: number;
  maxRetries: number;
  retryDelay: number;
  priorityWeights: {
    admin: number;
    vip: number;
    user: number;
  };
}

/**
 * GERENCIADOR DE FILAS DE MÚSICA
 */
export class MusicQueueManager {
  private queue: MusicQueueItem[] = [];
  private processing: MusicQueueItem[] = [];
  private completed: MusicQueueItem[] = [];
  private failed: MusicQueueItem[] = [];
  
  private config: QueueConfig = {
    maxConcurrent: 3, // Máximo 3 downloads simultâneos
    maxRetries: 3,
    retryDelay: 5000, // 5 segundos entre tentativas
    priorityWeights: {
      admin: 10,
      vip: 5,
      user: 1
    }
  };

  private isProcessing = false;

  constructor() {
    console.log('[MusicQueueManager] ✅ Gerenciador de filas inicializado');
    this.startProcessor();
  }

  /**
   * ADICIONAR MÚSICA À FILA
   */
  public async addToQueue(
    context: CommandContextV2, 
    searchQuery: string, 
    priority: 'admin' | 'vip' | 'user' = 'user'
  ): Promise<string> {
    const itemId = this.generateId();
    const priorityWeight = this.config.priorityWeights[priority];
    
    const queueItem: MusicQueueItem = {
      id: itemId,
      context,
      searchQuery,
      priority: priorityWeight,
      timestamp: new Date(),
      attempts: 0,
      maxAttempts: this.config.maxRetries,
      status: 'pending'
    };

    // ✅ INSERIR NA POSIÇÃO CORRETA BASEADA NA PRIORIDADE
    this.insertByPriority(queueItem);
    
    console.log(`[MusicQueueManager] 📝 Música adicionada à fila: "${searchQuery}" (Prioridade: ${priority}, ID: ${itemId})`);
    console.log(`[MusicQueueManager] 📊 Posição na fila: ${this.getQueuePosition(itemId)}`);
    
    return itemId;
  }

  /**
   * INSERIR ITEM NA FILA POR PRIORIDADE
   */
  private insertByPriority(item: MusicQueueItem): void {
    let inserted = false;
    
    for (let i = 0; i < this.queue.length; i++) {
      if (item.priority > this.queue[i].priority) {
        this.queue.splice(i, 0, item);
        inserted = true;
        break;
      }
    }
    
    if (!inserted) {
      this.queue.push(item);
    }
  }

  /**
   * OBTER POSIÇÃO NA FILA
   */
  private getQueuePosition(itemId: string): number {
    return this.queue.findIndex(item => item.id === itemId) + 1;
  }

  /**
   * INICIAR PROCESSADOR DA FILA
   */
  private startProcessor(): void {
    setInterval(async () => {
      if (!this.isProcessing && this.queue.length > 0) {
        await this.processQueue();
      }
    }, 1000); // Verificar a cada 1 segundo
    
    console.log('[MusicQueueManager] 🔄 Processador de fila iniciado');
  }

  /**
   * PROCESSAR FILA
   */
  private async processQueue(): Promise<void> {
    if (this.processing.length >= this.config.maxConcurrent) {
      return; // Limite de processamento simultâneo atingido
    }

    const nextItem = this.queue.shift();
    if (!nextItem) {
      return;
    }

    this.isProcessing = true;
    nextItem.status = 'processing';
    this.processing.push(nextItem);

    console.log(`[MusicQueueManager] 🎵 Processando: "${nextItem.searchQuery}" (ID: ${nextItem.id})`);
    console.log(`[MusicQueueManager] 📊 Itens na fila: ${this.queue.length}, Processando: ${this.processing.length}`);

    try {
      // ✅ AQUI SERÁ CHAMADO O MÉTODO DE DOWNLOAD
      // Por enquanto, simulamos o processamento
      await this.processMusicItem(nextItem);
      
      nextItem.status = 'completed';
      this.completed.push(nextItem);
      console.log(`[MusicQueueManager] ✅ Concluído: "${nextItem.searchQuery}" (ID: ${nextItem.id})`);
      
    } catch (error) {
      nextItem.attempts++;
      nextItem.error = error instanceof Error ? error.message : 'Erro desconhecido';
      
      if (nextItem.attempts < nextItem.maxAttempts) {
        // ✅ REAGENDAR PARA TENTATIVA POSTERIOR
        console.log(`[MusicQueueManager] 🔄 Reagendando: "${nextItem.searchQuery}" (Tentativa ${nextItem.attempts}/${nextItem.maxAttempts})`);
        
        setTimeout(() => {
          nextItem.status = 'pending';
          this.insertByPriority(nextItem);
        }, this.config.retryDelay);
        
      } else {
        // ✅ MÁXIMO DE TENTATIVAS ALCANÇADO
        nextItem.status = 'failed';
        this.failed.push(nextItem);
        console.log(`[MusicQueueManager] ❌ Falhou: "${nextItem.searchQuery}" (ID: ${nextItem.id}) - Máximo de tentativas`);
      }
    } finally {
      // Remover da lista de processamento
      this.processing = this.processing.filter(item => item.id !== nextItem.id);
      this.isProcessing = false;
    }
  }

  /**
   * PROCESSAR ITEM DE MÚSICA
   * ✅ AQUI SERÁ INTEGRADO COM O SISTEMA DE DOWNLOAD
   */
  private async processMusicItem(item: MusicQueueItem): Promise<void> {
    console.log(`[MusicQueueManager] 🎵 Processando música: "${item.searchQuery}"`);
    
    // ✅ SIMULAÇÃO DO PROCESSAMENTO
    // Aqui será chamado o método de download real
    await new Promise(resolve => setTimeout(resolve, 2000)); // Simular 2 segundos
    
    // ✅ INTEGRAÇÃO COM AdvancedMusicCommands será feita aqui
    // await advancedMusicCommands.processMusicDownload(item);
  }

  /**
   * OBTER ESTATÍSTICAS DA FILA
   */
  public getQueueStats(): any {
    return {
      pending: this.queue.length,
      processing: this.processing.length,
      completed: this.completed.length,
      failed: this.failed.length,
      total: this.queue.length + this.processing.length + this.completed.length + this.failed.length,
      isProcessing: this.isProcessing,
      maxConcurrent: this.config.maxConcurrent
    };
  }

  /**
   * OBTER ITENS DA FILA POR STATUS
   */
  public getQueueItems(status?: 'pending' | 'processing' | 'completed' | 'failed'): MusicQueueItem[] {
    switch (status) {
      case 'pending':
        return [...this.queue];
      case 'processing':
        return [...this.processing];
      case 'completed':
        return [...this.completed];
      case 'failed':
        return [...this.failed];
      default:
        return [
          ...this.queue,
          ...this.processing,
          ...this.completed,
          ...this.failed
        ];
    }
  }

  /**
   * CANCELAR ITEM DA FILA
   */
  public cancelQueueItem(itemId: string): boolean {
    // Remover da fila de pendentes
    const pendingIndex = this.queue.findIndex(item => item.id === itemId);
    if (pendingIndex !== -1) {
      this.queue.splice(pendingIndex, 1);
      console.log(`[MusicQueueManager] ❌ Item cancelado: ${itemId}`);
      return true;
    }

    // Verificar se está sendo processado
    const processingIndex = this.processing.findIndex(item => item.id === itemId);
    if (processingIndex !== -1) {
      this.processing[processingIndex].status = 'failed';
      this.processing[processingIndex].error = 'Cancelado pelo usuário';
      console.log(`[MusicQueueManager] ❌ Processamento cancelado: ${itemId}`);
      return true;
    }

    return false;
  }

  /**
   * LIMPAR FILAS
   */
  public clearQueues(): void {
    this.queue = [];
    this.processing = [];
    this.completed = [];
    this.failed = [];
    console.log('[MusicQueueManager] 🧹 Filas limpas');
  }

  /**
   * PAUSAR PROCESSAMENTO
   */
  public pauseProcessing(): void {
    this.isProcessing = false;
    console.log('[MusicQueueManager] ⏸️ Processamento pausado');
  }

  /**
   * RETOMAR PROCESSAMENTO
   */
  public resumeProcessing(): void {
    this.isProcessing = true;
    console.log('[MusicQueueManager] ▶️ Processamento retomado');
  }

  /**
   * GERAR ID ÚNICO
   */
  private generateId(): string {
    return `music_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }

  /**
   * OBTER PRÓXIMO ITEM DA FILA (SEM REMOVER)
   */
  public getNextItem(): MusicQueueItem | null {
    return this.queue.length > 0 ? this.queue[0] : null;
  }

  /**
   * VERIFICAR SE ITEM ESTÁ NA FILA
   */
  public isInQueue(itemId: string): boolean {
    return this.queue.some(item => item.id === itemId) || 
           this.processing.some(item => item.id === itemId);
  }

  /**
   * OBTER TEMPO ESTIMADO DE ESPERA
   */
  public getEstimatedWaitTime(): number {
    const pendingItems = this.queue.length;
    const processingItems = this.processing.length;
    const estimatedTimePerItem = 30; // 30 segundos por item (estimativa)
    
    return (pendingItems + processingItems) * estimatedTimePerItem;
  }
}

// ✅ INSTÂNCIA SINGLETON
export const musicQueueManager = new MusicQueueManager();
