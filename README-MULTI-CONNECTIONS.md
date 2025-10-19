# 🚀 Amanda Bot V3.2 - Sistema de Múltiplas Conexões

## 📋 Visão Geral

O Amanda Bot V3.2 agora suporta **múltiplas conexões WhatsApp** simultâneas, buscando automaticamente as credenciais de cada conexão na pasta `chaves`.

## 🔧 Como Funciona

### 1. **Estrutura de Pastas**
```
D:\LINK\chaves\
├── auth_bot1\     # Credenciais do Bot 1
├── auth_bot2\     # Credenciais do Bot 2
├── auth_bot3\     # Credenciais do Bot 3
├── auth_bot4\     # Credenciais do Bot 4
├── auth_bot5\     # Credenciais do Bot 5
├── auth_bot6\     # Credenciais do Bot 6
├── auth_bot7\     # Credenciais do Bot 7
└── auth_bot8\     # Credenciais do Bot 8
```

### 2. **Auto-Discovery**
- O sistema **automaticamente** detecta todas as pastas `auth_bot*` na pasta `chaves`
- Cada pasta representa uma conexão WhatsApp independente
- As credenciais são carregadas automaticamente de cada pasta

### 3. **Fallback Inteligente**
- Se a pasta `chaves` não existir, usa `auth_info_baileys` padrão
- Se não encontrar pastas `auth_bot*`, cria uma conexão padrão
- Sistema robusto com tratamento de erros

## 🚀 Como Usar

### **Opção 1: Teste Rápido (JavaScript)**
```bash
node test-multi-bot.js
```

### **Opção 2: Teste TypeScript**
```bash
npm run build
ts-node -r tsconfig-paths/register src/scripts/test-multi-bot.ts
```

### **Opção 3: Bot Completo**
```bash
npm run build
npm start
```

## 📱 Processo de Conexão

1. **Inicialização**: O sistema detecta todas as pastas `auth_bot*`
2. **QR Codes**: Para cada bot sem credenciais, um QR code é gerado
3. **Escaneamento**: Escaneie cada QR code com o WhatsApp correspondente
4. **Conexão**: Cada bot se conecta independentemente
5. **Monitoramento**: Sistema monitora todas as conexões em tempo real

## 🔍 Exemplo de Saída

```
🚀 [AMANDA BOT V3.2] Iniciando teste de múltiplas conexões...

📋 [AMANDA BOT] Conexões disponíveis:
   - 1: Bot 1
     📁 Pasta: D:\LINK\chaves\auth_bot1
     🔌 Status: Inativa
     📱 Conectada: Não

   - 2: Bot 2
     📁 Pasta: D:\LINK\chaves\auth_bot2
     🔌 Status: Inativa
     📱 Conectada: Não

🚀 [AMANDA BOT] Iniciando 8 conexões...

🔐 [Bot 1] QR CODE GERADO - ESCANEIE COM SEU WHATSAPP
════════════════════════════════════════════════════════
📱 CONEXÃO: Bot 1
1. Abra o WhatsApp no seu celular
2. Toque em ⋮ (três pontos) > Dispositivos conectados
3. Toque em "Conectar um dispositivo"
4. Escaneie o QR Code abaixo:
════════════════════════════════════════════════════════
[QR CODE AQUI]
════════════════════════════════════════════════════════
⏳ Aguardando escaneamento para Bot 1...
════════════════════════════════════════════════════════

🎉 [Bot 1] Conectado ao WhatsApp!
🎉 [Bot 2] Conectado ao WhatsApp!

📊 [AMANDA BOT] Estatísticas das conexões:
   📈 Total: 8
   🔌 Ativas: 8
   ✅ Conectadas: 2

📋 [AMANDA BOT] Status detalhado:
   Bot 1: ✅ Conectado (14:30:25)
   Bot 2: ✅ Conectado (14:30:28)
   Bot 3: ❌ Desconectado
   Bot 4: ❌ Desconectado
   Bot 5: ❌ Desconectado
   Bot 6: ❌ Desconectado
   Bot 7: ❌ Desconectado
   Bot 8: ❌ Desconectado
```

## ⚙️ Configuração Avançada

### **Personalizar Caminho da Pasta Chaves**
Edite o arquivo `src/services/MultiConnectionManager.ts`:

```typescript
// Linha 45 - Alterar o caminho da pasta chaves
const chavesPath = path.join(process.cwd(), '..', 'chaves');
// Para: const chavesPath = 'C:\\SEU\\CAMINHO\\chaves';
```

### **Ajustar Tentativas de Reconexão**
```typescript
// Linhas 25-27 - Configurar reconexão
private maxReconnectAttempts = 10;        // Máximo de tentativas
private baseReconnectDelay = 5000;         // Delay inicial (5s)
private maxReconnectDelay = 30000;         // Delay máximo (30s)
```

## 🔧 Funcionalidades

### **MultiConnectionManager**
- ✅ Auto-discovery de credenciais
- ✅ Múltiplas conexões simultâneas
- ✅ Reconexão automática
- ✅ Monitoramento em tempo real
- ✅ QR codes individuais
- ✅ Salvamento automático de credenciais
- ✅ Shutdown gracioso

### **Recursos Avançados**
- 🔄 Reconexão inteligente com backoff exponencial
- 📊 Estatísticas detalhadas de cada conexão
- 🛡️ Tratamento robusto de erros
- 💾 Salvamento automático de credenciais
- 🔍 Monitoramento contínuo de status

## 🚨 Solução de Problemas

### **Problema: Pasta chaves não encontrada**
```
⚠️ [MultiConnectionManager] Pasta chaves não encontrada, usando auth_info_baileys padrão
```
**Solução**: Crie a pasta `chaves` com as subpastas `auth_bot1`, `auth_bot2`, etc.

### **Problema: QR code não aparece**
```
⏳ Aguardando escaneamento para Bot X...
```
**Solução**: Aguarde alguns segundos, o QR code será regenerado automaticamente.

### **Problema: Conexão não estabelece**
```
❌ [Bot X] Máximo de tentativas de reconexão atingido
```
**Solução**: Verifique a conexão de internet e tente reiniciar o bot.

## 📞 Suporte

Para dúvidas ou problemas:
1. Verifique se a pasta `chaves` existe e tem as subpastas corretas
2. Confirme que o caminho está correto no código
3. Verifique as permissões de leitura/escrita nas pastas
4. Teste com uma conexão por vez para isolar problemas

---

**🎉 Amanda Bot V3.2 - Sistema de Múltiplas Conexões funcionando perfeitamente!**
