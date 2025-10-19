# 🔍 Sistema de Detecção de Eventos de Grupos - Bot WhatsApp

## 📋 Índice
1. [Visão Geral](#visão-geral)
2. [Eventos Detectados](#eventos-detectados)
3. [Arquitetura de Eventos](#arquitetura-de-eventos)
4. [Como o Bot Sabe que Entrou em um Grupo](#como-o-bot-sabe-que-entrou-em-um-grupo)
5. [Como Detecta Quando Alguém Entra](#como-detecta-quando-alguém-entra)
6. [Sistema de Validações](#sistema-de-validações)
7. [Fluxos de Processamento](#fluxos-de-processamento)
8. [Exemplos Práticos](#exemplos-práticos)
9. [Códigos de Implementação](#códigos-de-implementação)

---

## 🔍 Visão Geral

O bot possui um **sistema avançado de detecção de eventos** que monitora todas as atividades em grupos do WhatsApp. O sistema é baseado na biblioteca **Baileys** e detecta automaticamente quando:

- ✅ **Bot é adicionado** a um novo grupo
- ✅ **Alguém entra** no grupo
- ✅ **Alguém sai** do grupo
- ✅ **Alguém é promovido** a admin
- ✅ **Alguém é rebaixado** de admin
- ✅ **Bot é removido** do grupo

### **Características Principais:**
- ✅ **Detecção em tempo real** - Eventos processados instantaneamente
- ✅ **Validações inteligentes** - Evita processamento desnecessário
- ✅ **Sistema de cache** - Fila de eventos durante inicialização
- ✅ **Integração com moderação** - Anti-fake e lista negra
- ✅ **Boas-vindas automáticas** - Mensagens personalizadas

---

## 🎯 Eventos Detectados

### **1. 🆕 Bot Adicionado ao Grupo (`groups.upsert`)**
**Quando:** Bot é adicionado a um novo grupo
**Ação:** Registra grupo no banco e envia mensagem de apresentação

### **2. 👥 Alguém Entra no Grupo (`group-participants.update` - add)**
**Quando:** Novo membro é adicionado ao grupo
**Ação:** Envia boas-vindas (se ativado) e valida anti-fake

### **3. 👋 Alguém Sai do Grupo (`group-participants.update` - remove)**
**Quando:** Membro é removido ou sai do grupo
**Ação:** Remove do banco de dados do grupo

### **4. ⬆️ Promoção a Admin (`group-participants.update` - promote)**
**Quando:** Membro é promovido a administrador
**Ação:** Atualiza status de admin no banco

### **5. ⬇️ Rebaixamento de Admin (`group-participants.update` - demote)**
**Quando:** Admin é rebaixado a membro comum
**Ação:** Atualiza status de admin no banco

### **6. 🚫 Bot Removido (`group-participants.update` - remove do bot)**
**Quando:** Bot é removido do grupo
**Ação:** Remove grupo do banco de dados

---

## 🏗️ Arquitetura de Eventos

### **1. Sistema Principal de Eventos**

```typescript
// src/socket.ts
client.ev.process(async(events)=>{
    // Atualização de participantes no grupo
    if (events['group-participants.update']){
        const participantsUpdate = events['group-participants.update']
        
        if (isBotReady) {
            await groupParticipantsUpdated(client, participantsUpdate, botInfo)
        } else {
            queueEvent(eventsCache, "group-participants.update", participantsUpdate)
        }
    }
    
    // Novo grupo (bot adicionado)
    if (events['groups.upsert']){
        const groups = events['groups.upsert']
        
        if (isBotReady) {
            await addedOnGroup(client, groups, botInfo)
        } else {
            queueEvent(eventsCache, "groups.upsert", groups)
        }
    }
})
```

### **2. Sistema de Cache Durante Inicialização**

```typescript
// Cache de eventos na fila até o bot inicializar
const eventsCache = new NodeCache()

// Se bot não estiver pronto, eventos vão para fila
if (isBotReady) {
    await processEvent()
} else {
    queueEvent(eventsCache, "event-type", eventData)
}

// Quando bot fica pronto, processa fila
await executeEventQueue(client, eventsCache)
```

---

## 🤖 Como o Bot Sabe que Entrou em um Grupo

### **1. Detecção do Evento `groups.upsert`**

```typescript
// src/events/group-added.event.ts
export async function addedOnGroup(client: WASocket, groupMetadata: GroupMetadata[], botInfo: Bot){
    try{
        // 1. Registra grupo no banco de dados
        await new GroupController().registerGroup(groupMetadata[0])
        
        // 2. Envia mensagem de apresentação
        const replyText = buildText(botTexts.new_group, groupMetadata[0].subject)
        await sendText(client, groupMetadata[0].id, replyText, {
            expiration: groupMetadata[0].ephemeralDuration
        }).catch(() => {
            // Ignora se não conseguir enviar mensagem
        })
    } catch(err: any){
        showConsoleError(err, "GROUPS-UPSERT")
        client.end(new Error("fatal_error"))
    }
}
```

### **2. Fluxo Completo de Detecção**

```typescript
// Fluxo quando bot é adicionado:
1. WhatsApp envia evento 'groups.upsert'
2. Baileys captura o evento
3. Bot detecta que é um novo grupo
4. Sistema registra grupo no banco
5. Bot envia mensagem de apresentação
6. Grupo fica disponível para comandos
```

### **3. Estrutura de Dados do Grupo**

```typescript
interface GroupMetadata {
    id: string                    // ID do grupo
    subject: string              // Nome do grupo
    creation: number             // Timestamp de criação
    owner?: string               // Dono do grupo
    desc?: string                // Descrição do grupo
    participants: Participant[]  // Lista de participantes
    ephemeralDuration?: number   // Duração de mensagens temporárias
}
```

---

## 👥 Como Detecta Quando Alguém Entra

### **1. Detecção do Evento `group-participants.update`**

```typescript
// src/events/group-participants-updated.event.ts
export async function groupParticipantsUpdated(
    client: WASocket, 
    event: {
        id: string,                    // ID do grupo
        author: string,                // Quem fez a ação
        participants: string[],        // Lista de participantes afetados
        action: ParticipantAction     // Tipo de ação (add, remove, promote, demote)
    }, 
    botInfo: Bot
){
    const groupController = new GroupController()
    const isBotUpdate = event.participants[0] == botInfo.host_number
    const group = await groupController.getGroup(event.id)

    if (event.action === 'add') {
        // Novo membro entrou no grupo
        await handleNewParticipant(client, group, botInfo, event.participants[0])
    }
}
```

### **2. Processamento de Novo Membro**

```typescript
async function handleNewParticipant(client: WASocket, group: Group, botInfo: Bot, userId: string){
    // 1. Verificar se participante já existe
    const isParticipant = await groupController.isParticipant(group.id, userId)
    if (isParticipant) return

    // 2. Verificar lista negra
    if (await isParticipantBlacklisted(client, botInfo, group, userId)) return
    
    // 3. Verificar anti-fake
    if (await isParticipantFake(client, botInfo, group, userId)) return
    
    // 4. Enviar boas-vindas
    await sendWelcome(client, group, botInfo, userId)
    
    // 5. Adicionar ao banco
    await groupController.addParticipant(group.id, userId)
}
```

### **3. Fluxo Completo de Detecção de Entrada**

```typescript
// Fluxo quando alguém entra no grupo:
1. Admin adiciona membro ao grupo
2. WhatsApp envia evento 'group-participants.update' com action: 'add'
3. Baileys captura o evento
4. Bot identifica que é uma adição (action === 'add')
5. Sistema verifica se membro já existe no banco
6. Sistema verifica lista negra
7. Sistema verifica anti-fake
8. Se tudo OK: Envia boas-vindas
9. Sistema registra membro no banco
```

---

## 🛡️ Sistema de Validações

### **1. Validação de Lista Negra**

```typescript
async function isParticipantBlacklisted(client: WASocket, botInfo: Bot, group: Group, userId: string){
    const groupController = new GroupController()
    const isUserBlacklisted = group.blacklist.includes(userId)
    const isBotAdmin = await groupController.isParticipantAdmin(group.id, botInfo.host_number)

    if (isBotAdmin && isUserBlacklisted) {
        // Usuário está na lista negra - remove automaticamente
        const replyText = buildText(botTexts.blacklist_ban_message, removeWhatsappSuffix(userId), botInfo.name)
        await removeParticipant(client, group.id, userId)
        await sendTextWithMentions(client, group.id, replyText, [userId], {
            expiration: group.expiration
        })
        return true // Usuário foi removido
    }

    return false // Usuário pode ficar
}
```

### **2. Validação Anti-Fake**

```typescript
async function isParticipantFake(client: WASocket, botInfo: Bot, group: Group, userId: string){
    if (group.antifake.status){
        const groupController = new GroupController()
        const isBotAdmin = await groupController.isParticipantAdmin(group.id, botInfo.host_number)
        const isGroupAdmin = await groupController.isParticipantAdmin(group.id, userId)
        const isBotNumber = userId == botInfo.host_number
        
        if (isBotAdmin){
            const allowedPrefixes = group.antifake.exceptions.prefixes
            const allowedNumbers = group.antifake.exceptions.numbers
            const isAllowedPrefix = allowedPrefixes.filter(prefix => userId.startsWith(prefix)).length > 0
            const isAllowedNumber = allowedNumbers.filter(number => addWhatsappSuffix(number) == userId).length > 0

            // Se não tem exceção e não é admin/bot
            if (!isAllowedPrefix && !isAllowedNumber && !isBotNumber && !isGroupAdmin){
                const replyText = buildText(botTexts.antifake_ban_message, removeWhatsappSuffix(userId), botInfo.name)
                await sendTextWithMentions(client, group.id, replyText, [userId], {
                    expiration: group.expiration
                })
                await removeParticipant(client, group.id, userId)
                return true // Usuário foi removido por ser fake
            }
        }
    }

    return false // Usuário pode ficar
}
```

### **3. Validação de Duplicação**

```typescript
// Evita processar o mesmo evento múltiplas vezes
const isParticipant = await groupController.isParticipant(group.id, userId)
if (isParticipant) return // Já foi processado
```

---

## 🔄 Fluxos de Processamento

### **1. Fluxo: Bot Entra em Grupo**

```mermaid
graph TD
    A[Admin adiciona bot ao grupo] --> B[WhatsApp envia groups.upsert]
    B --> C[Baileys captura evento]
    C --> D[Bot detecta novo grupo]
    D --> E[Registra grupo no banco]
    E --> F[Envia mensagem de apresentação]
    F --> G[Grupo fica disponível]
```

### **2. Fluxo: Alguém Entra no Grupo**

```mermaid
graph TD
    A[Admin adiciona membro] --> B[WhatsApp envia group-participants.update]
    B --> C[Baileys captura evento]
    C --> D[Bot identifica action: 'add']
    D --> E{Membro já existe?}
    E -->|Sim| F[Ignora evento]
    E -->|Não| G{Lista negra?}
    G -->|Sim| H[Remove membro]
    G -->|Não| I{Anti-fake?}
    I -->|Sim| J[Remove membro]
    I -->|Não| K[Envia boas-vindas]
    K --> L[Registra no banco]
```

### **3. Fluxo: Bot Sai do Grupo**

```mermaid
graph TD
    A[Admin remove bot] --> B[WhatsApp envia group-participants.update]
    B --> C[Baileys captura evento]
    C --> D[Bot identifica action: 'remove']
    D --> E{É o próprio bot?}
    E -->|Sim| F[Remove grupo do banco]
    E -->|Não| G[Remove membro do banco]
```

---

## 📝 Exemplos Práticos

### **Exemplo 1: Bot Adicionado ao Grupo**

```
Admin: [Adiciona bot ao grupo "Teste"]

Bot detecta: groups.upsert
Bot processa: 
1. Registra grupo "Teste" no banco
2. Envia mensagem: "🤖 Olá! Fui adicionado ao grupo *Teste*"
3. Grupo fica disponível para comandos

Resultado:
Bot: 🤖 Olá! Fui adicionado ao grupo *Teste*
Bot: Digite *!menu* para ver os comandos disponíveis.
```

### **Exemplo 2: Novo Membro Entra (Boas-Vindas Ativadas)**

```
Admin: [Adiciona João ao grupo]

Bot detecta: group-participants.update (action: 'add')
Bot processa:
1. Verifica se João já existe → Não
2. Verifica lista negra → Não está
3. Verifica anti-fake → Não é fake
4. Envia boas-vindas
5. Registra João no banco

Resultado:
Bot: 👋 Olá, @João
Seja bem vindo(a) ao grupo *Teste*

Digite *!menu* para ver os comandos.
```

### **Exemplo 3: Membro da Lista Negra Entra**

```
Admin: [Adiciona usuário banido ao grupo]

Bot detecta: group-participants.update (action: 'add')
Bot processa:
1. Verifica se usuário já existe → Não
2. Verifica lista negra → ESTÁ NA LISTA!
3. Remove automaticamente
4. Envia mensagem de ban

Resultado:
Bot: 🚫 Usuário 5511999999999 foi removido automaticamente por estar na lista negra do LBOT.
```

### **Exemplo 4: Usuário Fake Entra (Anti-Fake Ativado)**

```
Admin: [Adiciona usuário com número suspeito]

Bot detecta: group-participants.update (action: 'add')
Bot processa:
1. Verifica se usuário já existe → Não
2. Verifica lista negra → Não está
3. Verifica anti-fake → É FAKE!
4. Remove automaticamente
5. Envia mensagem de anti-fake

Resultado:
Bot: 🚫 Usuário 5511888888888 foi removido automaticamente por violar o sistema anti-fake do LBOT.
```

### **Exemplo 5: Membro Sai do Grupo**

```
Membro: [Sai do grupo]

Bot detecta: group-participants.update (action: 'remove')
Bot processa:
1. Verifica se é o próprio bot → Não
2. Remove membro do banco de dados
3. Atualiza lista de participantes

Resultado:
[Sistema atualiza banco de dados silenciosamente]
```

### **Exemplo 6: Bot Removido do Grupo**

```
Admin: [Remove bot do grupo]

Bot detecta: group-participants.update (action: 'remove')
Bot processa:
1. Verifica se é o próprio bot → SIM!
2. Remove grupo do banco de dados
3. Grupo não recebe mais comandos

Resultado:
[Sistema remove grupo do banco silenciosamente]
```

---

## 💻 Códigos de Implementação

### **1. Detecção Principal no Socket**

```typescript
// src/socket.ts
client.ev.process(async(events)=>{
    // Evento de participantes atualizados
    if (events['group-participants.update']){
        const participantsUpdate = events['group-participants.update']
        
        if (isBotReady) {
            await groupParticipantsUpdated(client, participantsUpdate, botInfo)
        } else {
            // Bot não está pronto - coloca na fila
            queueEvent(eventsCache, "group-participants.update", participantsUpdate)
        }
    }
    
    // Evento de novo grupo
    if (events['groups.upsert']){
        const groups = events['groups.upsert']
        
        if (isBotReady) {
            await addedOnGroup(client, groups, botInfo)
        } else {
            // Bot não está pronto - coloca na fila
            queueEvent(eventsCache, "groups.upsert", groups)
        }
    }
})
```

### **2. Processamento de Participantes**

```typescript
// src/events/group-participants-updated.event.ts
export async function groupParticipantsUpdated(
    client: WASocket, 
    event: {
        id: string,                    // ID do grupo
        author: string,                // Quem fez a ação
        participants: string[],        // Participantes afetados
        action: ParticipantAction     // Tipo de ação
    }, 
    botInfo: Bot
){
    const groupController = new GroupController()
    const isBotUpdate = event.participants[0] == botInfo.host_number
    const group = await groupController.getGroup(event.id)

    if (!group) return

    switch (event.action) {
        case 'add':
            // Novo membro entrou
            await handleAddParticipant(client, group, botInfo, event.participants[0])
            break
            
        case 'remove':
            // Membro saiu ou foi removido
            await handleRemoveParticipant(client, group, botInfo, event.participants[0], isBotUpdate)
            break
            
        case 'promote':
            // Membro foi promovido a admin
            await groupController.setAdmin(event.id, event.participants[0], true)
            break
            
        case 'demote':
            // Admin foi rebaixado
            await groupController.setAdmin(event.id, event.participants[0], false)
            break
    }
}
```

### **3. Sistema de Boas-Vindas**

```typescript
async function sendWelcome(client: WASocket, group: Group, botInfo: Bot, userId: string){
    if (group.welcome.status) {
        const customMessage = group.welcome.msg ? group.welcome.msg + "\n\n" : ""
        const welcomeMessage = buildText(
            botTexts.group_welcome_message, 
            removeWhatsappSuffix(userId), 
            group.name, 
            customMessage
        )
        await sendTextWithMentions(client, group.id, welcomeMessage, [userId], {
            expiration: group.expiration
        })
    }
}
```

### **4. Sistema de Cache de Eventos**

```typescript
// src/helpers/events.queue.helper.ts
export function queueEvent(eventsCache: NodeCache, eventType: string, eventData: any){
    const events = eventsCache.get("events") || []
    events.push({type: eventType, data: eventData})
    eventsCache.set("events", events)
}

export async function executeEventQueue(client: WASocket, eventsCache: NodeCache){
    const events = eventsCache.get("events") || []
    
    for (const event of events) {
        switch (event.type) {
            case "group-participants.update":
                await groupParticipantsUpdated(client, event.data, new BotController().getBot())
                break
            case "groups.upsert":
                await addedOnGroup(client, event.data, new BotController().getBot())
                break
        }
    }
    
    eventsCache.del("events")
}
```

---

## 🎯 Conclusão

O sistema de detecção de eventos de grupos é **altamente sofisticado** e oferece:

### **Funcionalidades Principais:**
- ✅ **Detecção em tempo real** de todos os eventos de grupo
- ✅ **Processamento inteligente** com validações automáticas
- ✅ **Sistema de cache** para eventos durante inicialização
- ✅ **Integração com moderação** (anti-fake, lista negra)
- ✅ **Boas-vindas automáticas** personalizáveis
- ✅ **Gestão automática** de banco de dados

### **Eventos Cobertos:**
- ✅ **Bot adicionado** a grupos
- ✅ **Novos membros** entram
- ✅ **Membros saem** ou são removidos
- ✅ **Promoções e rebaixamentos** de admin
- ✅ **Bot removido** de grupos

### **Vantagens:**
- ✅ **Zero intervenção manual** - Tudo automático
- ✅ **Validações de segurança** - Anti-fake e lista negra
- ✅ **Experiência personalizada** - Boas-vindas customizáveis
- ✅ **Banco sempre atualizado** - Dados sincronizados
- ✅ **Performance otimizada** - Cache e filas inteligentes

O sistema garante que o bot **sempre saiba** o que está acontecendo nos grupos e **reaja adequadamente** a cada situação!
