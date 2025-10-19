# Sistema de Marcar Todos (Mencionar) - Bot WhatsApp

## 📋 Índice
1. [Visão Geral](#visão-geral)
2. [Comandos de Marcação](#comandos-de-marcação)
3. [Estrutura Técnica](#estrutura-técnica)
4. [Validações e Permissões](#validações-e-permissões)
5. [Banco de Dados](#banco-de-dados)
6. [Fluxo de Funcionamento](#fluxo-de-funcionamento)
7. [Exemplos Práticos](#exemplos-práticos)
8. [Integração com Baileys](#integração-com-baileys)
9. [Casos de Uso](#casos-de-uso)

---

## 🔍 Visão Geral

O sistema de marcar todos (mencionar) do bot WhatsApp permite aos administradores de grupo **mencionar todos os membros** de diferentes categorias através de comandos específicos. O sistema utiliza a **API de menções do WhatsApp** via Baileys para criar notificações direcionadas.

### **Características Principais:**
- ✅ **3 tipos de marcação**: Todos, Membros, Administradores
- ✅ **Validações rigorosas**: Apenas admins podem marcar
- ✅ **Mensagens personalizadas**: Suporte a texto customizado
- ✅ **Integração com Baileys**: API nativa do WhatsApp
- ✅ **Filtros inteligentes**: Separação automática de membros e admins

---

## 🛠️ Comandos de Marcação

### **1. `!mt` - Marcar Todos**
```typescript
// Validações necessárias:
- message.isGroupAdmin = true (admin do grupo)
- Grupo deve existir
```

**Sintaxe:**
- `!mt` - Marcar todos os membros e admins
- `!mt mensagem` - Marcar todos com mensagem personalizada

**Comportamento:**
- Marca **TODOS** os participantes do grupo (membros + admins)
- Inclui o próprio bot se estiver no grupo
- Suporte a mensagens personalizadas

### **2. `!mm` - Marcar Membros**
```typescript
// Validações necessárias:
- message.isGroupAdmin = true (admin do grupo)
- Deve existir pelo menos 1 membro comum
```

**Sintaxe:**
- `!mm` - Marcar apenas membros comuns
- `!mm mensagem` - Marcar membros com mensagem personalizada

**Comportamento:**
- Marca **APENAS** membros comuns (não admins)
- Filtra automaticamente administradores
- Valida se existem membros para marcar

### **3. `!adms` - Marcar Administradores**
```typescript
// Validações necessárias:
- Nenhuma validação especial (qualquer um pode usar)
```

**Sintaxe:**
- `!adms` - Marcar todos os administradores
- `!adms mensagem` - Marcar admins com mensagem personalizada

**Comportamento:**
- Marca **APENAS** administradores do grupo
- Pode ser usado por qualquer membro
- Suporte a mensagens personalizadas

---

## 🔧 Estrutura Técnica

### **Função Principal de Marcação**
```typescript
// src/utils/whatsapp.util.ts
export async function sendTextWithMentions(client: WASocket, chatId: string, text: string, mentions: string[], options?: MessageOptions) {
    await updatePresence(client, chatId, "composing")
    return client.sendMessage(chatId, {text , mentions}, {ephemeralExpiration: options?.expiration})
}

export async function replyWithMentions (client: WASocket, chatId: string, text: string, mentions: string[], quoted: WAMessage, options?: MessageOptions){ 
    await updatePresence(client, chatId, "composing")
    return client.sendMessage(chatId, {text , mentions}, {quoted, ephemeralExpiration: options?.expiration})
}
```

### **Estrutura de Dados**
```typescript
interface Message {
    message_id: string
    sender: string
    chat_id: string
    mentioned: string[]        // ← Array de IDs mencionados
    text_command: string       // ← Texto do comando
    args: string[]            // ← Argumentos (mensagem personalizada)
    isGroupMsg: boolean       // ← Se é mensagem de grupo
    isGroupAdmin: boolean     // ← Se é admin do grupo
    // ... outros campos
}
```

---

## 🔐 Validações e Permissões

### **1. Comando `!mt` (Marcar Todos)**
```typescript
// src/commands/group.functions.commands.ts
export async function mtCommand(client: WASocket, botInfo: Bot, message: Message, group: Group){
    const groupController = new GroupController()
    const currentParticipantsIds = await groupController.getParticipantsIds(group.id)

    // VALIDAÇÃO: Apenas admins do grupo
    if (!message.isGroupAdmin) {
        throw new Error(botTexts.permission.admin_group_only)
    }
    
    let replyMention : string

    // Verificar se há mensagem personalizada
    if (message.args.length) {
        replyMention = buildText(groupCommands.mt.msgs.reply_with_message, currentParticipantsIds.length, message.text_command)
    } else {
        replyMention = buildText(groupCommands.mt.msgs.reply, currentParticipantsIds.length)
    }

    // Enviar menção para todos os participantes
    await waUtil.replyWithMentions(client, message.chat_id, replyMention, currentParticipantsIds, message.wa_message, {expiration: message.expiration})
}
```

### **2. Comando `!mm` (Marcar Membros)**
```typescript
// src/commands/group.functions.commands.ts
export async function mmCommand(client: WASocket, botInfo: Bot, message: Message, group: Group){
    const groupController = new GroupController()
    let replyText : string

    // VALIDAÇÃO: Apenas admins do grupo
    if (!message.isGroupAdmin) throw new Error(botTexts.permission.admin_group_only)
    
    // Obter participantes e filtrar apenas membros comuns
    const currentParticipants = await groupController.getParticipants(group.id)
    const participantsNotAdmins = currentParticipants.filter(participant => participant.admin == false).map(participant => participant.user_id)

    // VALIDAÇÃO: Deve existir pelo menos 1 membro comum
    if (!participantsNotAdmins.length) {
        throw new Error(groupCommands.mm.msgs.error_no_members)
    }

    // Verificar se há mensagem personalizada
    if (message.args.length) {
        replyText = buildText(groupCommands.mm.msgs.reply_with_message, participantsNotAdmins.length, message.text_command)
    } else {
        replyText = buildText(groupCommands.mm.msgs.reply, participantsNotAdmins.length)
    }

    // Enviar menção apenas para membros comuns
    await waUtil.replyWithMentions(client, message.chat_id, replyText, participantsNotAdmins, message.wa_message, {expiration: message.expiration})
}
```

### **3. Comando `!adms` (Marcar Administradores)**
```typescript
// src/commands/group.functions.commands.ts
export async function admsCommand(client: WASocket, botInfo: Bot, message: Message, group: Group){
    const groupController = new GroupController()
    const adminsIds = await groupController.getAdminsIds(group.id)
    let replyText : string
    
    // Verificar se há mensagem personalizada
    if (message.args.length) {
        replyText = buildText(groupCommands.adms.msgs.reply_with_message, adminsIds.length, message.text_command)
    } else {
        replyText = buildText(groupCommands.adms.msgs.reply, adminsIds.length)
    }

    // Usar mensagem original ou mensagem respondida
    const messageToReply = (message.isQuoted && message.quotedMessage) ? message.quotedMessage.wa_message : message.wa_message
    
    // Enviar menção apenas para administradores
    await waUtil.replyWithMentions(client, message.chat_id, replyText, adminsIds, messageToReply, {expiration: message.expiration})
}
```

---

## 🗄️ Banco de Dados

### **Tabela: participants.groups.db**
```typescript
interface Participant {
    group_id: string            // ID do grupo
    user_id: string             // ID do usuário
    admin: boolean              // ← Campo chave para filtrar membros/admins
    registered_since: string    // Data de registro
    commands: number            // Comandos executados
    msgs: number               // Mensagens enviadas
    // ... outros campos
}
```

### **Exemplo de Consultas**

#### **Obter Todos os Participantes:**
```typescript
const currentParticipantsIds = await groupController.getParticipantsIds(group.id)
// Retorna: ["5521999999999@s.whatsapp.net", "5521888888888@s.whatsapp.net", ...]
```

#### **Filtrar Apenas Membros Comuns:**
```typescript
const currentParticipants = await groupController.getParticipants(group.id)
const participantsNotAdmins = currentParticipants
    .filter(participant => participant.admin == false)
    .map(participant => participant.user_id)
// Retorna: Apenas IDs de membros com admin: false
```

#### **Obter Apenas Administradores:**
```typescript
const adminsIds = await groupController.getAdminsIds(group.id)
// Retorna: Apenas IDs de usuários com admin: true
```

---

## 🔄 Fluxo de Funcionamento

### **1. Processamento de Comando**
```typescript
// 1. Usuário executa comando (ex: !mt)
// 2. Sistema valida permissões
// 3. Sistema identifica tipo de marcação
// 4. Sistema consulta banco de dados
// 5. Sistema filtra participantes conforme necessário
// 6. Sistema constrói mensagem de resposta
// 7. Sistema envia menção via Baileys
```

### **2. Validação de Permissões**
```typescript
// Para !mt e !mm:
if (!message.isGroupAdmin) {
    throw new Error("Apenas *administradores do grupo* podem usar este comando.")
}

// Para !adms:
// Nenhuma validação especial
```

### **3. Filtragem de Participantes**
```typescript
// !mt: Todos os participantes
const allParticipants = await groupController.getParticipantsIds(group.id)

// !mm: Apenas membros comuns
const membersOnly = participants.filter(p => !p.admin).map(p => p.user_id)

// !adms: Apenas administradores
const adminsOnly = await groupController.getAdminsIds(group.id)
```

### **4. Construção da Mensagem**
```typescript
// Mensagem padrão
const defaultMessage = "❕ Marquei todos os {$1} *membros/admins*."

// Mensagem personalizada
const customMessage = "❕ Marquei todos os {$1} *membros/admins*.\n\n*Mensagem*: {$2}"

// Aplicar parâmetros
const finalMessage = buildText(template, count, customText)
```

### **5. Envio da Menção**
```typescript
// Via Baileys API
await client.sendMessage(chatId, {
    text: finalMessage,
    mentions: participantIds
}, {
    quoted: originalMessage,
    ephemeralExpiration: expiration
})
```

---

## 📝 Exemplos Práticos

### **Exemplo 1: Marcar Todos (Sem Mensagem)**
```
Admin: !mt
Bot: ❕ Marquei todos os 15 *membros/admins*.

[Notifica todos os 15 participantes do grupo]
```

### **Exemplo 2: Marcar Todos (Com Mensagem)**
```
Admin: !mt Reunião importante às 15h!
Bot: ❕ Marquei todos os 15 *membros/admins*.

*Mensagem*: Reunião importante às 15h!

[Notifica todos os 15 participantes com a mensagem]
```

### **Exemplo 3: Marcar Apenas Membros**
```
Admin: !mm
Bot: ❕ Marquei todos os 12 *membros*.

[Notifica apenas os 12 membros comuns, excluindo admins]
```

### **Exemplo 4: Marcar Apenas Membros (Com Mensagem)**
```
Admin: !mm Por favor, leiam as regras do grupo
Bot: ❕ Marquei os 12 *membros*.

*Mensagem*: Por favor, leiam as regras do grupo

[Notifica apenas membros comuns com a mensagem]
```

### **Exemplo 5: Marcar Administradores**
```
Membro: !adms
Bot: 🤖❕ Marquei todos os *3* admins.

[Notifica apenas os 3 administradores]
```

### **Exemplo 6: Marcar Administradores (Com Mensagem)**
```
Membro: !adms Precisamos discutir algo
Bot: ❕ Marquei todos os 3 *admins*.

*Mensagem*: Precisamos discutir algo

[Notifica apenas administradores com a mensagem]
```

### **Exemplo 7: Erro - Sem Membros para Marcar**
```
Admin: !mm
Bot: Não existem membros comuns para serem marcados.

[Quando todos os participantes são administradores]
```

### **Exemplo 8: Erro - Sem Permissão**
```
Membro: !mt
Bot: Apenas *administradores do grupo* podem usar este comando.

[Membro comum tentando usar !mt]
```

---

## 🔌 Integração com Baileys

### **API de Menções do WhatsApp**
```typescript
// Estrutura da mensagem com menções
const messageWithMentions = {
    text: "Mensagem com menções",
    mentions: [
        "5521999999999@s.whatsapp.net",
        "5521888888888@s.whatsapp.net",
        "5521777777777@s.whatsapp.net"
    ]
}

// Envio via Baileys
await client.sendMessage(chatId, messageWithMentions, options)
```

### **Presença do Usuário**
```typescript
// Atualizar presença antes de enviar
await updatePresence(client, chatId, "composing")

// Função de presença
async function updatePresence(client: WASocket, chatId: string, presence: WAPresence){
    await client.presenceSubscribe(chatId)
    await randomDelay(200, 400)
    await client.sendPresenceUpdate(presence, chatId)
    await randomDelay(300, 1000)
    await client.sendPresenceUpdate('paused', chatId)
}
```

### **Configurações de Mensagem**
```typescript
interface MessageOptions {
    expiration?: number,        // Duração da mensagem efêmera
    mimetype?: MimeTypes       // Tipo de mídia
}

// Exemplo de uso
await waUtil.replyWithMentions(
    client, 
    message.chat_id, 
    replyText, 
    participantIds, 
    message.wa_message, 
    {expiration: message.expiration}
)
```

---

## 🎯 Casos de Uso

### **1. Anúncios Importantes**
```
Admin: !mt 🚨 MANUTENÇÃO DO SISTEMA 🚨
       O sistema estará fora do ar das 02h às 06h
       para manutenção programada.

[Notifica todos os membros sobre manutenção]
```

### **2. Reuniões e Eventos**
```
Admin: !mm 📅 REUNIÃO SEMANAL
       Hoje às 19h no canal de voz
       Presença obrigatória!

[Notifica apenas membros comuns sobre reunião]
```

### **3. Coordenação de Administradores**
```
Membro: !adms @admin1 @admin2
        Preciso de ajuda com um usuário problemático

[Notifica apenas administradores para coordenação]
```

### **4. Lembretes de Regras**
```
Admin: !mm 📋 LEMBRETE
       Lembrem-se de ler as regras do grupo
       antes de postar conteúdo

[Notifica membros sobre regras]
```

### **5. Avisos de Segurança**
```
Admin: !mt ⚠️ ATENÇÃO
       Detectamos tentativas de spam
       Sejam cautelosos com links suspeitos

[Notifica todos sobre segurança]
```

---

## 📊 Resumo do Sistema

| Comando | Quem Pode Usar | Quem é Marcado | Validações |
|---------|----------------|----------------|------------|
| `!mt` | Apenas admins | Todos (membros + admins) | `isGroupAdmin = true` |
| `!mm` | Apenas admins | Apenas membros comuns | `isGroupAdmin = true` + deve ter membros |
| `!adms` | Qualquer um | Apenas administradores | Nenhuma |

### **Características Técnicas:**
- ✅ **API nativa**: Utiliza menções do WhatsApp via Baileys
- ✅ **Filtros inteligentes**: Separação automática de membros/admins
- ✅ **Mensagens personalizadas**: Suporte a texto customizado
- ✅ **Validações rigorosas**: Controle de permissões adequado
- ✅ **Presença do usuário**: Simula digitação antes de enviar
- ✅ **Mensagens efêmeras**: Suporte a expiração de mensagens

---

## 🚀 Conclusão

O sistema de marcar todos do bot WhatsApp é uma **ferramenta poderosa de comunicação** que permite aos administradores de grupo notificar membros de forma eficiente e organizada. Com **3 tipos de marcação**, **validações apropriadas** e **integração nativa** com o WhatsApp via Baileys, o sistema oferece uma experiência completa de gerenciamento de grupos.

O sistema é **fácil de usar**, **bem estruturado** e **altamente eficiente**, proporcionando aos administradores as ferramentas necessárias para manter uma comunicação eficaz com todos os membros do grupo.
