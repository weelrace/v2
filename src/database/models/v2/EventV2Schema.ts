import mongoose, { Schema, Document } from 'mongoose';

/**
 * 🎊 EVENT V2 SCHEMA - MongoDB Atlas
 * 
 * Schema para eventos com isolamento por grupo e suporte a reações.
 * Cada evento pertence a um grupo específico e não pode ser acessado por outros grupos.
 */
export interface IEventV2 extends Document {
  eventId: string;          // ID numérico curto (ex: "3874")
  texto: string;            // Mensagem completa do evento
  foto?: string;            // URL ou base64 da imagem
  grupoId: string;          // jid do grupo onde o evento foi criado
  messageId?: string;       // ID da mensagem original do evento (para edição)
  criador: {
    nome: string;
    numero: string;
    jid: string;
  };
  confirmados: {
    nome: string;
    numero: string;
    jid: string;
    confirmadoEm: Date;
  }[];
  desistentes: {
    nome: string;
    numero: string;
    jid: string;
    desistidoEm: Date;
  }[];
  criadoEm: Date;
  atualizadoEm: Date;
  isActive: boolean;        // Se o evento está ativo
  metadata: {
    totalConfirmados: number;
    totalDesistentes: number;
    ultimaAtualizacao: Date;
    versao: number;         // Para controle de versão da mensagem
  };
}

const EventV2Schema = new Schema<IEventV2>({
  eventId: { 
    type: String, 
    required: true, 
    unique: true,
    index: true 
  },
  texto: { 
    type: String, 
    required: true,
    maxlength: 2000 
  },
  foto: { 
    type: String,
    maxlength: 1000 
  },
  grupoId: { 
    type: String, 
    required: true,
    index: true 
  },
  messageId: { 
    type: String,
    index: true 
  },
  criador: {
    nome: { type: String, required: true },
    numero: { type: String, required: true },
    jid: { type: String, required: true }
  },
  confirmados: [{
    nome: { type: String, required: true },
    numero: { type: String, required: true },
    jid: { type: String, required: true },
    confirmadoEm: { type: Date, default: Date.now }
  }],
  desistentes: [{
    nome: { type: String, required: true },
    numero: { type: String, required: true },
    jid: { type: String, required: true },
    desistidoEm: { type: Date, default: Date.now }
  }],
  criadoEm: { 
    type: Date, 
    default: Date.now,
    index: true 
  },
  atualizadoEm: { 
    type: Date, 
    default: Date.now 
  },
  isActive: { 
    type: Boolean, 
    default: true,
    index: true 
  },
  metadata: {
    totalConfirmados: { type: Number, default: 0 },
    totalDesistentes: { type: Number, default: 0 },
    ultimaAtualizacao: { type: Date, default: Date.now },
    versao: { type: Number, default: 1 }
  }
}, { 
  timestamps: true,
  collection: 'events_v2'
});

// Índices compostos para performance
EventV2Schema.index({ grupoId: 1, isActive: 1 });
EventV2Schema.index({ grupoId: 1, eventId: 1 }, { unique: true });
EventV2Schema.index({ messageId: 1 }, { sparse: true });

// Middleware para atualizar metadata automaticamente
EventV2Schema.pre('save', function(next) {
  this.metadata.totalConfirmados = this.confirmados.length;
  this.metadata.totalDesistentes = this.desistentes.length;
  this.metadata.ultimaAtualizacao = new Date();
  this.atualizadoEm = new Date();
  next();
});

// Métodos de instância
EventV2Schema.methods.confirmarPresenca = function(usuario: { nome: string; numero: string; jid: string }) {
  // Remover de desistentes se estiver lá
  this.desistentes = this.desistentes.filter((d: any) => d.jid !== usuario.jid);
  
  // Adicionar aos confirmados se não estiver lá
  if (!this.confirmados.some((c: any) => c.jid === usuario.jid)) {
    this.confirmados.push({
      nome: usuario.nome,
      numero: usuario.numero,
      jid: usuario.jid,
      confirmadoEm: new Date()
    });
  }
  
  return this.save();
};

EventV2Schema.methods.desistirPresenca = function(usuario: { nome: string; numero: string; jid: string }) {
  // Remover dos confirmados se estiver lá
  this.confirmados = this.confirmados.filter((c: any) => c.jid !== usuario.jid);
  
  // Adicionar aos desistentes se não estiver lá
  if (!this.desistentes.some((d: any) => d.jid === usuario.jid)) {
    this.desistentes.push({
      nome: usuario.nome,
      numero: usuario.numero,
      jid: usuario.jid,
      desistidoEm: new Date()
    });
  }
  
  return this.save();
};

EventV2Schema.methods.atualizarMensagem = function(messageId: string) {
  this.messageId = messageId;
  this.metadata.versao += 1;
  return this.save();
};

// Método estático para gerar próximo ID
EventV2Schema.statics.generateNextEventId = async function(): Promise<string> {
  const lastEvent = await this.findOne({}, {}, { sort: { eventId: -1 } });
  
  if (!lastEvent) {
    return '0001';
  }
  
  const lastId = parseInt(lastEvent.eventId) || 0;
  return String(lastId + 1).padStart(4, '0');
};

export const EventV2 = mongoose.model<IEventV2>('EventV2', EventV2Schema);
export default EventV2;
