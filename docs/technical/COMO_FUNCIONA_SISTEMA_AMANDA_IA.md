# 🤖 COMO FUNCIONA O SISTEMA AMANDA/AMANDINHA + IA

## 🎯 **RESUMO:**
Quando alguém chama **"amanda"** ou **"amandinha"** em um grupo, o bot detecta a menção e ativa o **Gemini (IA)** para responder como Amanda.

## 🔍 **DETECÇÃO DE MENCÕES:**

### **1. Padrões Detectados:**
O sistema detecta estas variações:
- `amanda` ✅
- `amandinha` ✅  
- `@amanda` ✅
- `@amandinha` ✅
- `amanda bot` ✅
- `amandinha bot` ✅

### **2. Localização do Código:**
```typescript
// src/core/v2/MessageHandlerV2.ts - linha 573
private isAmandaMentioned(messageText: string): boolean {
  const amandaPatterns = [
    /amanda/i,
    /amandinha/i,
    /@amanda/i,
    /@amandinha/i,
    /amanda\s+bot/i,
    /amandinha\s+bot/i
  ];
  
  return amandaPatterns.some(pattern => pattern.test(messageText));
}
```

## 🚀 **FLUXO COMPLETO:**

### **1. Mensagem Chega:**
```
Usuário: "Oi amanda, tudo bem?"
```

### **2. MessageHandlerV2 Processa:**
```typescript
// src/core/v2/MessageHandlerV2.ts - linha 391
const isAmandaMentioned = this.isAmandaMentioned(context.messageContent);
if (isAmandaMentioned) {
  console.log(`🤖 [MessageHandlerV2] IA ativada - Menção Amanda detectada`);
  await this.processWithAI(context);
}
```

### **3. Verificações Necessárias:**
- ✅ **IA ativa no grupo:** `groupHandler.isAIEnabled()`
- ✅ **Menção detectada:** `isAmandaMentioned()`
- ✅ **Grupo válido:** Mensagem deve ser em grupo

### **4. AIServiceV2 Processa:**
```typescript
// src/services/v2/AIServiceV2.ts
await this.aiService.processMessage(context, message);
```

### **5. Gemini Responde:**
- Usa personalidade da Amanda
- Gera resposta contextual
- Envia mensagem de volta

## 📋 **PERSONALIDADES DISPONÍVEIS:**

### **1. Padrão (Grupos):**
- **Arquivo:** `src/personalities/group.ts`
- **Características:** Dominadora, carioca, profissional do prazer
- **Tom:** Provocativo, direto, assertivo

### **2. Privada (Mensagens diretas):**
- **Arquivo:** `src/personalities/private.ts`
- **Características:** Mais detalhada, com detecção de intenção
- **Tom:** Profissional para serviços, provocativo para flerte

### **3. Outras Personalidades:**
- `amante.ts` - Para relacionamentos
- `tia.ts` - Para conselhos
- `desviada.ts` - Para conversas picantes
- `nerd.ts` - Para assuntos técnicos
- `submissa.ts` - Para situações específicas

## 🎭 **EXEMPLOS DE RESPOSTAS:**

### **Mencionar "amanda":**
```
Usuário: "Oi amanda, tudo bem?"
Amanda: "Tudo ótimo e ficando melhor agora. 😉 E você, o que te traz ao meu direct?"
```

### **Mencionar "amandinha":**
```
Usuário: "Amandinha, você é linda"
Amanda: "Ownnn, que delícia saber que te deixo assim! 😏 Imagina o que eu faço quando tô no clima... 🔥"
```

## ⚙️ **CONFIGURAÇÕES NECESSÁRIAS:**

### **1. IA Ativa no Grupo:**
- Comando: `!ai on` (para ativar)
- Verificar: `!ai` (para status)

### **2. Banco de Dados:**
```javascript
// Grupo deve ter:
{
  "settings": {
    "aiEnabled": true
  }
}
```

### **3. Logs de Debug:**
```
🤖 [MessageHandlerV2] IA ativada - Menção Amanda: true
🎯 [MessageHandlerV2] Menção Amanda detectada: "Oi amanda, tudo bem?"
🤖 [AIServiceV2] Processando mensagem com IA...
```

## 🔧 **COMANDOS RELACIONADOS:**

### **Configurar IA:**
- `!ai` - Ver status da IA
- `!ai on` - Ativar IA no grupo
- `!ai off` - Desativar IA no grupo

### **Personalidades:**
- `!personalidade` - Ver personalidade atual
- `!personalidade [nome]` - Mudar personalidade

## 🐛 **TROUBLESHOOTING:**

### **Se não responder:**
1. **Verificar se IA está ativa:** `!ai`
2. **Verificar logs:** Procurar por `IA ativada - Menção Amanda`
3. **Verificar padrões:** Usar exatamente "amanda" ou "amandinha"
4. **Verificar grupo:** Deve ser mensagem em grupo

### **Logs esperados:**
```
🤖 [MessageHandlerV2] IA ativada - Menção Amanda: true
🎯 [MessageHandlerV2] Menção Amanda detectada: "Oi amanda"
🤖 [AIServiceV2] Processando mensagem com IA...
✅ [AIServiceV2] Resposta gerada e enviada
```

## 🎯 **RESUMO TÉCNICO:**

1. **Detecção:** `MessageHandlerV2.isAmandaMentioned()`
2. **Processamento:** `AIServiceV2.processMessage()`
3. **Personalidade:** Arquivos em `src/personalities/`
4. **IA:** Integração com Gemini
5. **Resposta:** Enviada de volta ao grupo

**🚀 Sistema funciona automaticamente quando IA está ativa e detecta menções!**
