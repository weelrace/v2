import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { EventV2, IEventV2 } from '@/database/models/v2/EventV2Schema';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';

/**
 * 🎊 EVENT SERVICE V2 - MongoDB Atlas
 * 
 * Serviço especializado para gerenciar eventos com isolamento por grupo.
 * Integrado com sistema de reações e edição de mensagens.
 */
@injectable()
export class EventServiceV2 {
  constructor(
    @inject(TYPES.PerformanceMonitor) private performanceMonitor: PerformanceMonitor
  ) {}

  /**
   * 🔑 Gerar ID único para evento
   */
  private async generateEventId(grupoId: string): Promise<string> {
    const timestamp = Date.now();
    const randomSuffix = Math.random().toString(36).substring(2, 8);
    return `evt_${grupoId.split('@')[0]}_${timestamp}_${randomSuffix}`;
  }

  /**
   * 🎊 Criar novo evento
   */
  async createEvent(eventData: {
    texto: string;
    foto?: string;
    grupoId: string;
    messageId?: string;
    criador: {
      nome: string;
      numero: string;
      jid: string;
    };
  }): Promise<IEventV2 | null> {
    const startTime = Date.now();
    
    try {
      console.log(`🎊 [EventServiceV2] Criando evento no grupo ${eventData.grupoId}`);
      
      // Gerar ID único
      const eventId = await this.generateEventId(eventData.grupoId);
      
      const event = new EventV2({
        eventId,
        texto: eventData.texto,
        foto: eventData.foto,
        grupoId: eventData.grupoId,
        messageId: eventData.messageId,
        criador: eventData.criador,
        confirmados: [],
        desistentes: [],
        isActive: true,
        metadata: {
          totalConfirmados: 0,
          totalDesistentes: 0,
          ultimaAtualizacao: new Date(),
          versao: 1
        }
      });

      const savedEvent = await event.save();
      
      // Performance monitor não tem recordOperation
      console.log(`✅ [EventServiceV2] Evento ${eventId} criado com sucesso`);
      
      return savedEvent;
    } catch (error) {
      console.error('❌ [EventServiceV2] Erro ao criar evento:', error);
      return null;
    }
  }

  /**
   * 🔍 Buscar evento por ID e grupo
   */
  async getEventById(eventId: string, grupoId: string): Promise<IEventV2 | null> {
    try {
      const event = await EventV2.findOne({ 
        eventId, 
        grupoId, 
        isActive: true 
      });
      
      return event;
    } catch (error) {
      console.error('❌ [EventServiceV2] Erro ao buscar evento:', error);
      return null;
    }
  }

  /**
   * 🔍 Buscar evento por messageId
   */
  async getEventByMessageId(messageId: string): Promise<IEventV2 | null> {
    try {
      const event = await EventV2.findOne({ 
        messageId, 
        isActive: true 
      });
      
      return event;
    } catch (error) {
      console.error('❌ [EventServiceV2] Erro ao buscar evento por messageId:', error);
      return null;
    }
  }

  /**
   * 📋 Listar eventos ativos do grupo
   */
  async getActiveEventsByGroup(grupoId: string): Promise<IEventV2[]> {
    try {
      const events = await EventV2.find({ 
        grupoId, 
        isActive: true 
      }).sort({ criadoEm: -1 });
      
      return events;
    } catch (error) {
      console.error('❌ [EventServiceV2] Erro ao listar eventos:', error);
      return [];
    }
  }

