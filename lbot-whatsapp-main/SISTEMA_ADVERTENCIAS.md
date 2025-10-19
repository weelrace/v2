# Sistema de Advertências (Avisos) - Bot WhatsApp

## 📋 Índice
1. [Visão Geral](#visão-geral)
2. [Estrutura do Sistema](#estrutura-do-sistema)
3. [Comandos de Advertência](#comandos-de-advertência)
4. [Banco de Dados](#banco-de-dados)
5. [Fluxo de Funcionamento](#fluxo-de-funcionamento)
6. [Validações e Restrições](#validações-e-restrições)
7. [Sistema de Lista Negra](#sistema-de-lista-negra)
8. [Exemplos Práticos](#exemplos-práticos)
9. [Integração com Outros Sistemas](#integração-com-outros-sistemas)

---

## 🔍 Visão Geral

O sistema de advertências (avisos) do bot WhatsApp é um **sistema de moderação progressiva** que permite aos administradores de grupo disciplinar membros através de avisos. Quando um membro acumula **3 avisos**, ele é **automaticamente banido** e adicionado à lista negra do grupo.

### **Características Principais:**
- ✅ **Sistema progressivo**: 3 avisos = banimento automático
- ✅ **Validações rigorosas**: Apenas admins podem dar avisos
- ✅ **Proteções especiais**: Bot e admins não podem receber avisos
- ✅ **Integração com lista negra**: Banimento automático
- ✅ **Comandos de gerenciamento**: Adicionar, remover e zerar avisos

---

## 🏗️ Estrutura do Sistema

### **Hierarquia de Validação:**
```
ADMIN DO GRUPO
    ↓ (pode dar avisos)
MEMBRO COMUM
    ↓ (pode receber avisos)
BOT
    ↓ (não pode receber avisos)
ADMIN DO GRUPO
    ↓ (não pode receber avisos)
```

### **Fluxo de Aviso:**
```
1. Admin executa !aviso @membro
2. Sistema valida permissões
3. Sistema adiciona +1 aviso
4. Se avisos < 3: Notifica o membro
5. Se avisos = 3: Bane automaticamente
```

---

## 🛠️ Comandos de Advertência

### **1. `!aviso` - Dar Aviso**
```typescript
// Validações necessárias:
- message.isGroupAdmin = true (admin do grupo)
- isBotGroupAdmin = true (bot é admin do grupo)
- targetUserId != botInfo.host_number (não é o bot)
- !isAdminTarget (não é admin do grupo)
```

**Sintaxe:**
- `!aviso @membro` - Marcar membro
- `!aviso` (responder mensagem) - Responder membro

**Comportamento:**
- Adiciona +1 aviso ao membro
- Se avisos < 3: Notifica o membro
- Se avisos = 3: Bane automaticamente

### **2. `!rmaviso` - Remover Aviso**
```typescript
// Validações necessárias:
- message.isGroupAdmin = true (admin do grupo)
- isBotGroupAdmin = true (bot é admin do grupo)
- participant.warnings > 0 (tem avisos para remover)
```

**Sintaxe:**
- `!rmaviso @membro` - Marcar membro
- `!rmaviso` (responder mensagem) - Responder membro

**Comportamento:**
- Remove -1 aviso do membro
- Notifica o membro com novo total

### **3. `!zeraravisos` - Zerar Todos os Avisos**
```typescript
// Validações necessárias:
- message.isGroupAdmin = true (admin do grupo)
- isBotGroupAdmin = true (bot é admin do grupo)
```

**Sintaxe:**
- `!zeraravisos` - Zerar todos os avisos do grupo

**Comportamento:**
- Zera avisos de todos os membros do grupo
- Confirma a ação

---

## 🗄️ Banco de Dados

### **Tabela: participants.groups.db**
```typescript
interface Participant {
    group_id: string            // ID do grupo
    user_id: string             // ID do usuário
    admin: boolean              // Se é admin do grupo
    registered_since: string    // Data de registro
    commands: number            // Comandos executados
    msgs: number               // Mensagens enviadas
    image: number              // Imagens enviadas
    audio: number              // Áudios enviados
    sticker: number            // Stickers enviados
    video: number              // Vídeos enviados
    text: number               // Textos enviados
    other: number              // Outros tipos de mídia
    warnings: number           // ⚠️ AVISOS RECEBIDOS
    antiflood: {               // Sistema anti-flood
        expire: number         // Timestamp de expiração
        msgs: number          // Mensagens no período
    }
}
```

### **Exemplo de Registro:**
```json
{
    "group_id": "120363123456789012@g.us",
    "user_id": "5521999999999@s.whatsapp.net",
    "admin": false,
    "registered_since": "2024-01-15T10:30:00.000Z",
    "commands": 25,
    "msgs": 150,
    "image": 10,
    "audio": 5,
    "sticker": 20,
    "video": 3,
    "text": 100,
    "other": 12,
    "warnings": 2,  // ← 2 avisos recebidos
    "antiflood": {
        "expire": 1703123456,
        "msgs": 1
    }
}
```

---

## 🔄 Fluxo de Funcionamento

### **1. Comando `!aviso`**
```typescript
// src/commands/group.functions.commands.ts
export async function avisoCommand(client: WASocket, botInfo: Bot, message: Message, group: Group){
    const groupController = new GroupController()
    const isBotGroupAdmin = await groupController.isParticipantAdmin(group.id, botInfo.host_number)
    let targetUserId : string
    let replyText: string

    // 1. VALIDAÇÕES DE PERMISSÃO
    if (!message.isGroupAdmin) {
        throw new Error(botTexts.permission.admin_group_only)
    } else if (!isBotGroupAdmin) {
        throw new Error(botTexts.permission.bot_group_admin)
    }

    // 2. IDENTIFICAR ALVO
    if (message.mentioned.length) {
        targetUserId = message.mentioned[0]
    } else if (message.isQuoted && message.quotedMessage) {
        targetUserId = message.quotedMessage.sender
    } else {
        throw new Error(messageErrorCommandUsage(botInfo.prefix, message))
    }

    // 3. VALIDAÇÕES DE PROTEÇÃO
    const isBotTarget = botInfo.host_number == targetUserId
    const isAdminTarget = await groupController.isParticipantAdmin(group.id, targetUserId)
    
    if (isBotTarget) {
        throw new Error(groupCommands.aviso.msgs.error_warning_bot)
    } else if (isAdminTarget) {
        throw new Error(groupCommands.aviso.msgs.error_warning_admin)
    }

    // 4. ADICIONAR AVISO
    await groupController.addParticipantWarning(group.id, targetUserId)
    const participant = await groupController.getParticipant(group.id, targetUserId)

    if (!participant) {
        throw new Error(groupCommands.aviso.msgs.error_not_registered)
    }
    
    // 5. VERIFICAR TOTAL DE AVISOS
    if (participant.warnings < 3){
        // Aviso normal (1-2 avisos)
        replyText = buildText(groupCommands.aviso.msgs.reply, waUtil.removeWhatsappSuffix(targetUserId), participant.warnings)
        await waUtil.sendTextWithMentions(client, message.chat_id, replyText, [targetUserId], {expiration: message.expiration})
    } else {
        // 3º aviso = BANIMENTO AUTOMÁTICO
        replyText = buildText(groupCommands.aviso.msgs.reply_max_warning, waUtil.removeWhatsappSuffix(targetUserId))
        await waUtil.sendTextWithMentions(client, message.chat_id, replyText, [targetUserId], {expiration: message.expiration})
        
        // Adicionar à lista negra e banir
        await groupController.setBlacklist(group.id, targetUserId, 'add')
        await waUtil.removeParticipant(client, group.id, targetUserId)
    }
}
```

### **2. Comando `!rmaviso`**
```typescript
// src/commands/group.functions.commands.ts
export async function rmavisoCommand(client: WASocket, botInfo: Bot, message: Message, group: Group){
    const groupController = new GroupController()
    const isBotGroupAdmin = await groupController.isParticipantAdmin(group.id, botInfo.host_number)
    let targetUserId : string

    // 1. VALIDAÇÕES DE PERMISSÃO
    if (!message.isGroupAdmin) {
        throw new Error(botTexts.permission.admin_group_only)
    } else if (!isBotGroupAdmin) {
        throw new Error(botTexts.permission.bot_group_admin)
    }

    // 2. IDENTIFICAR ALVO
    if (message.mentioned.length) {
        targetUserId = message.mentioned[0]
    } else if (message.isQuoted && message.quotedMessage) {
        targetUserId = message.quotedMessage.sender
    } else {
        throw new Error(messageErrorCommandUsage(botInfo.prefix, message))
    }

    // 3. VERIFICAR PARTICIPANTE
    const participant = await groupController.getParticipant(group.id, targetUserId)

    if (!participant) {
        throw new Error(groupCommands.rmaviso.msgs.error_not_registered)
    } else if(participant.warnings < 1) {
        throw new Error(groupCommands.rmaviso.msgs.error_no_warning)
    } else {
        // 4. REMOVER AVISO
        const currentWarnings = participant.warnings
        const newWarningCount = participant.warnings - 1
        await groupController.removeParticipantWarning(group.id, targetUserId, currentWarnings)
        
        // 5. NOTIFICAR
        const replyText = buildText(groupCommands.rmaviso.msgs.reply, waUtil.removeWhatsappSuffix(targetUserId), newWarningCount)
        await waUtil.replyWithMentions(client, message.chat_id, replyText, [targetUserId], message.wa_message, { expiration : message.expiration })
    }
}
```

### **3. Comando `!zeraravisos`**
```typescript
// src/commands/group.functions.commands.ts
export async function zeraravisosCommand(client: WASocket, botInfo: Bot, message: Message, group: Group){
    const groupController = new GroupController()
    const isBotGroupAdmin = await groupController.isParticipantAdmin(group.id, botInfo.host_number)

    // 1. VALIDAÇÕES DE PERMISSÃO
    if (!message.isGroupAdmin) {
        throw new Error(botTexts.permission.admin_group_only)
    } else if (!isBotGroupAdmin) {
        throw new Error(botTexts.permission.bot_group_admin)
    }

    // 2. ZERAR TODOS OS AVISOS
    await groupController.removeParticipantsWarnings(group.id)
    const replyText = groupCommands.zeraravisos.msgs.reply
    await waUtil.replyText(client, message.chat_id, replyText, message.wa_message, { expiration: message.expiration })
}
```

---

## 🔐 Validações e Restrições

### **1. Validações de Permissão**
```typescript
// Apenas administradores do grupo podem dar avisos
if (!message.isGroupAdmin) {
    throw new Error(botTexts.permission.admin_group_only)
}

// Bot deve ser administrador do grupo
if (!isBotGroupAdmin) {
    throw new Error(botTexts.permission.bot_group_admin)
}
```

### **2. Validações de Proteção**
```typescript
// Bot não pode receber avisos
const isBotTarget = botInfo.host_number == targetUserId
if (isBotTarget) {
    throw new Error(groupCommands.aviso.msgs.error_warning_bot)
}

// Administradores do grupo não podem receber avisos
const isAdminTarget = await groupController.isParticipantAdmin(group.id, targetUserId)
if (isAdminTarget) {
    throw new Error(groupCommands.aviso.msgs.error_warning_admin)
}
```

### **3. Validações de Estado**
```typescript
// Participante deve estar registrado
if (!participant) {
    throw new Error(groupCommands.aviso.msgs.error_not_registered)
}

// Deve ter avisos para remover
if(participant.warnings < 1) {
    throw new Error(groupCommands.rmaviso.msgs.error_no_warning)
}
```

---

## 🚫 Sistema de Lista Negra

### **Integração Automática**
Quando um membro atinge **3 avisos**, o sistema automaticamente:

1. **Adiciona à lista negra** do grupo
2. **Remove o participante** do grupo
3. **Notifica** sobre o banimento

```typescript
// Código do banimento automático
if (participant.warnings >= 3) {
    // Adicionar à lista negra
    await groupController.setBlacklist(group.id, targetUserId, 'add')
    
    // Banir do grupo
    await waUtil.removeParticipant(client, group.id, targetUserId)
    
    // Notificar
    const replyText = buildText(groupCommands.aviso.msgs.reply_max_warning, waUtil.removeWhatsappSuffix(targetUserId))
    await waUtil.sendTextWithMentions(client, message.chat_id, replyText, [targetUserId], {expiration: message.expiration})
}
```

### **Sincronização da Lista Negra**
O sistema verifica automaticamente a lista negra quando:
- Bot é reiniciado
- Novos membros entram no grupo
- Sincronização de grupos

```typescript
// src/helpers/groups.sync.helper.ts
for (let participant of participants){
    const isUserBlacklisted = group.blacklist.includes(participant.user_id)
    
    // Sync LISTA-NEGRA
    if (isUserBlacklisted){
        await waUtil.removeParticipant(client, group.id, participant.user_id)
        bannedByBlackList++
        continue
    }
}
```

---

## 📝 Exemplos Práticos

### **Exemplo 1: Primeiro Aviso**
```
Admin: !aviso @João
Bot: ‼️ Aviso

@João, você recebeu um aviso do administrador, se chegar a 3 avisos será adicionado a lista negra do grupo.

Atualmente você tem 1 avisos.
```

### **Exemplo 2: Segundo Aviso**
```
Admin: !aviso @João
Bot: ‼️ Aviso

@João, você recebeu um aviso do administrador, se chegar a 3 avisos será adicionado a lista negra do grupo.

Atualmente você tem 2 avisos.
```

### **Exemplo 3: Terceiro Aviso (Banimento)**
```
Admin: !aviso @João
Bot: ‼️ Aviso

@João, você recebeu o 3° aviso e será adicionado a lista negra do grupo.

[Usuário é banido automaticamente]
```

### **Exemplo 4: Remover Aviso**
```
Admin: !rmaviso @João
Bot: ‼️ Aviso removido

@João, você teve um aviso removido pelo administrador.

Atualmente você tem 1 avisos.
```

### **Exemplo 5: Zerar Todos os Avisos**
```
Admin: !zeraravisos
Bot: ‼️ Zerar avisos

Todos os avisos dos membros foram zerados.
```

### **Exemplo 6: Tentativa de Aviso ao Bot**
```
Admin: !aviso @Bot
Bot: Não é possível dar um aviso ao bot.
```

### **Exemplo 7: Tentativa de Aviso a Admin**
```
Admin: !aviso @Admin
Bot: Não é possível dar um aviso a um administrador do grupo.
```

### **Exemplo 8: Usuário Sem Avisos**
```
Admin: !rmaviso @João
Bot: Esse membro não tem nenhum aviso para ser removido
```

---

## 🔧 Integração com Outros Sistemas

### **1. Sistema de Moderação**
- **Anti-Flood**: Pode banir automaticamente por flood
- **Anti-Link**: Pode deletar mensagens com links
- **Filtro de Palavras**: Pode deletar mensagens com palavras proibidas

### **2. Sistema de Atividade**
- **Contadores**: Avisos são contabilizados por participante
- **Estatísticas**: Avisos aparecem no comando `!membro`
- **Rankings**: Avisos não afetam rankings de atividade

### **3. Sistema de Lista Negra**
- **Banimento Automático**: 3 avisos = lista negra
- **Sincronização**: Lista negra é verificada automaticamente
- **Persistência**: Avisos são mantidos mesmo após banimento

### **4. Sistema de Permissões**
- **Hierarquia**: Apenas admins podem dar avisos
- **Proteções**: Bot e admins não podem receber avisos
- **Validações**: Múltiplas camadas de validação

---

## 📊 Resumo do Sistema

| Aspecto | Detalhes |
|---------|----------|
| **Limite de Avisos** | 3 avisos = banimento automático |
| **Quem pode dar avisos** | Apenas administradores do grupo |
| **Quem pode receber avisos** | Apenas membros comuns |
| **Proteções especiais** | Bot e admins não podem receber avisos |
| **Banimento automático** | Sim, após 3 avisos |
| **Lista negra** | Adicionado automaticamente |
| **Persistência** | Avisos são mantidos no banco de dados |
| **Sincronização** | Lista negra é verificada automaticamente |

---

## 🚀 Conclusão

O sistema de advertências do bot WhatsApp é um **sistema de moderação robusto e progressivo** que permite aos administradores disciplinar membros de forma eficiente. Com **validações rigorosas**, **proteções especiais** e **integração automática** com a lista negra, o sistema garante uma moderação justa e eficaz.

O sistema é **fácil de usar**, **bem documentado** e **altamente integrado** com outros sistemas de moderação do bot, proporcionando uma experiência completa de gerenciamento de grupos.
