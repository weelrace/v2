# 🗄️ RELATÓRIO COMPLETO: Informações no Banco de Dados MongoDB Atlas

## 📊 **VISÃO GERAL DO BANCO DE DADOS**

O Amanda Bot V3.2 utiliza o **MongoDB Atlas** com uma estrutura organizada e otimizada para armazenar todas as informações do sistema.

### **🔗 Conexão:**
- **URI**: `mongodb+srv://amandav2:amanda123@amandav2.wgtxnhb.mongodb.net/amandav2`
- **Database**: `amandav2`
- **Collections**: 7 principais + schemas organizados

---

## 📦 **COLLECTIONS PRINCIPAIS (V2)**

### **1. 📱 groups_v2**
**Armazena informações completas dos grupos do WhatsApp**

```typescript
{
  groupId: string,                    // JID do grupo (ex: 120363123456789@g.us)
  name: string,                       // Nome do grupo
  subject: string,                    // Assunto do grupo
  owner: string,                      // Dono do grupo
  description: string,                // Descrição do grupo
  inviteCode: string,                 // Código de convite
  createdAtPlatform: Date,            // Data de criação
  
  // ⚙️ CONFIGURAÇÕES DO GRUPO
  settings: {
    whoCanSendMessages: 'everyone' | 'admins' | 'all',
    whoCanChangeInfo: 'everyone' | 'admins',
    whoCanAddMembers: 'everyone' | 'admins',
    whoCanRemoveMembers: 'everyone' | 'admins',
    whoCanPromote: 'everyone' | 'admins',
    whoCanDemote: 'everyone' | 'admins',
    prefix: string,                   // Prefixo dos comandos (!)
    
    // 🎯 FUNCIONALIDADES ATIVAS
    aiEnabled: boolean,               // IA habilitada
    welcomeEnabled: boolean,          // Boas-vindas ativo
    goodbyeEnabled: boolean,          // Despedidas ativo
    antilinkEnabled: boolean,         // Anti-link ativo
    antifakeEnabled: boolean,         // Anti-fake ativo
    antifloodEnabled: boolean,        // Anti-flood ativo
    autoReplyEnabled: boolean,        // Auto-resposta ativo
    anonimatoEnabled: boolean,        // Anonimato ativo
    autostickerEnabled: boolean,      // Auto-sticker ativo
    stickerEnabled: boolean,          // Stickers habilitados
    musicEnabled: boolean,            // Música habilitada
    revealDeletedEnabled: boolean,    // Revelar deletados
    
    activePersonality: string,        // Personalidade ativa (28+ opções)
    disabledCommands: string[],       // Comandos desabilitados
    blacklist: string[],              // Lista negra
    wordFilter: string[]              // Filtro de palavras
  },
  
  // 👥 PARTICIPANTES
  participantCount: number,           // Total de participantes
  participants: {
    total: number,                    // Total de membros
    admins: number,                   // Quantidade de admins
    members: number,                  // Quantidade de membros
    adminsList: string[],            // Lista de admins
    membersList: string[]            // Lista de membros
  },
  
  // 📊 ESTATÍSTICAS
  stats: {
    totalMessages: number,            // Total de mensagens
    totalCommands: number,            // Total de comandos
    totalMembers: number,             // Total de membros
    totalAdmins: number,              // Total de admins
    lastActivity: Date,               // Última atividade
    isActive: boolean,                // Grupo ativo
    peakActivityHour: number,         // Hora de pico (0-23)
    mostActiveUser: string,           // Usuário mais ativo
    mostUsedCommand: string,          // Comando mais usado
    mostUsedPersonality: string       // Personalidade mais usada
  },
  
  // 💬 MENSAGENS DO GRUPO
  messages: {
    welcome: {
      enabled: boolean,               // Boas-vindas ativo
      message: string                 // Mensagem de boas-vindas
    },
    goodbye: {
      enabled: boolean,               // Despedidas ativo
      message: string                 // Mensagem de despedida
    },
    rules: string,                    // Regras do grupo
    description: string               // Descrição do grupo
  },
  
  // 🏷️ METADADOS
  metadata: {
    raw: any,                         // Dados brutos
    tags: string[],                   // Tags do grupo
    category: string,                 // Categoria
    isPublic: boolean,                // Grupo público
    isVerified: boolean               // Grupo verificado
  },
  
  // 🎊 EVENTOS E ROLES
  events: {
    active: any[],                    // Eventos ativos
    completed: any[],                 // Eventos concluídos
    cancelled: any[]                  // Eventos cancelados
  },
  roles: {
    available: any[],                 // Roles disponíveis
    assigned: Record<string, string[]> // Roles atribuídos
  },
  
  // 🎨 STICKERS PERSONALIZADOS
  customStickers: {
    removeSticker: string,            // Sticker de remoção
    banSticker: string,               // Sticker de banimento
    muteSticker: string               // Sticker de mute
  },
  
  // 📈 HISTÓRICO DE MEMBROS
  memberHistory: [{
    participantId: string,            // ID do participante
    action: 'joined' | 'left',       // Ação realizada
    timestamp: Date,                  // Data/hora da ação
    groupId: string                   // ID do grupo
  }],
  
  // 📅 TIMESTAMPS
  createdAt: Date,                   // Data de criação
  updatedAt: Date,                    // Data de atualização
  lastSync: Date,                     // Última sincronização
  migratedAt: Date,                  // Data de migração
  migrationSource: string,           // Fonte da migração
  isActive: boolean                   // Status ativo
}
```