  /**
   * ✅ Confirmar presença em evento
   */
  async confirmPresence(eventId: string, grupoId: string, usuario: {
    nome: string;
    numero: string;
    jid: string;
  }): Promise<boolean> {
    try {
      const event = await this.getEventById(eventId, grupoId);
      if (!event) return false;

      // Adicionar aos confirmados se ainda não estiver
      if (!event.confirmados.some(c => c.jid === usuario.jid)) {
        event.confirmados.push({
          nome: usuario.nome,
          numero: usuario.numero,
          jid: usuario.jid,
          confirmadoEm: new Date()
        });
      }
      
      // Remover de desistentes se estiver lá
      event.desistentes = event.desistentes.filter(d => d.jid !== usuario.jid);
      
      // Atualizar metadata
      event.metadata.totalConfirmados = event.confirmados.length;
      event.metadata.totalDesistentes = event.desistentes.length;
      event.metadata.ultimaAtualizacao = new Date();
      event.atualizadoEm = new Date();
      
      await event.save();
      
      console.log(`✅ [EventServiceV2] Usuário ${usuario.nome} confirmou presença no evento ${eventId}`);
      return true;
    } catch (error) {
      console.error('❌ [EventServiceV2] Erro ao confirmar presença:', error);
      return false;
    }
  }

  /**
   * ❌ Cancelar presença em evento
   */
  async cancelPresence(eventId: string, grupoId: string, usuario: {
    nome: string;
    numero: string;
    jid: string;
  }): Promise<boolean> {
    try {
      const event = await this.getEventById(eventId, grupoId);
      if (!event) return false;

      // Adicionar aos desistentes se ainda não estiver
      if (!event.desistentes.some(d => d.jid === usuario.jid)) {
        event.desistentes.push({
          nome: usuario.nome,
          numero: usuario.numero,
          jid: usuario.jid,
          desistidoEm: new Date()
        });
      }
      
      // Remover dos confirmados se estiver lá
      event.confirmados = event.confirmados.filter(c => c.jid !== usuario.jid);
      
      // Atualizar metadata
      event.metadata.totalConfirmados = event.confirmados.length;
      event.metadata.totalDesistentes = event.desistentes.length;
      event.metadata.ultimaAtualizacao = new Date();
      event.atualizadoEm = new Date();
      
      await event.save();
      
      console.log(`❌ [EventServiceV2] Usuário ${usuario.nome} cancelou presença no evento ${eventId}`);
      return true;
    } catch (error) {
      console.error('❌ [EventServiceV2] Erro ao cancelar presença:', error);
      return false;
    }
  }

  /**
   * 🗑️ Deletar evento
   */
  async deleteEvent(eventId: string, grupoId: string): Promise<boolean> {
    try {
      const result = await EventV2.findOneAndUpdate(
        { eventId, grupoId },
        { isActive: false },
        { new: true }
      );
      
      if (result) {
        console.log(`🗑️ [EventServiceV2] Evento ${eventId} deletado com sucesso`);
        return true;
      }
      return false;
    } catch (error) {
      console.error('❌ [EventServiceV2] Erro ao deletar evento:', error);
      return false;
    }
  }

  /**
   * 📝 Atualizar messageId do evento
   */
  async updateEventMessageId(eventId: string, grupoId: string, messageId: string): Promise<boolean> {
    try {
      const event = await this.getEventById(eventId, grupoId);
      if (!event) return false;

      event.messageId = messageId;
      event.atualizadoEm = new Date();
      await event.save();
      
      console.log(`📝 [EventServiceV2] MessageId atualizado para evento ${eventId}`);
      return true;
    } catch (error) {
      console.error('❌ [EventServiceV2] Erro ao atualizar messageId:', error);
      return false;
    }
  }

  /**
   * 📊 Obter estatísticas de eventos
   */
  async getEventStats(grupoId?: string): Promise<{
    total: number;
    ativos: number;
    totalConfirmados: number;
    totalDesistentes: number;
  }> {
    try {
      const filter = grupoId ? { grupoId } : {};
      const events = await EventV2.find(filter);
      
      let total = events.length;
      let ativos = events.filter(e => e.isActive).length;
      let totalConfirmados = 0;
      let totalDesistentes = 0;
      
      events.forEach(event => {
        totalConfirmados += event.metadata.totalConfirmados;
        totalDesistentes += event.metadata.totalDesistentes;
      });
      
      return { total, ativos, totalConfirmados, totalDesistentes };
    } catch (error) {
      console.error('❌ [EventServiceV2] Erro ao obter estatísticas:', error);
      return { total: 0, ativos: 0, totalConfirmados: 0, totalDesistentes: 0 };
    }
  }

