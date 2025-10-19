# 📱 Documentação: Manutenção de Conexão WhatsApp - Sistema Atendechat

## 🎯 **Problema Identificado**
Seu bot está caindo após 40 minutos a 1 hora, mesmo parecendo conectado. Este documento explica **TODOS** os mecanismos que o sistema usa para manter a conexão ativa e persistente.

---

## 🔧 **1. SISTEMA DE AUTENTICAÇÃO PERSISTENTE**

### **1.1 Armazenamento de Estado de Autenticação**
```typescript
// Arquivo: backend/src/helpers/authState.ts
const saveState = async () => {
  await whatsapp.update({
    session: JSON.stringify({ creds, keys }, BufferJSON.replacer, 0)
  });
};
```

**O que faz:**
- Salva **credenciais** e **chaves de autenticação** no banco de dados
- Permite reconectar **SEM** precisar escanear QR Code novamente
- Mantém sessão ativa por **DIAS** sem intervenção

### **1.2 Recuperação de Estado**
```typescript
if (whatsapp.session && whatsapp.session !== null) {
  const result = JSON.parse(whatsapp.session, BufferJSON.reviver);
  creds = result.creds;
  keys = result.keys;
} else {
  creds = initAuthCreds();
  keys = {};
}
```

**O que faz:**
- Recupera credenciais salvas do banco
- Reconecta automaticamente usando dados salvos
- **NÃO** precisa de QR Code se já autenticado

---

## 🔄 **2. SISTEMA DE RECONEXÃO AUTOMÁTICA**

### **2.1 Detecção de Desconexão**
```typescript
// Arquivo: backend/src/libs/wbot.ts
wsocket.ev.on("connection.update", async ({ connection, lastDisconnect, qr }) => {
  if (connection === "close") {
    // Lógica de reconexão automática
    setTimeout(
      () => StartWhatsAppSession(whatsapp, whatsapp.companyId),
      2000
    );
  }
});
```

**O que faz:**
- Detecta quando conexão cai
- **Reconecta automaticamente** em 2 segundos
- **NÃO** para o bot - continua funcionando

### **2.2 Tratamento de Diferentes Tipos de Desconexão**
```typescript
if ((lastDisconnect?.error as Boom)?.output?.statusCode === 403) {
  // Erro 403: Sessão inválida - limpa dados e reconecta
  await whatsapp.update({ status: "PENDING", session: "" });
  await DeleteBaileysService(whatsapp.id);
} else {
  // Outros erros: reconecta mantendo sessão
  removeWbot(id, false);r socket com configurações otimizadas para estabilidade
      this.sock = makeWASocket({
        auth: authState,
        browser: ['Amanda Bot V2', 'Chrome', '110.0.5563.64'],
        
        // Configurações de conexão otimizadas (baseadas no guia)
        connectTimeoutMs: this.config.connectTimeoutMs,        // Usar configuração do config
        keepAliveIntervalMs: this.config.keepAliveIntervalMs,    // Usar configuração do config
        retryRequestDelayMs: this.config.retryRequestDelayMs,   // Usar configuração do config
        maxMsgRetryCount: 3,            // 3 - máximo de tentativas por mensagem
        defaultQueryTimeoutMs: this.config.defaultQueryTimeoutMs, // Usar configuração do config
        
        // Configurações de performance para estabilidade
        generateHighQualityLinkPreview: false, // Desabilitado para estabilidade
        markOnlineOnConnect: false,     // Não marcar como online (evita problemas)
  setTimeout(() => StartWhatsAppSession(whatsapp, whatsapp.companyId), 2000);
}
```

---

## ⚙️ **3. CONFIGURAÇÕES DE KEEP-ALIVE**

### **3.1 Configurações Comentadas (PROBLEMA IDENTIFICADO)**
```typescript
// Arquivo: backend/src/libs/wbot.ts
wsocket = makeWASocket({
  // defaultQueryTimeoutMs: 60000,        // ⚠️ COMENTADO
  // retryRequestDelayMs: 250,            // ⚠️ COMENTADO  
  // keepAliveIntervalMs: 1000 * 60 * 10 * 3, // ⚠️ COMENTADO
});
```

**🚨 PROBLEMA CRÍTICO:** As configurações de keep-alive estão **COMENTADAS**!

### **3.2 Configurações Recomendadas**
```typescript
wsocket = makeWASocket({
  logger: loggerBaileys,
  printQRInTerminal: false,
  browser: Browsers.appropriate("Desktop"),
  auth: { creds: state.creds, keys: makeCacheableSignalKeyStore(state.keys, logger) },
  version,
  defaultQueryTimeoutMs: 60000,           // ✅ 60 segundos timeout
  retryRequestDelayMs: 250,               // ✅ 250ms entre tentativas
  keepAliveIntervalMs: 1000 * 60 * 10 * 3, // ✅ 30 minutos keep-alive
  msgRetryCounterCache,
  shouldIgnoreJid: jid => isJidBroadcast(jid),
});
```

---

## 🔍 **4. SISTEMA DE MONITORAMENTO**

### **4.1 Monitor de Conexão**
```typescript
// Arquivo: backend/src/services/WbotServices/wbotMonitor.ts
const wbotMonitor = async (wbot: Session, whatsapp: Whatsapp, companyId: number) => {
  // Monitora chamadas, contatos e eventos
  wbot.ws.on("CB:call", async (node: BinaryNode) => { /* ... */ });
  wbot.ev.on("contacts.upsert", async (contacts: BContact[]) => { /* ... */ });
};
```

