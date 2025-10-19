# 📱 Sistema de Gerenciamento de Conexões WhatsApp - Amanda Bot V3.2

## 🎯 Visão Geral

O sistema de gerenciamento de conexões permite controlar múltiplas instâncias do Amanda Bot V3.2, cada uma conectada a um número diferente do WhatsApp. Isso permite:

- ✅ Gerenciar múltiplos bots simultaneamente
- ✅ Organizar grupos por número de bot
- ✅ Gerar QR codes para novas conexões
- ✅ Monitorar status de todas as conexões
- ✅ Dashboard visual para controle total

## 🏗️ Arquitetura do Sistema

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Dashboard     │    │ Connection       │    │   QR Generator   │
│   (Frontend)    │◄──►│ Manager          │◄──►│                 │
│                 │    │ (API Server)     │    │                 │
└─────────────────┘    └──────────────────┘    └─────────────────┘
         │                       │                       │
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Group         │    │   Bot Instance   │    │   Auth Info     │
│   Tracker       │    │   (Per Number)  │    │   (Per Number)  │
│                 │    │                 │    │                 │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

## 🚀 Como Usar

### 1. Instalação das Dependências

```bash
npm install
```

### 2. Iniciar o Sistema de Conexões

```bash
# Opção 1: Interface CLI completa
npm run connections:manage

# Opção 2: Apenas o Connection Manager (API)
npm run connections:start

# Opção 3: Integração com bot principal
npm run connections:integrate
```

### 3. Acessar o Dashboard

1. Inicie o Connection Manager:
   ```bash
   npm run connections:start
   ```

2. Inicie o Dashboard:
   ```bash
   cd dashboard
   npm run dev
   ```

3. Acesse: `http://localhost:3000`

## 📋 Funcionalidades

### 🔗 Gerenciamento de Conexões

- **Criar Nova Conexão**: Adicionar novo número do WhatsApp
- **Iniciar/Parar Conexões**: Controlar status das conexões
- **Gerar QR Codes**: Para autenticação de novos números
- **Monitorar Status**: Ver conexões ativas, conectando, etc.

### 📱 Rastreamento de Grupos

- **Organizar por Número**: Cada grupo vinculado ao seu bot
- **Estatísticas**: Total de grupos e participantes por conexão
- **Sincronização**: Atualização automática com o banco de dados

### 🎛️ Dashboard Visual

- **Visão Geral**: Status de todas as conexões
- **Controle Total**: Iniciar, parar, deletar conexões
- **Estatísticas**: Métricas em tempo real
- **QR Codes**: Visualização e geração de códigos

## 🛠️ Scripts Disponíveis

### Scripts Principais

```bash
# Gerenciar conexões (CLI interativo)
npm run connections:manage

# Iniciar Connection Manager (API)
npm run connections:start

# Integrar com bot principal
npm run connections:integrate

# Rastrear grupos
npm run groups:track
```

### Scripts de QR Code

```bash
# Gerar QR code para conexão
npm run qr:generate <connectionId> <phoneNumber>

# Exibir QR code existente
npm run qr:display <connectionId>

# Limpar QR codes expirados
npm run qr:cleanup
```

## 📊 Estrutura de Dados

### WhatsAppConnection
```typescript
interface WhatsAppConnection {
  id: string;                    // ID único da conexão
  phoneNumber: string;           // Número do WhatsApp
  name: string;                  // Nome da conexão
  status: 'disconnected' | 'connecting' | 'connected' | 'qr_required';
  qrCode?: string;               // QR code para autenticação
  groups: GroupInfo[];          // Grupos desta conexão
  createdAt: Date;              // Data de criação
  lastActivity: Date;           // Última atividade
  terminalPid?: number;         // PID do processo
  isActive: boolean;            // Se está ativa
}
```

### ConnectionStats
```typescript
interface ConnectionStats {
  totalConnections: number;      // Total de conexões
  activeConnections: number;     // Conexões ativas
  totalGroups: number;          // Total de grupos
  totalUsers: number;           // Total de usuários
  connectionsByStatus: {         // Status das conexões
    connected: number;
    disconnected: number;
    connecting: number;
    qr_required: number;
  };
}
```

## 🔧 Configuração

### Variáveis de Ambiente

```env
# Connection Manager
CONNECTION_MANAGER_PORT=3001

# Dashboard
NEXT_PUBLIC_API_URL=http://localhost:3001

# Bot Principal
CONNECTION_ID=conn-123
PHONE_NUMBER=5511999999999
AUTH_DIR=./auth_info_baileys/conn-123
```

### Estrutura de Diretórios