  /**
   * 🔄 Verificar se usuário já confirmou presença
   */
  async hasUserConfirmed(eventId: string, grupoId: string, userJid: string): Promise<boolean> {
    try {
      const event = await this.getEventById(eventId, grupoId);
      if (!event) return false;

      return event.confirmados.some(c => c.jid === userJid);
    } catch (error) {
      console.error('❌ [EventServiceV2] Erro ao verificar confirmação:', error);
      return false;
    }
  }

  /**
   * ✅ Confirmar participação em evento
   */
  async confirmParticipation(eventCode: string, userJid: string): Promise<boolean> {
    try {
      const event = await this.getEventByCode(eventCode);
      if (!event) return false;

      // Verificar se já confirmou
      if (event.confirmados.some(c => c.jid === userJid)) {
        return true; // Já confirmado
      }

      // Remover de desistentes se estiver lá
      event.desistentes = event.desistentes.filter(d => d.jid !== userJid);

      // Adicionar aos confirmados
      event.confirmados.push({
        jid: userJid,
        nome: userJid.split('@')[0], // Fallback para nome
        numero: userJid.split('@')[0], // Fallback para número
        confirmadoEm: new Date()
      });

      await event.save();
      console.log(`✅ [EventServiceV2] Usuário ${userJid} confirmou presença no evento ${eventCode}`);
      return true;
    } catch (error) {
      console.error('❌ [EventServiceV2] Erro ao confirmar participação:', error);
      return false;
    }
  }

  /**
   * ❌ Cancelar participação em evento
   */
  async cancelParticipation(eventCode: string, userJid: string): Promise<boolean> {
    try {
      const event = await this.getEventByCode(eventCode);
      if (!event) return false;

      // Verificar se já desistiu
      if (event.desistentes.some(d => d.jid === userJid)) {
        return true; // Já desistiu
      }

      // Remover de confirmados se estiver lá
      event.confirmados = event.confirmados.filter(c => c.jid !== userJid);

      // Adicionar aos desistentes
      event.desistentes.push({
        jid: userJid,
        nome: userJid.split('@')[0], // Fallback para nome
        numero: userJid.split('@')[0], // Fallback para número
        desistidoEm: new Date()
      });

      await event.save();
      console.log(`❌ [EventServiceV2] Usuário ${userJid} cancelou presença no evento ${eventCode}`);
      return true;
    } catch (error) {
      console.error('❌ [EventServiceV2] Erro ao cancelar participação:', error);
      return false;
    }
  }

  /**
   * 🔍 Buscar evento por código
   */
  async getEventByCode(eventCode: string): Promise<IEventV2 | null> {
    try {
      const event = await EventV2.findOne({ eventId: eventCode, isActive: true });
      return event;
    } catch (error) {
      console.error('❌ [EventServiceV2] Erro ao buscar evento por código:', error);
      return null;
    }
  }

  /**
   * 📝 Atualizar evento
   */
  async updateEvent(eventId: string, grupoId: string, updateData: Partial<IEventV2>): Promise<boolean> {
    try {
      const result = await EventV2.updateOne(
        { eventId, grupoId },
        { $set: updateData }
      );
      
      return result.modifiedCount > 0;
    } catch (error) {
      console.error('❌ [EventServiceV2] Erro ao atualizar evento:', error);
      return false;
    }
  }

  /**
   * 🔄 Verificar se usuário já desistiu
   */
  async hasUserCancelled(eventId: string, grupoId: string, userJid: string): Promise<boolean> {
    try {
      const event = await this.getEventById(eventId, grupoId);
      if (!event) return false;

      return event.desistentes.some(d => d.jid === userJid);
    } catch (error) {
      console.error('❌ [EventServiceV2] Erro ao verificar cancelamento:', error);
      return false;
    }
  }
}
