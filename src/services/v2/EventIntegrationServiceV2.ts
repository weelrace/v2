/**
 * 🎭 EVENT INTEGRATION SERVICE V2 - Amanda Bot V3.2
 * 
 * Serviço responsável por integrar o sistema de eventos com o Baileys,
 * configurando listeners de reação e gerenciando a comunicação.
 */

import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { WASocket } from '@whiskeysockets/baileys';
import { EventReactionHandlerV2 } from '@/handlers/EventReactionHandlerV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';

@injectable()
export class EventIntegrationServiceV2 {
  private isInitialized = false;

  constructor(
    @inject(TYPES.EventReactionHandlerV2) private eventReactionHandler: EventReactionHandlerV2,
    @inject(TYPES.PerformanceMonitor) private performanceMonitor: PerformanceMonitor
  ) {}

  /**
   * 🚀 Inicializa a integração de eventos com o Baileys
   */
  public async initialize(sock: WASocket): Promise<void> {
    const startTime = process.hrtime.bigint();
    
    try {
      if (this.isInitialized) {
        console.log('⚠️ [EventIntegrationServiceV2] Já inicializado');
        return;
      }

      console.log('🚀 [EventIntegrationServiceV2] Inicializando integração de eventos...');

      // Configurar listener de reações
      await this.setupReactionListener(sock);

      this.isInitialized = true;
      console.log('✅ [EventIntegrationServiceV2] Integração de eventos inicializada com sucesso!');

    } catch (error) {
      console.error('❌ [EventIntegrationServiceV2] Erro ao inicializar:', error);
      throw error;
    } finally {
      this.performanceMonitor.recordExecutionTime('EventIntegrationServiceV2.initialize', startTime);
    }
  }

  /**
   * 🎭 Configura o listener de reações para eventos
   */
  private async setupReactionListener(sock: WASocket): Promise<void> {
    try {
      console.log('🎭 [EventIntegrationServiceV2] Configurando listener de reações...');

      sock.ev.on('messages.reaction', async (reactions) => {
        try {
          for (const reaction of reactions) {
            const { key, reaction: reactionData } = reaction;
            const emoji = reactionData?.text;
            const sender = key?.participant || key?.remoteJid;
          
            // Verificar se é uma reação válida para eventos
            if (!emoji || !sender || !key.remoteJid) continue;
            
            // Verificar se é um grupo
            if (!key.remoteJid.includes('@g.us')) continue;
          
            // Verificar se é uma reação de evento (🙋 ou 🤷)
            if (emoji !== '🙋' && emoji !== '🤷') continue;

            console.log(`🎊 [EventIntegrationServiceV2] Reação detectada: ${emoji} de ${sender} para mensagem ${key.id}`);

            // Obter nome do usuário
            let reactorName: string | undefined;
            try {
              const groupMeta = await sock.groupMetadata(key.remoteJid);
              const participant = groupMeta.participants.find(p => p.id === sender);
              reactorName = participant?.name || sender.split('@')[0];
            } catch (error) {
              console.error('❌ [EventIntegrationServiceV2] Erro ao obter nome do usuário:', error);
              reactorName = sender.split('@')[0];
            }

            // Processar reação
            await this.eventReactionHandler.handleReaction({
              messageId: key.id || '',
              reactorId: sender,
              emoji: emoji,
              groupJid: key.remoteJid,
              sock: sock,
              reactorName: reactorName || sender.split('@')[0]
            });
          }
        } catch (error) {
          console.error('❌ [EventIntegrationServiceV2] Erro ao processar reações:', error);
        }
      });

      console.log('✅ [EventIntegrationServiceV2] Listener de reações configurado');

    } catch (error) {
      console.error('❌ [EventIntegrationServiceV2] Erro ao configurar listener:', error);
      throw error;
    }
  }

  /**
   * 🔄 Reinicializa a integração (útil para reconexões)
   */
  public async reinitialize(sock: WASocket): Promise<void> {
    console.log('🔄 [EventIntegrationServiceV2] Reinicializando integração...');
    this.isInitialized = false;
    await this.initialize(sock);
  }

  /**
   * 📊 Obtém status da integração
   */
  public getStatus(): { isInitialized: boolean } {
    return {
      isInitialized: this.isInitialized
    };
  }
}