### **2. 👤 members_v2**
**Armazena informações dos membros dos grupos**

```typescript
{
  memberId: string,                   // ID único do membro
  groupId: string,                    // ID do grupo
  userId: string,                     // ID do usuário
  pushName: string,                  // Nome exibido
  displayName: string,                // Nome personalizado
  
  // 👑 PERMISSÕES
  role: 'member' | 'admin' | 'owner', // Papel no grupo
  isAdmin: boolean,                   // É administrador
  isOwner: boolean,                   // É dono
  
  // 📊 ESTATÍSTICAS DO MEMBRO
  stats: {
    messagesSent: number,             // Mensagens enviadas
    commandsExecuted: number,         // Comandos executados
    reactionsGiven: number,           // Reações dadas
    reactionsReceived: number,        // Reações recebidas
    lastActivity: Date,               // Última atividade
    joinDate: Date,                   // Data de entrada
    isActive: boolean                 // Membro ativo
  },
  
  // ⚙️ PREFERÊNCIAS
  preferences: {
    language: string,                 // Idioma preferido
    timezone: string,                 // Fuso horário
    notifications: boolean,           // Notificações ativas
    privacy: {
      showLastSeen: boolean,          // Mostrar último visto
      showProfilePic: boolean,        // Mostrar foto de perfil
      showStatus: boolean             // Mostrar status
    }
  },
  
  // 📅 TIMESTAMPS
  createdAt: Date,                   // Data de criação
  updatedAt: Date,                   // Data de atualização
  lastActivity: Date                 // Última atividade
}
```

### **3. 💬 messages_v2**
**Armazena todas as mensagens do sistema**

```typescript
{
  messageId: string,                  // ID único da mensagem
  groupId?: string,                   // ID do grupo (null se privado)
  from: string,                       // Remetente
  to: string,                         // Destinatário
  timestamp: Date,                    // Data/hora
  
  // 📝 CONTEÚDO DA MENSAGEM
  content: {
    type: string,                     // Tipo: text, image, video, audio, etc.
    text?: string,                    // Texto da mensagem
    media?: {                         // Metadados da mídia
      mime: string,                   // Tipo MIME
      filename: string,               // Nome do arquivo
      hash: string,                   // Hash do arquivo
      size: number,                   // Tamanho em bytes
      url?: string,                   // URL do arquivo
      thumbnail?: string,             // Miniatura
      duration?: number,              // Duração (áudio/vídeo)
      caption?: string,               // Legenda
      width?: number,                 // Largura (imagem/vídeo)
      height?: number                 // Altura (imagem/vídeo)
    },
    location?: {                      // Localização
      latitude: number,               // Latitude
      longitude: number,              // Longitude
      name?: string,                  // Nome do local
      address?: string                // Endereço
    },
    contact?: {                       // Contato
      name: string,                   // Nome do contato
      number: string,                 // Número do contato
      jid?: string                    // JID do contato
    },
    poll?: {                          // Enquete
      name: string,                   // Nome da enquete
      options: string[],              // Opções
      selectableCount: number,        // Quantidade selecionável
      allowMultipleAnswers: boolean   // Múltiplas respostas
    }
  },
  
  // 🔍 CONTEXTO DA MENSAGEM
  context: {
    isReply: boolean,                 // É resposta
    isForwarded: boolean,             // É encaminhada
    hasMedia: boolean,                // Tem mídia
    isGroupMessage: boolean,          // É mensagem de grupo
    isPrivateMessage: boolean,        // É mensagem privada
    isSticker: boolean,               // É sticker
    isLocation: boolean,              // É localização
    isContact: boolean,               // É contato
    isSystemMessage: boolean,         // É mensagem do sistema
    isFromBot: boolean,               // É do bot
    isCommand: boolean                // É comando
  },
  
  // 📊 METADADOS
  metadata: {
    personality: string,              // Personalidade usada
    aiGenerated: boolean,             // Gerada por IA
    commandExecuted?: string,         // Comando executado
    executionTime?: number,           // Tempo de execução
    success: boolean                  // Sucesso da operação
  },
  
  // 📅 TIMESTAMPS
  createdAt: Date,                   // Data de criação
  updatedAt: Date,                   // Data de atualização
  retentionPolicy: string            // Política de retenção
}
```

