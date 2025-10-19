# 🔄 Sistema de Conexão Persistente com Baileys

## 📋 Visão Geral

Este sistema implementa as melhores práticas de conexão persistente com a biblioteca Baileys, baseado na documentação oficial e experiências de produção. O sistema garante:

- ✅ Reconexão automática em caso de falhas
- ✅ Persistência de sessão em arquivo local ou MongoDB Atlas
- ✅ Backup automático de credenciais
- ✅ Monitoramento de saúde da conexão
- ✅ Estatísticas detalhadas de performance

## 🏗️ Arquitetura

### Componentes Principais

1. **PersistentConnectionManager**: Gerencia a conexão principal com WhatsApp
2. **MongoSessionManager**: Gerencia persistência de sessões no MongoDB Atlas
3. **BotV2**: Integração com o sistema existente do bot

### Fluxo de Funcionamento

```mermaid
graph TD
    A[Inicialização] --> B{MongoDB Disponível?}
    B -->|Sim| C[Configurar MongoDB]
    B -->|Não| D[Usar Arquivo Local]
    C --> E[Inicializar Conexão Persistente]
    D --> E
    E --> F[Configurar Event Handlers]
    F --> G[Iniciar Monitoramento]
    G --> H[Bot Pronto]
    
    I[Desconexão] --> J[Detectar Motivo]
    J --> K{Reconectar?}
    K -->|Sim| L[Delay Exponencial]
    K -->|Não| M[Aguardar 2min]
    L --> E
    M --> E
```

## 🚀 Configuração

### 1. Variáveis de Ambiente

Crie um arquivo `.env` com as seguintes configurações:

```env
# MongoDB Atlas (opcional)
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/
MONGODB_DB_NAME=whatsapp_bot

# Configurações de sessão
WHATSAPP_SESSION_FILE=./auth_info.json
WHATSAPP_AUTH_DIR=./auth_info_baileys

# Configurações de reconexão
WHATSAPP_MAX_RECONNECT_ATTEMPTS=10
WHATSAPP_BASE_RECONNECT_DELAY=500
WHATSAPP_MAX_RECONNECT_DELAY=10000

# Configurações de timeout
WHATSAPP_CONNECT_TIMEOUT=120000
WHATSAPP_KEEP_ALIVE_INTERVAL=60000
WHATSAPP_RETRY_DELAY=2000
WHATSAPP_QUERY_TIMEOUT=30000
```

### 2. Configuração do MongoDB Atlas

Se você quiser usar MongoDB Atlas para persistência:

