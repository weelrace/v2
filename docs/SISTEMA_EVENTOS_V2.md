# 🎊 SISTEMA DE EVENTOS V2 - AMANDA BOT V3.2

## 📋 **Visão Geral**

Sistema completo de eventos integrado com reações do WhatsApp, desenvolvido seguindo a arquitetura modular V2 do Amanda Bot. Cada evento é isolado por grupo e suporta confirmação de presença através de reações 🙋 e 🤷.

## 🏗️ **Arquitetura**

### **Componentes Principais:**

1. **EventV2Schema** - Modelo MongoDB para eventos
2. **EventServiceV2** - Serviço de gerenciamento de eventos
3. **EventCommandV2** - Comando principal com subcomandos
4. **EventReactionHandlerV2** - Handler de reações específico
5. **EventIntegrationServiceV2** - Integração com Baileys

### **Fluxo de Dados:**
```
WhatsApp → Baileys → EventIntegrationServiceV2 → EventReactionHandlerV2 → EventServiceV2 → MongoDB
```

## 🎯 **Comandos Disponíveis**

### **Criar Evento:**
```
!evento.criar
```
- Processo interativo para criar evento
- Suporte a texto completo + imagem opcional
- Gera ID único automaticamente

### **Visualizar Evento:**
```
!evento.ver <id>
```
- Mostra evento específico com lista de confirmados
- Suporte a imagem se disponível

### **Listar Eventos:**
```
!evento.todos
```
- Lista todos os eventos ativos do grupo
- Mostra estatísticas básicas

### **Confirmar Presença:**
```
!evento.vou <id>
```
- Confirma presença no evento
- Remove de desistentes se estiver lá

### **Cancelar Presença:**
```
!evento.nvou <id>
```
- Cancela presença no evento
- Remove de confirmados se estiver lá

### **Listar Confirmados:**
```
!evento.lista <id>
```
- Mostra lista detalhada de confirmados e desistentes

### **Deletar Evento:**
```
!evento.del <id>
```
- Remove evento do banco (soft delete)

## 🎭 **Sistema de Reações**

### **Reações Suportadas:**
- **🙋** - Confirmar presença
- **🤷** - Cancelar presença

### **Funcionalidades:**
- Edição automática da mensagem original
- Debounce de 3 segundos para evitar spam
- Menções automáticas dos participantes
- Atualização em tempo real

## 🗄️ **Schema MongoDB**

### **Estrutura do Documento:**
```typescript
interface IEventV2 {
  eventId: string;          // ID único (ex: "3874")
  texto: string;            // Texto completo do evento
  foto?: string;           // URL da imagem
  grupoId: string;         // JID do grupo
  messageId?: string;      // ID da mensagem original
  criador: {
    nome: string;
    numero: string;
    jid: string;
  };
  confirmados: Array<{
    nome: string;
    numero: string;
    jid: string;
    confirmadoEm: Date;
  }>;
  desistentes: Array<{
    nome: string;
    numero: string;
    jid: string;
    desistidoEm: Date;
  }>;
  criadoEm: Date;
  atualizadoEm: Date;
  isActive: boolean;
  metadata: {
    totalConfirmados: number;
    totalDesistentes: number;
    ultimaAtualizacao: Date;
    versao: number;
  };
}
```

## 🔒 **Segurança e Isolamento**

### **Isolamento por Grupo:**
- Cada evento pertence a um grupo específico
- Não é possível acessar eventos de outros grupos
- Validação automática de permissões

### **Validações:**
- ValidationPipeline integrado
- Verificação de admin para comandos críticos
- Rate limiting automático
- Logs estruturados

## 🚀 **Integração com Baileys**

### **Listeners Configurados:**
```typescript
sock.ev.on('messages.reaction', async (reaction) => {
  // Processa reações 🙋 e 🤷
  // Atualiza mensagem original
  // Salva no banco de dados
});
```

### **Funcionalidades:**
- Detecção automática de reações
- Edição de mensagens com `edit` parameter
- Menções automáticas
- Debounce para performance

## 📊 **Performance e Otimização**

### **Índices MongoDB:**
- `eventId` (único)
- `grupoId + isActive` (composto)
- `messageId` (esparso)
- `criadoEm` (temporal)

### **Debounce:**
- 3 segundos para atualizações de mensagem
- Evita spam de edições
- Melhora performance

### **Cache:**
- Timeouts para edições pendentes
- Limpeza automática de recursos
- Monitoramento de estatísticas

## 🔮 **Funcionalidades Futuras**

### **Compartilhamento Entre Grupos:**
- Sistema de eventos compartilhados
- Soma de listas de confirmados
- Sincronização entre grupos

### **Recursos Avançados:**
- Notificações automáticas
- Lembretes de eventos
- Estatísticas avançadas
- Exportação de dados

## 🛠️ **Configuração**

### **Variáveis de Ambiente:**
```env
MONGODB_URI=mongodb+srv://...
MONGODB_DB_NAME=amanda_bot
```

### **Container V2:**
```typescript
// Serviços registrados automaticamente
container.bind<EventServiceV2>(TYPES.EventServiceV2)
container.bind<EventReactionHandlerV2>(TYPES.EventReactionHandlerV2)
container.bind<EventIntegrationServiceV2>(TYPES.EventIntegrationServiceV2)
```

## 📝 **Exemplos de Uso**

### **Criar Evento:**
```
Usuário: !evento.criar
Bot: 🎊 CRIANDO NOVO EVENTO
     📝 Envie o texto completo do evento:
Usuário: 🎃 Halloween no Calabouço 🎃
         📅 1º de novembro às 19h
         💰 R$50,00
Bot: 📸 Quer enviar uma imagem/banner?
Usuário: [envia imagem]
Bot: 🎊 Evento criado com sucesso!
     🆔 ID: 3874
     📸 Imagem: ✅ Incluída
```

### **Confirmar Presença:**
```
Usuário: !evento.vou 3874
Bot: 🎟️ Você confirmou presença no evento 3874!
```

### **Reação:**
```
Usuário: [reage com 🙋 na mensagem do evento]
Bot: 🎟️ @usuario confirmou presença no evento 3874!
     [mensagem original é editada automaticamente]
```

## ✅ **Status de Implementação**

- ✅ Schema MongoDB
- ✅ EventServiceV2
- ✅ EventCommandV2 com subcomandos
- ✅ EventReactionHandlerV2
- ✅ EventIntegrationServiceV2
- ✅ Integração com Baileys
- ✅ Sistema de reações
- ✅ Edição automática de mensagens
- ✅ Isolamento por grupo
- ✅ Validações de segurança
- ✅ Logs estruturados
- ✅ Performance otimizada

## 🎯 **Próximos Passos**

1. Testar integração completa
2. Implementar sistema de sessões para criação interativa
3. Adicionar funcionalidades de compartilhamento
4. Implementar notificações automáticas
5. Criar dashboard de estatísticas