### **4. 📋 commandlogs_v2**
**Armazena logs de todos os comandos executados**

```typescript
{
  logId: string,                      // ID único do log
  commandName: string,                // Nome do comando
  groupId?: string,                   // ID do grupo
  userId: string,                      // ID do usuário
  timestamp: Date,                    // Data/hora da execução
  
  // 📊 RESULTADO DA EXECUÇÃO
  success: boolean,                   // Comando executado com sucesso
  executionTime: number,              // Tempo de execução em ms
  errorMessage?: string,              // Mensagem de erro (se houver)
  
  // 🔍 CONTEXTO
  isFromGroup: boolean,               // Executado em grupo
  isFromPrivate: boolean,            // Executado em privado
  userLevel: 'member' | 'admin' | 'owner', // Nível do usuário
  botLevel: 'member' | 'admin' | 'owner',  // Nível do bot
  
  // 📝 DADOS DO COMANDO
  commandData: {
    args: string[],                   // Argumentos passados
    flags: Record<string, any>,       // Flags utilizadas
    category: string,                 // Categoria do comando
    description: string               // Descrição do comando
  },
  
  // 📊 METADADOS
  metadata: {
    personality: string,              // Personalidade ativa
    aiUsed: boolean,                  // IA foi utilizada
    responseTime: number,             // Tempo de resposta
    cacheHit: boolean                 // Cache foi utilizado
  },
  
  // 📅 TIMESTAMPS
  createdAt: Date,                   // Data de criação
  updatedAt: Date                    // Data de atualização
}
```

### **5. 📊 statsdailies_v2**
**Armazena estatísticas agregadas por dia**

```typescript
{
  statsId: string,                    // ID único das estatísticas
  date: string,                       // Data (YYYY-MM-DD)
  groupId?: string,                   // ID do grupo (opcional)
  userId?: string,                    // ID do usuário (opcional)
  
  // 📈 ESTATÍSTICAS BÁSICAS
  messagesSent: number,               // Mensagens enviadas
  mediaSent: number,                  // Mídias enviadas
  reactionsReceived: number,          // Reações recebidas
  reactionsGiven: number,             // Reações dadas
  
  // 🤖 ESTATÍSTICAS DA AMANDA
  commandsExecuted: number,           // Comandos executados
  aiResponses: number,                // Respostas da IA
  stickersSent: number,               // Stickers enviados
  imagesSent: number,                 // Imagens enviadas
  videosSent: number,                 // Vídeos enviados
  audiosSent: number,                 // Áudios enviados
  documentsSent: number,              // Documentos enviados
  locationsSent: number,              // Localizações enviadas
  contactsSent: number,               // Contatos enviados
  
  // 📊 ESTATÍSTICAS DE ENGAJAMENTO
  engagement: {
    totalInteractions: number,        // Total de interações
    uniqueInteractors: number,        // Usuários únicos que interagiram
    averageResponseTime: number,      // Tempo médio de resposta
    peakActivityHour: number,         // Hora de pico de atividade
    mostActiveUser?: string,          // Usuário mais ativo
    mostUsedCommand?: string,         // Comando mais usado
    mostUsedPersonality?: string      // Personalidade mais usada
  },
  
  // 📊 ESTATÍSTICAS DE GRUPO (se aplicável)
  groupStats: {
    newMembers: number,               // Novos membros
    membersLeft: number,              // Membros que saíram
    adminsAdded: number,              // Admins adicionados
    adminsRemoved: number,            // Admins removidos
    welcomeMessagesSent: number,      // Mensagens de boas-vindas
    goodbyeMessagesSent: number       // Mensagens de despedida
  },
  
  // 📅 TIMESTAMPS
  createdAt: Date,                   // Data de criação
  updatedAt: Date                    // Data de atualização
}
```