1. Crie uma conta no [MongoDB Atlas](https://www.mongodb.com/atlas)
2. Crie um cluster gratuito
3. Configure as credenciais de acesso
4. Adicione a string de conexão no `.env`

### 3. Instalação de Dependências

```bash
npm install mongodb @whiskeysockets/baileys
```

## 📖 Uso Básico

### Conexão Simples com Arquivo Local

```typescript
import { PersistentConnectionManager } from './src/services/PersistentConnectionManager';

const config = {
  useMongoDB: false,
  sessionFile: './auth_info.json',
  maxReconnectAttempts: 10,
  baseReconnectDelay: 500,
  maxReconnectDelay: 10000,
  connectTimeoutMs: 120000,
  keepAliveIntervalMs: 60000,
  retryRequestDelayMs: 2000,
  defaultQueryTimeoutMs: 30000,
  enableBackup: true,
  backupInterval: 300000 // 5 minutos
};

const connection = new PersistentConnectionManager(config);

// Configurar callbacks
connection.setCallbacks({
  onConnectionUpdate: (update) => {
    console.log('Conexão:', update.connection);
  },
  onMessageReceived: (message) => {
    console.log('Mensagem recebida:', message.key.remoteJid);
  },
  onQRGenerated: (qr) => {
    console.log('QR Code gerado - escaneie com seu WhatsApp');
  }
});

// Inicializar
await connection.initialize();
```

### Conexão com MongoDB Atlas

```typescript
import { PersistentConnectionManager } from './src/services/PersistentConnectionManager';
import { MongoSessionManager } from './src/services/MongoSessionManager';

// Configurar MongoDB
const mongoConfig = {
  uri: process.env.MONGODB_URI,
  dbName: 'whatsapp_bot',
  sessionCollection: 'sessions',
  backupCollection: 'session_backups',
  enableBackup: true,
  backupInterval: 300000,
  maxBackups: 10
};

const mongoManager = new MongoSessionManager(mongoConfig);
await mongoManager.initialize();

// Configurar conexão
const connectionConfig = {
  useMongoDB: true,
  mongoUri: process.env.MONGODB_URI,
  mongoDbName: 'whatsapp_bot',
  sessionCollection: 'sessions',
  // ... outras configurações
};

const connection = new PersistentConnectionManager(connectionConfig);
await connection.initialize();
```

## 🔧 Integração com BotV2

O sistema já está integrado ao `BotV2.ts`. Para usar:

1. Configure as variáveis de ambiente
2. O sistema detectará automaticamente se MongoDB está disponível
3. Usará MongoDB se disponível, senão usará arquivo local
4. Reconexão automática está habilitada por padrão

```typescript
// O BotV2 já usa o sistema automaticamente
const bot = new BotV2(healthServer, messageHandler, welcomeService);
await bot.start(); // Usa conexão persistente automaticamente
```

## 📊 Monitoramento e Estatísticas

### Obter Estatísticas

```typescript
const stats = bot.getStats();
console.log('Estatísticas:', {
  uptime: stats.uptime,
  messagesProcessed: stats.messagesProcessed,
  errors: stats.errors,
  errorRate: stats.errorRate,
  isOnline: stats.isOnline,
  persistentConnection: stats.persistentConnection,
  mongoSession: stats.mongoSession
});
```

### Estatísticas da Conexão Persistente

```typescript
const connectionStats = connection.getStats();
console.log('Conexão:', {
  isConnected: connectionStats.isConnected,
  reconnectAttempts: connectionStats.reconnectAttempts,
  totalUptime: connectionStats.totalUptime,
  connectionCount: connectionStats.connectionCount,
  errors: connectionStats.errors
});
```

### Estatísticas do MongoDB

```typescript
const mongoStats = await mongoManager.getSessionStats();
console.log('MongoDB:', {
  totalSessions: mongoStats.totalSessions,
  activeSessions: mongoStats.activeSessions,
  totalBackups: mongoStats.totalBackups,
  lastActivity: mongoStats.lastActivity
});
```

## 🔄 Recursos de Reconexão

### Tipos de Desconexão Tratados

- **401 (Unauthorized)**: Auth expirado - reconecta automaticamente
- **Connection Closed**: Conexão fechada - reconecta automaticamente
- **Connection Lost**: Conexão perdida - reconecta automaticamente
- **Restart Required**: Reinício necessário - reconecta automaticamente
- **Logged Out**: Logout manual - aguarda 2 minutos antes de tentar

### Delay Exponencial

O sistema usa delay exponencial para reconexão:

```typescript
delay = Math.min(
  baseReconnectDelay * Math.pow(2, attempt - 1),
  maxReconnectDelay
);
```

### Forçar Reconexão

```typescript
await bot.forceReconnect();
// ou
await connection.forceReconnect();
```

## 💾 Sistema de Backup

### Backup Automático

- Backup a cada 5 minutos (configurável)
- Mantém até 10 backups por sessão (configurável)
- Backup em MongoDB ou arquivo local

### Backup Manual

```typescript
// Backup de sessão específica
await mongoManager.createBackup('session-id', 'manual');

// Restaurar de backup
await mongoManager.restoreFromBackup('session-id');
```

### Gerenciar Backups

```typescript
// Listar sessões
const sessions = await mongoManager.listSessions();

// Remover sessão
await mongoManager.deleteSession('session-id');
```

## 🛠️ Solução de Problemas

### Problemas Comuns

1. **Erro de conexão MongoDB**
   - Verifique a string de conexão
   - Confirme que o IP está na whitelist
   - Verifique as credenciais

2. **QR Code não aparece**
   - Verifique se não há sessão salva
   - Delete o arquivo `auth_info.json` se necessário
   - Verifique os logs de erro

3. **Reconexão infinita**
   - Verifique os logs para identificar o motivo
   - Ajuste as configurações de timeout
   - Considere usar MongoDB para persistência mais robusta

### Logs Úteis

```bash
# Ver logs de conexão
grep "PersistentConnection" logs/combined.log

# Ver logs de reconexão
grep "reconexão" logs/combined.log

# Ver logs de MongoDB
grep "MongoSessionManager" logs/combined.log
```

## 🔒 Segurança

### Boas Práticas

1. **Nunca commite credenciais**
   - Use arquivos `.env` e `.gitignore`
   - Use variáveis de ambiente em produção

2. **Backup regular**
   - Configure backup automático
   - Teste restauração periodicamente

3. **Monitoramento**
   - Configure alertas para falhas de conexão
   - Monitore estatísticas regularmente

### Configurações de Segurança

```typescript
const secureConfig = {
  // Timeouts maiores para estabilidade
  connectTimeoutMs: 180000,
  keepAliveIntervalMs: 30000,
  
  // Mais tentativas de reconexão
  maxReconnectAttempts: 15,
  
  // Backup mais frequente
  backupInterval: 300000, // 5 minutos
  
  // MongoDB com SSL
  mongoOptions: {
    ssl: true,
    sslValidate: true
  }
};
```

## 📈 Performance

### Otimizações Implementadas

1. **Conexão persistente**: Evita reconexões desnecessárias
2. **Backup inteligente**: Só faz backup quando necessário
3. **Delay exponencial**: Evita spam de reconexão
4. **Cache de sessão**: Reduz acesso ao banco
5. **Logs otimizados**: Reduz overhead de logging

### Métricas de Performance

- **Tempo de inicialização**: ~5-10 segundos
- **Tempo de reconexão**: ~2-5 segundos
- **Overhead de backup**: <1% CPU
- **Uso de memória**: ~50MB adicional

## 🚀 Exemplos Práticos

Veja o arquivo `examples/persistent-connection-example.ts` para exemplos completos de uso.

### Executar Exemplos

```bash
# Exemplo local
npm run example:local

# Exemplo MongoDB
npm run example:mongodb

# Exemplo completo
npm run example:complete
```

## 📚 Referências

- [Documentação Baileys](https://github.com/WhiskeySockets/Baileys)
- [MongoDB Atlas](https://www.mongodb.com/atlas)
- [Node.js Best Practices](https://github.com/goldbergyoni/nodebestpractices)

## 🤝 Contribuição

Para contribuir com melhorias:

1. Fork o repositório
2. Crie uma branch para sua feature
3. Implemente as melhorias
4. Adicione testes
5. Submeta um Pull Request

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo LICENSE para detalhes.