```
AmandaV32/
├── auth_info_baileys/          # Auth info por conexão
│   ├── conn-123/              # Auth da conexão 123
│   └── conn-456/              # Auth da conexão 456
├── store_data/                # Dados do sistema
│   ├── connections.json   # Conexões
│   ├── group_tracking.json  # Rastreamento de grupos
│   └── qr_codes/            # QR codes gerados
├── scripts/                   # Scripts de gerenciamento
│   ├── connection-manager.js  # API do sistema
│   ├── qr-generator.js       # Gerador de QR
│   ├── group-tracker.js     # Rastreamento de grupos
│   └── manage-connections.js # CLI principal
└── dashboard/                # Interface web
    ├── src/
    │   ├── components/
    │   │   └── ConnectionsManager.tsx
    │   └── types/
    │       └── dashboard.ts
    └── package.json
```

## 🎮 Interface CLI

### Menu Principal
```
🚀 Amanda Bot V3.2 - Gerenciador de Conexões
===============================================

📱 Menu Principal:
1. Gerenciar Conexões
2. Gerenciar Grupos  
3. Estatísticas
4. Iniciar Connection Manager
5. Sair
```

### Gerenciar Conexões
```
🔗 Gerenciar Conexões:
1. Listar conexões
2. Criar nova conexão
3. Iniciar conexão
4. Parar conexão
5. Deletar conexão
6. Voltar
```

## 🌐 API Endpoints

### Connection Manager (Porta 3001)

```http
GET    /connections              # Listar conexões
GET    /connections/stats         # Estatísticas
POST   /connections              # Criar conexão
POST   /connections/:id/start    # Iniciar conexão
POST   /connections/:id/stop      # Parar conexão
DELETE /connections/:id          # Deletar conexão
```

### Exemplo de Uso da API

```javascript
// Criar nova conexão
const response = await fetch('http://localhost:3001/connections', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    phoneNumber: '5511999999999',
    name: 'Bot Principal'
  })
});

// Iniciar conexão
await fetch('http://localhost:3001/connections/conn-123/start', {
  method: 'POST'
});

// Obter estatísticas
const stats = await fetch('http://localhost:3001/connections/stats')
  .then(res => res.json());
```

## 🔄 Fluxo de Trabalho

### 1. Criar Nova Conexão
1. Acesse o dashboard ou use a CLI
2. Clique em "Nova Conexão"
3. Informe nome e número do WhatsApp
4. A conexão é criada com status "disconnected"

### 2. Iniciar Conexão
1. Selecione a conexão desejada
2. Clique em "Iniciar"
3. O sistema inicia o bot para este número
4. Se necessário, um QR code será gerado

### 3. Escanear QR Code
1. Abra o WhatsApp no celular
2. Vá em "Dispositivos Conectados"
3. Escaneie o QR code exibido
4. A conexão mudará para "connected"

### 4. Monitorar Grupos
1. O sistema automaticamente detecta grupos
2. Cada grupo é vinculado à sua conexão
3. Estatísticas são atualizadas em tempo real

## 🚨 Solução de Problemas

### Conexão não inicia
- Verifique se o número está correto
- Confirme se não há outra instância rodando
- Verifique os logs do processo

### QR Code não aparece
- Aguarde alguns segundos
- Verifique se o processo está rodando
- Use `npm run qr:display <connectionId>`

### Dashboard não carrega
- Confirme se o Connection Manager está rodando
- Verifique a porta 3001
- Confirme se o dashboard está na porta 3000

### Grupos não aparecem
- Execute `npm run groups:track sync`
- Verifique se a conexão está ativa
- Confirme se o bot está nos grupos

## 📈 Monitoramento

### Logs do Sistema
```bash
# Logs do Connection Manager
tail -f logs/connection-manager.log

# Logs de uma conexão específica
tail -f logs/connection-conn-123.log
```

### Métricas Importantes
- **Conexões Ativas**: Número de bots conectados
- **Grupos por Conexão**: Distribuição de grupos
- **Tempo de Resposta**: Performance das conexões
- **Taxa de Erro**: Problemas de conexão

## 🔐 Segurança

### Isolamento de Dados
- Cada conexão tem seu próprio `auth_info_baileys`
- Dados são armazenados separadamente
- Não há interferência entre conexões

### Controle de Acesso
- API protegida por CORS
- Validação de entrada
- Rate limiting implementado

## 🚀 Próximos Passos

1. **Integração com MongoDB**: Sincronização automática
2. **Notificações**: Alertas de status
3. **Backup Automático**: Preservação de dados
4. **Load Balancing**: Distribuição de carga
5. **Métricas Avançadas**: Grafana/Prometheus

---

## 📞 Suporte

Para dúvidas ou problemas:
1. Verifique os logs do sistema
2. Consulte a documentação
3. Execute os testes de diagnóstico
4. Abra uma issue no repositório

**Sistema desenvolvido para Amanda Bot V3.2 - Mantenha sempre a consistência e arquitetura modular! 🤖**