### **6. 😊 reactions_v2**
**Armazena todas as reações às mensagens**

```typescript
{
  reactionId: string,                 // ID único da reação
  messageId: string,                  // ID da mensagem reagida
  groupId?: string,                   // ID do grupo
  reactorId: string,                  // ID de quem reagiu
  timestamp: Date,                    // Data/hora da reação
  
  // 😊 DADOS DA REAÇÃO
  emoji: string,                      // Emoji da reação
  reactionType: 'positive' | 'negative' | 'neutral' | 'custom', // Tipo
  isRemoved: boolean,                 // Reação foi removida
  
  // 🔍 CONTEXTO
  context: {
    isReply: boolean,                 // Mensagem é resposta
    isForwarded: boolean,             // Mensagem é encaminhada
    hasMedia: boolean,                // Mensagem tem mídia
    isFromBot: boolean,               // Mensagem é do bot
    isCommand: boolean                // Mensagem é comando
  },
  
  // 📊 METADADOS
  metadata: {
    personality: string,              // Personalidade ativa
    reactionCount: number,            // Quantidade de reações na mensagem
    isFirstReaction: boolean          // É a primeira reação
  },
  
  // 📅 TIMESTAMPS
  createdAt: Date,                   // Data de criação
  updatedAt: Date                    // Data de atualização
}
```

### **7. ⚠️ warnings_v2**
**Armazena advertências e punições**

```typescript
{
  warningId: string,                  // ID único da advertência
  groupId: string,                    // ID do grupo
  userId: string,                     // ID do usuário advertido
  adminId: string,                    // ID do admin que advertiu
  timestamp: Date,                    // Data/hora da advertência
  
  // ⚠️ DADOS DA ADVERTÊNCIA
  warningType: 'spam' | 'inappropriate' | 'flood' | 'fake' | 'link' | 'other', // Tipo
  reason: string,                     // Motivo da advertência
  severity: 'low' | 'medium' | 'high' | 'critical', // Severidade
  
  // 📊 PUNIÇÕES APLICADAS
  punishments: {
    muted: boolean,                   // Usuário foi mutado
    mutedDuration?: number,            // Duração do mute (minutos)
    kicked: boolean,                  // Usuário foi removido
    banned: boolean,                  // Usuário foi banido
    restricted: boolean               // Usuário foi restrito
  },
  
  // 📝 DETALHES ADICIONAIS
  details: {
    messageId?: string,               // ID da mensagem que causou a advertência
    evidence?: string,                // Evidência da infração
    notes?: string,                   // Notas adicionais
    appealStatus?: 'none' | 'pending' | 'approved' | 'rejected' // Status de apelação
  },
  
  // 📅 TIMESTAMPS
  createdAt: Date,                   // Data de criação
  updatedAt: Date                    // Data de atualização
}
```

---

## 📦 **SCHEMAS ORGANIZADOS (ADICIONAIS)**

### **8. 👤 users**
**Schema unificado para usuários**