**O que faz:**
- Monitora eventos do WhatsApp
- Detecta problemas de conexão
- Atualiza contatos automaticamente

### **4.2 Listener de Mensagens**
```typescript
// Arquivo: backend/src/services/WbotServices/wbotMessageListener.ts
const handleMessage = async (msg: proto.IWebMessageInfo, wbot: Session, companyId: number) => {
  // Processa mensagens recebidas
  // Mantém conexão ativa através de atividade
};
```

---

## 🛠️ **5. SOLUÇÕES PARA SEU PROBLEMA**

### **5.1 Ativar Keep-Alive (SOLUÇÃO PRINCIPAL)**
```typescript
// Edite: backend/src/libs/wbot.ts linha 99-113
wsocket = makeWASocket({
  logger: loggerBaileys,
  printQRInTerminal: false,
  browser: Browsers.appropriate("Desktop"),
  auth: {
    creds: state.creds,
    keys: makeCacheableSignalKeyStore(state.keys, logger),
  },
  version,
  defaultQueryTimeoutMs: 60000,           // ✅ DESCOMENTAR
  retryRequestDelayMs: 250,               // ✅ DESCOMENTAR
  keepAliveIntervalMs: 1000 * 60 * 10 * 3, // ✅ DESCOMENTAR (30 min)
  msgRetryCounterCache,
  shouldIgnoreJid: jid => isJidBroadcast(jid),
});
```

### **5.2 Configurações Adicionais**
```typescript
// Adicione estas configurações para maior estabilidade:
wsocket = makeWASocket({
  // ... outras configurações
  connectTimeoutMs: 60000,        // Timeout de conexão: 60s
  keepAliveIntervalMs: 1000 * 60 * 5,  // Keep-alive: 5 minutos
  retryRequestDelayMs: 100,        // Delay entre tentativas: 100ms
  maxMsgRetryCount: 3,            // Máximo 3 tentativas por mensagem
});
```

---

## 📊 **6. VERIFICAÇÃO DE STATUS**

### **6.1 Estados da Conexão**
- **`OPENING`**: Iniciando conexão
- **`CONNECTED`**: Conectado e funcionando
- **`DISCONNECTED`**: Desconectado
- **`PENDING`**: Aguardando QR Code
- **`qrcode`**: Mostrando QR Code

### **6.2 Logs para Monitoramento**
```bash
# Verifique os logs do sistema:
tail -f logs/app.log | grep "Connection Update"
tail -f logs/app.log | grep "Session"
```

---

## 🚀 **7. IMPLEMENTAÇÃO DA SOLUÇÃO**

### **Passo 1: Editar Configurações**
1. Abra: `backend/src/libs/wbot.ts`
2. Encontre a linha 99-113
3. **DESCOMENTE** as linhas de keep-alive
4. Salve o arquivo

### **Passo 2: Reiniciar Sistema**
```bash
cd backend
npm run build
npm start
```

### **Passo 3: Verificar Logs**
```bash
# Monitore os logs para confirmar que está funcionando:
tail -f logs/app.log | grep "keepAlive"
```

---

## ⚡ **8. CONFIGURAÇÕES AVANÇADAS**

### **8.1 Para Máxima Estabilidade**
```typescript
wsocket = makeWASocket({
  // ... configurações básicas
  keepAliveIntervalMs: 1000 * 60 * 2,     // Keep-alive a cada 2 minutos
  defaultQueryTimeoutMs: 30000,           // Timeout reduzido: 30s
  retryRequestDelayMs: 500,               // Delay maior: 500ms
  maxMsgRetryCount: 5,                    // Mais tentativas: 5
  connectTimeoutMs: 30000,                // Timeout conexão: 30s
});
```

### **8.2 Monitoramento Contínuo**
```typescript
// Adicione este código para monitorar conexão:
setInterval(() => {
  if (wsocket && wsocket.user) {
    console.log(`✅ Conexão ativa: ${wsocket.user.name}`);
  } else {
    console.log(`❌ Conexão perdida - tentando reconectar...`);
    StartWhatsAppSession(whatsapp, companyId);
  }
}, 60000); // Verifica a cada 1 minuto
```

---

## 🎯 **RESUMO DA SOLUÇÃO**

**Seu problema:** Bot cai após 40min-1h mesmo parecendo conectado

**Causa:** Configurações de keep-alive estão comentadas

**Solução:** 
1. ✅ Descomente as linhas de keep-alive no `wbot.ts`
2. ✅ Configure `keepAliveIntervalMs: 1000 * 60 * 10 * 3` (30 min)
3. ✅ Reinicie o sistema
4. ✅ Monitore os logs

**Resultado:** Bot manterá conexão ativa por **DIAS** sem intervenção!

---

## 📞 **SUPORTE TÉCNICO**

Se ainda tiver problemas após implementar estas soluções:

1. **Verifique logs:** `tail -f logs/app.log`
2. **Confirme configurações:** As linhas devem estar descomentadas
3. **Teste conexão:** Envie uma mensagem de teste
4. **Monitore status:** Verifique se aparece "CONNECTED"

**O sistema foi projetado para ser robusto e manter conexões estáveis. O problema está nas configurações comentadas que impedem o keep-alive de funcionar.**