```typescript
{
  id: string,                         // ID completo no WhatsApp
  number: string,                    // Número do telefone
  pushName?: string,                  // Nome exibido
  displayName?: string,               // Nome personalizado
  isBot: boolean,                    // Se for um bot
  isOwner: boolean,                  // Se é dono do bot
  isGlobalAdmin: boolean,            // Se é administrador global
  
  // 👤 PERFIL COMPLETO
  profile: {
    bio?: string,                    // Biografia
    profilePicUrl?: string,          // Foto de perfil
    lastSeen?: Date,                 // Última vez que foi visto
    status?: string,                 // Status personalizado
    location?: string,               // Localização
    birthDate?: Date,                // Data de nascimento
    age?: number,                    // Idade calculada
    gender?: string,                 // Gênero
    relationship?: string,           // Estado civil
    sexuality?: string,              // Sexualidade
    pronouns?: string[],             // Pronomes
    sign?: string,                   // Signo
    team?: string,                   // Time de futebol
    height?: number,                 // Altura
    instagram?: string,              // Instagram
    curiosity?: string[]             // Curiosidades
  },
  
  // ⚙️ CONFIGURAÇÕES
  preferences: {
    language: string,                // Idioma preferido
    timezone: string,                // Fuso horário
    notifications: boolean,          // Notificações ativas
    privacy: {
      showLastSeen: boolean,         // Mostrar último visto
      showProfilePic: boolean,       // Mostrar foto de perfil
      showStatus: boolean            // Mostrar status
    }
  },
  
  // 📊 ESTATÍSTICAS GLOBAIS
  globalStats: {
    totalMessages: number,            // Total de mensagens
    totalGroups: number,              // Total de grupos
    totalCommands: number,            // Total de comandos
    joinDate: Date,                  // Data de entrada
    lastActivity: Date,              // Última atividade
    isActive: boolean               // Usuário ativo
  }
}
```

### **9. 📊 analytics**
**Schema para análises avançadas**

```typescript
{
  analyticsId: string,                // ID único da análise
  type: 'daily' | 'weekly' | 'monthly' | 'yearly', // Tipo de análise
  period: string,                     // Período analisado
  groupId?: string,                   // ID do grupo (opcional)
  
  // 📈 MÉTRICAS DE USO
  usageMetrics: {
    totalUsers: number,               // Total de usuários
    activeUsers: number,              // Usuários ativos
    newUsers: number,                 // Novos usuários
    returningUsers: number,           // Usuários que retornaram
    averageSessionDuration: number,   // Duração média da sessão
    peakConcurrentUsers: number       // Pico de usuários simultâneos
  },
  
  // 🤖 MÉTRICAS DA IA
  aiMetrics: {
    totalResponses: number,           // Total de respostas da IA
    averageResponseTime: number,      // Tempo médio de resposta
    mostUsedPersonality: string,      // Personalidade mais usada
    satisfactionScore: number,       // Score de satisfação
    errorRate: number                 // Taxa de erro
  },
  
  // 📱 MÉTRICAS DE GRUPO
  groupMetrics: {
    totalGroups: number,              // Total de grupos
    activeGroups: number,             // Grupos ativos
    newGroups: number,                // Novos grupos
    averageGroupSize: number,         // Tamanho médio dos grupos
    groupsWithWelcome: number,        // Grupos com boas-vindas
    groupsWithAI: number              // Grupos com IA ativa
  },
  
  // 📊 MÉTRICAS DE COMANDOS
  commandMetrics: {
    totalCommands: number,            // Total de comandos
    mostUsedCommand: string,          // Comando mais usado
    averageExecutionTime: number,     // Tempo médio de execução
    successRate: number,              // Taxa de sucesso
    errorRate: number                 // Taxa de erro
  }
}
```

---

## 🔍 **TIPOS DE DADOS SUPORTADOS**

### **📱 Tipos de Mensagem:**
- `text` - Texto simples
- `image` - Imagens
- `video` - Vídeos
- `audio` - Áudios
- `document` - Documentos
- `sticker` - Stickers
- `location` - Localizações
- `contact` - Contatos
- `reaction` - Reações
- `system` - Mensagens do sistema
- `notification` - Notificações
- `group_invite` - Convites de grupo
- `call` - Chamadas
- `poll` - Enquetes
- `list` - Listas
- `button` - Botões

### **🎭 Personalidades Disponíveis (28+):**
- `padrao` - Personalidade padrão
- `amante` - Personalidade amante
- `casada` - Personalidade casada
- `desviada` - Personalidade desviada
- `macumbeira` - Personalidade macumbeira
- `cartomante` - Personalidade cartomante
- `astrologa` - Personalidade astróloga
- `coach_quantica` - Personalidade coach quântica
- `anitta` - Personalidade Anitta
- `patroa` - Personalidade patroa
- `policial` - Personalidade policial
- `faria_limer` - Personalidade Faria Limer
- `dr_fritz` - Personalidade Dr. Fritz
- `crente` - Personalidade crente
- `nerd` - Personalidade nerd
- `tia` - Personalidade tia
- `morty` - Personalidade Morty
- `fofoqueira` - Personalidade fofoqueira
- `cupido` - Personalidade cupido
- `dona_do_jogo` - Personalidade dona do jogo
- `tim_vendas` - Personalidade Tim Vendas
- `submissa` - Personalidade submissa
- `group` - Personalidade de grupo
- `default` - Personalidade padrão
- `sys_light` - Personalidade sistema light
- `private` - Personalidade privada

### **📋 Categorias de Comandos:**
- `admin` - Comandos de administração
- `user` - Comandos de usuário
- `owner` - Comandos de dono
- `utility` - Comandos utilitários
- `entertainment` - Comandos de entretenimento
- `music` - Comandos de música
- `download` - Comandos de download
- `ai` - Comandos de IA
- `brincadeiras` - Comandos de brincadeiras
- `misc` - Comandos diversos
- `info` - Comandos de informação
- `general` - Comandos gerais
- `utils` - Comandos utilitários

---

## 📊 **ESTATÍSTICAS E MÉTRICAS**

### **📈 Métricas Principais:**
- **Total de grupos**: Quantidade de grupos cadastrados
- **Grupos ativos**: Grupos com atividade recente
- **Total de usuários**: Quantidade de usuários únicos
- **Usuários ativos**: Usuários com atividade recente
- **Total de mensagens**: Quantidade total de mensagens
- **Comandos executados**: Quantidade de comandos executados
- **Respostas da IA**: Quantidade de respostas geradas pela IA

### **📊 Métricas de Engajamento:**
- **Interações totais**: Total de interações do usuário
- **Usuários únicos**: Usuários que interagiram
- **Tempo médio de resposta**: Tempo médio para responder
- **Hora de pico**: Horário de maior atividade
- **Usuário mais ativo**: Usuário com mais interações
- **Comando mais usado**: Comando mais executado
- **Personalidade mais usada**: Personalidade mais utilizada

---

## 🔧 **FUNCIONALIDADES AVANÇADAS**

### **🔄 Sistema de Migração:**
- Migração automática de dados antigos
- Backup antes da migração
- Rollback em caso de erro
- Validação de integridade dos dados

### **📊 Sistema de Analytics:**
- Análises diárias, semanais, mensais e anuais
- Métricas de performance em tempo real
- Relatórios automáticos
- Dashboards personalizados

### **🛡️ Sistema de Segurança:**
- Validação de dados antes de salvar
- Sanitização de inputs
- Logs de auditoria
- Backup automático

### **⚡ Sistema de Performance:**
- Índices otimizados para consultas rápidas
- Cache inteligente para reduzir consultas
- Compressão de dados para reduzir tráfego
- Pool de conexões para múltiplas operações

---

## 🎯 **RESUMO DAS INFORMAÇÕES**

### **📦 Collections Principais:**
1. **groups_v2** - Informações completas dos grupos
2. **members_v2** - Informações dos membros
3. **messages_v2** - Todas as mensagens do sistema
4. **commandlogs_v2** - Logs de comandos executados
5. **statsdailies_v2** - Estatísticas agregadas por dia
6. **reactions_v2** - Reações às mensagens
7. **warnings_v2** - Advertências e punições

### **📊 Schemas Organizados:**
8. **users** - Schema unificado para usuários
9. **analytics** - Análises avançadas

### **🔍 Tipos de Dados:**
- **15 tipos de mensagem** diferentes
- **28+ personalidades** da IA
- **13 categorias** de comandos
- **4 tipos de reação** diferentes
- **6 níveis de severidade** para advertências

### **📈 Métricas Disponíveis:**
- **Métricas básicas**: Mensagens, comandos, usuários, grupos
- **Métricas de engajamento**: Interações, tempo de resposta, atividade
- **Métricas da IA**: Respostas, personalidades, satisfação
- **Métricas de grupo**: Tamanho, atividade, configurações

---

## 🎉 **CONCLUSÃO**

O banco de dados MongoDB Atlas do Amanda Bot V3.2 é uma **estrutura completa e robusta** que armazena:

✅ **Informações detalhadas** de grupos, membros e mensagens  
✅ **Logs completos** de comandos e atividades  
✅ **Estatísticas avançadas** de uso e engajamento  
✅ **Configurações personalizadas** por grupo  
✅ **Sistema de personalidades** com 28+ opções  
✅ **Métricas de performance** em tempo real  
✅ **Sistema de segurança** com validações  
✅ **Backup automático** e migração de dados  

**O banco está completamente estruturado e otimizado para suportar todas as funcionalidades do Amanda Bot V3.2!**
