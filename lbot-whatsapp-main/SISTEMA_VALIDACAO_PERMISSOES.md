# Sistema de Validação de Permissões - Bot WhatsApp

## 📋 Índice
1. [Visão Geral](#visão-geral)
2. [Tecnologias Utilizadas](#tecnologias-utilizadas)
3. [Estrutura Hierárquica de Permissões](#estrutura-hierárquica-de-permissões)
4. [Banco de Dados](#banco-de-dados)
5. [Sistema de Validação](#sistema-de-validação)
6. [Comandos por Categoria](#comandos-por-categoria)
7. [Fluxo de Validação](#fluxo-de-validação)
8. [Exemplos Práticos](#exemplos-práticos)
9. [Configurações Especiais](#configurações-especiais)

---

## 🔍 Visão Geral

O bot WhatsApp implementa um sistema robusto de validação de permissões com **3 níveis hierárquicos** de acesso, controlando quem pode executar cada comando em diferentes contextos (global, grupo, privado).

---

## 🛠️ Tecnologias Utilizadas

### **Baileys** - Conexão WhatsApp
- **Biblioteca**: `baileys` (v6.x)
- **Função**: Conectar ao WhatsApp Web API
- **Arquivos principais**:
  - `src/events/message-received.event.ts` - Processamento de mensagens
  - `src/utils/whatsapp.util.ts` - Utilitários do WhatsApp
  - `src/helpers/session.auth.helper.ts` - Autenticação

### **NeDB** - Banco de Dados
- **Tipo**: Banco NoSQL embarcado
- **Arquivos**:
  - `./storage/users.db` - Usuários e permissões
  - `./storage/groups.db` - Grupos e configurações
  - `./storage/participants.groups.db` - Participantes dos grupos
  - `./storage/session.db` - Sessão do WhatsApp

### **TypeScript** - Linguagem
- **Versão**: ES2022
- **Estrutura**: Modular com interfaces bem definidas

---

## 🏗️ Estrutura Hierárquica de Permissões

### 1. 💻 **DONO (Super Admin)**
```typescript
interface User {
    id: string
    name?: string | null
    commands: number
    receivedWelcome: boolean
    owner: boolean      // ← true para DONO
    admin: boolean      // ← true para DONO
    command_rate: UserCommandRate
}
```

**Características:**
- **Identificação**: `message.isBotOwner = true`
- **Primeiro usuário** a executar `!admin` quando não há donos
- **Único** que pode gerenciar outros admins
- **Acesso total** a todos os comandos
- **Exempto** de todas as limitações

**Comandos exclusivos:**
- `!admins` - Listar administradores
- `!addadmin` - Promover usuário a admin
- `!rmadmin` - Rebaixar admin a usuário

### 2. ⭐ **ADMIN (Administrador do Bot)**
```typescript
interface User {
    id: string
    name?: string | null
    commands: number
    receivedWelcome: boolean
    owner: false        // ← false para ADMIN
    admin: true         // ← true para ADMIN
    command_rate: UserCommandRate
}
```

**Características:**
- **Identificação**: `message.isBotAdmin = true`
- **Promovido** pelo DONO via `!addadmin`
- **Acesso** a comandos administrativos
- **Exempto** de taxa de comandos e bloqueios globais
- **NÃO** pode gerenciar outros admins

### 3. 👤 **MEMBRO (Usuário Comum)**
```typescript
interface User {
    id: string
    name?: string | null
    commands: number
    receivedWelcome: boolean
    owner: false        // ← false para MEMBRO
    admin: false        // ← false para MEMBRO
    command_rate: UserCommandRate
}
```

**Características:**
- **Identificação**: `message.isBotAdmin = false`
- **Acesso limitado** aos comandos básicos
- **Sujeito** a todas as restrições do sistema
- **Limitado** por taxa de comandos

---

## 🗄️ Banco de Dados

### **Tabela: users.db**
```typescript
interface User {
    id: string                    // ID do WhatsApp (ex: 5521999999999@s.whatsapp.net)
    name?: string | null         // Nome do usuário
    commands: number             // Contador de comandos executados
    receivedWelcome: boolean     // Se recebeu boas-vindas
    owner: boolean               // Se é dono do bot
    admin: boolean               // Se é admin do bot
    command_rate: {              // Sistema de taxa de comandos
        limited: boolean         // Se está limitado
        expire_limited: number   // Timestamp de expiração do limite
        cmds: number            // Comandos executados no período
        expire_cmds: number     // Timestamp de expiração do período
    }
}
```

**Exemplo de registro:**
```json
{
    "id": "5521999999999@s.whatsapp.net",
    "name": "João Silva",
    "commands": 150,
    "receivedWelcome": true,
    "owner": true,
    "admin": true,
    "command_rate": {
        "limited": false,
        "expire_limited": 0,
        "cmds": 1,
        "expire_cmds": 1703123456
    }
}
```

### **Tabela: groups.db**
```typescript
interface Group {
    id: string                   // ID do grupo (ex: 120363123456789012@g.us)
    name: string                 // Nome do grupo
    description?: string         // Descrição do grupo
    commands_executed: number    // Comandos executados no grupo
    owner?: string              // ID do dono do grupo
    restricted?: boolean        // Se o grupo é restrito
    expiration?: number         // Duração das mensagens efêmeras
    muted: boolean              // Se o grupo está mutado
    welcome: {                  // Sistema de boas-vindas
        status: boolean
        msg: string
    }
    antifake: {                 // Sistema anti-fake
        status: boolean
        exceptions: {
            prefixes: string[]   // Prefixos liberados (ex: ["55", "1"])
            numbers: string[]    // Números liberados
        }
    }
    antilink: {                 // Sistema anti-link
        status: boolean
        exceptions: string[]     // Links liberados
    }
    antiflood: {                // Sistema anti-flood
        status: boolean
        max_messages: number     // Máximo de mensagens
        interval: number         // Intervalo em segundos
    }
    auto_reply: {               // Respostas automáticas
        status: boolean
        config: Array<{
            word: string         // Palavra-chave
            reply: string        // Resposta
        }>
    }
    autosticker: boolean        // Auto-sticker ativo
    block_cmds: string[]        // Comandos bloqueados no grupo
    blacklist: string[]         // Lista negra do grupo
    word_filter: string[]       // Filtro de palavras
}
```

### **Tabela: participants.groups.db**
```typescript
interface Participant {
    group_id: string            // ID do grupo
    user_id: string             // ID do usuário
    admin: boolean              // Se é admin do grupo
    registered_since: string    // Data de registro
    commands: number            // Comandos executados no grupo
    msgs: number               // Mensagens enviadas
    image: number              // Imagens enviadas
    audio: number              // Áudios enviados
    sticker: number            // Stickers enviados
    video: number              // Vídeos enviados
    text: number               // Textos enviados
    other: number              // Outros tipos de mídia
    warnings: number           // Avisos recebidos
    antiflood: {               // Sistema anti-flood do usuário
        expire: number         // Timestamp de expiração
        msgs: number          // Mensagens no período
    }
}
```

---

## 🔐 Sistema de Validação

### **Estrutura de Mensagem**
```typescript
interface Message {
    message_id: string
    sender: string              // ID do remetente
    type: MessageTypes         // Tipo da mensagem
    t: number                  // Timestamp
    chat_id: string            // ID do chat
    expiration?: number        // Expiração da mensagem
    pushname: string           // Nome do usuário
    body: string               // Corpo da mensagem
    caption: string            // Legenda (para mídias)
    mentioned: string[]        // Usuários mencionados
    text_command: string       // Texto do comando
    command: string            // Comando executado
    args: string[]             // Argumentos do comando
    isQuoted: boolean          // Se é resposta
    isGroupMsg: boolean        // Se é mensagem de grupo
    isGroupAdmin: boolean      // Se é admin do grupo
    isBotAdmin: boolean        // Se é admin do bot
    isBotOwner: boolean        // Se é dono do bot
    isBotMessage: boolean      // Se é mensagem do bot
    isBroadcast: boolean       // Se é broadcast
    isMedia: boolean           // Se é mídia
    wa_message: WAMessage      // Mensagem original do Baileys
    // ... outros campos
}
```

### **Processo de Validação**

#### **1. Recebimento da Mensagem**
```typescript
// src/events/message-received.event.ts
export async function messageReceived(client: WASocket, messages: {messages: WAMessage[], requestId?: string, type: MessageUpsertType}, botInfo: Bot, messageCache: NodeCache){
    const userController = new UserController()
    const groupController = new GroupController()
    const idChat = messages.messages[0].key.remoteJid
    const isGroupMsg = idChat?.includes("@g.us")
    const group = (isGroupMsg && idChat) ? await groupController.getGroup(idChat) : null
    let message = await formatWAMessage(messages.messages[0], group, botInfo.host_number)

    if (message) {
        await userController.registerUser(message.sender, message.pushname)
        
        if (!isGroupMsg) {
            const needCallCommand = await handlePrivateMessage(client, botInfo, message)
            if (needCallCommand) {
                await commandInvoker(client, botInfo, message, null)
            }
        } else if (group) {
            const needCallCommand = await handleGroupMessage(client, group, botInfo, message)
            if (needCallCommand) {
                await commandInvoker(client, botInfo, message, group)
            }
        }
    }
}
```

#### **2. Formatação da Mensagem**
```typescript
// src/utils/whatsapp.util.ts
export async function formatWAMessage(waMessage: WAMessage, group: Group | null, botHostNumber: string): Promise<Message | null> {
    // ... código de formatação ...
    
    // Validação de permissões
    const isGroupAdmin = group ? await groupController.isParticipantAdmin(group.id, sender) : false
    const isBotAdmin = await userController.isUserAdmin(sender)
    const isBotOwner = await userController.isUserOwner(sender)
    
    return {
        // ... campos da mensagem ...
        isGroupAdmin,
        isBotAdmin,
        isBotOwner,
        // ... outros campos ...
    }
}
```

#### **3. Validação de Comandos**
```typescript
// src/helpers/command.invoker.helper.ts
export async function commandInvoker(client: WASocket, botInfo: Bot, message: Message, group: Group | null){
    const categoryCommand = getCommandCategory(botInfo.prefix, message.command)
    const commandName = waUtil.removePrefix(botInfo.prefix, message.command)

    switch (categoryCommand) {
        case 'admin':
            // Validação para comandos de administração
            if (!message.isBotAdmin) {
                throw new Error(botTexts.permission.admin_bot_only)
            }
            break
            
        case 'group':
            // Validação para comandos de grupo
            if (!message.isGroupMsg || !group) {
                throw new Error(botTexts.permission.group)
            }
            break
            
        // ... outras categorias
    }
}
```

---

## 📂 Comandos por Categoria

### **🔧 Comandos de ADMINISTRAÇÃO** (Categoria: `admin`)

**Validação**: `message.isBotAdmin = true`

| Comando | Função | Validação Especial |
|---------|--------|-------------------|
| `!admin` | Menu de administração | - |
| `!grupos` | Listar grupos | - |
| `!sair` | Sair de grupo | - |
| `!sairgrupos` | Sair de todos os grupos | - |
| `!linkgrupo` | Link do grupo | Bot deve ser admin do grupo |
| `!comandospv` | Comandos no PV | - |
| `!modoadmin` | Modo admin | - |
| `!taxacomandos` | Taxa de comandos | - |
| `!autostickerpv` | Auto-sticker no PV | - |
| `!bcmdglobal` | Bloquear comandos globalmente | - |
| `!dcmdglobal` | Desbloquear comandos globalmente | - |
| `!entrargrupo` | Entrar em grupo | - |
| `!bcgrupos` | Broadcast para grupos | - |
| `!fotobot` | Alterar foto do bot | - |
| `!nomebot` | Alterar nome do bot | - |
| `!prefixo` | Alterar prefixo | - |
| `!listablock` | Listar bloqueados | - |
| `!bloquear` | Bloquear usuário | - |
| `!desbloquear` | Desbloquear usuário | - |
| `!recado` | Alterar status | - |
| `!usuario` | Dados do usuário | - |
| `!desligar` | Desligar bot | - |
| `!ping` | Informações do sistema | - |

**Comandos EXCLUSIVOS do DONO**:
| Comando | Função | Validação |
|---------|--------|-----------|
| `!admins` | Listar admins | `message.isBotOwner = true` |
| `!addadmin` | Adicionar admin | `message.isBotOwner = true` |
| `!rmadmin` | Remover admin | `message.isBotOwner = true` |

### **👥 Comandos de GRUPO** (Categoria: `group`)

**Validação**: `message.isGroupMsg = true` AND `group != null`

| Comando | Função | Validação Especial |
|---------|--------|-------------------|
| `!grupo` | Dados do grupo | - |
| `!aviso` | Dar aviso | Admin do grupo + Bot admin do grupo |
| `!rmaviso` | Remover aviso | Admin do grupo + Bot admin do grupo |
| `!zeraravisos` | Zerar avisos | Admin do grupo + Bot admin do grupo |
| `!addfiltros` | Adicionar filtros | Admin do grupo + Bot admin do grupo |
| `!rmfiltros` | Remover filtros | Admin do grupo + Bot admin do grupo |
| `!fotogrupo` | Alterar foto | Admin do grupo + Bot admin do grupo |
| `!addlista` | Adicionar à lista negra | Admin do grupo + Bot admin do grupo |
| `!rmlista` | Remover da lista negra | Admin do grupo + Bot admin do grupo |
| `!listanegra` | Ver lista negra | Admin do grupo + Bot admin do grupo |
| `!add` | Adicionar membro | Admin do grupo + Bot admin do grupo |
| `!ban` | Banir membro | Admin do grupo + Bot admin do grupo |
| `!promover` | Promover a admin | Admin do grupo + Bot admin do grupo |
| `!rebaixar` | Rebaixar admin | Admin do grupo + Bot admin do grupo |
| `!mt` | Marcar todos | Admin do grupo |
| `!mm` | Marcar membros | Admin do grupo |
| `!adms` | Marcar admins | - |
| `!dono` | Ver dono do grupo | - |
| `!mutar` | Mutar grupo | Admin do grupo |
| `!link` | Link do grupo | Admin do grupo + Bot admin do grupo |
| `!rlink` | Redefinir link | Admin do grupo + Bot admin do grupo |
| `!restrito` | Modo restrito | Admin do grupo + Bot admin do grupo |
| `!autoresp` | Resposta automática | Admin do grupo + Bot admin do grupo |
| `!addresp` | Adicionar resposta | Admin do grupo + Bot admin do grupo |
| `!rmresp` | Remover resposta | Admin do grupo + Bot admin do grupo |
| `!respostas` | Ver respostas | Admin do grupo + Bot admin do grupo |
| `!antilink` | Anti-link | Admin do grupo + Bot admin do grupo |
| `!addexlink` | Adicionar exceção link | Admin do grupo + Bot admin do grupo |
| `!rmexlink` | Remover exceção link | Admin do grupo + Bot admin do grupo |
| `!autosticker` | Auto-sticker | Admin do grupo |
| `!bemvindo` | Boas-vindas | Admin do grupo |
| `!antifake` | Anti-fake | Admin do grupo + Bot admin do grupo |
| `!addexfake` | Adicionar exceção fake | Admin do grupo + Bot admin do grupo |
| `!rmexfake` | Remover exceção fake | Admin do grupo + Bot admin do grupo |
| `!antiflood` | Anti-flood | Admin do grupo + Bot admin do grupo |
| `!apg` | Apagar mensagem | Admin do grupo + Bot admin do grupo |
| `!topativos` | Top ativos | Admin do grupo |
| `!membro` | Dados do membro | Admin do grupo |
| `!inativos` | Membros inativos | Admin do grupo |
| `!bcmd` | Bloquear comandos no grupo | Admin do grupo |
| `!dcmd` | Desbloquear comandos no grupo | Admin do grupo |

### **ℹ️ Comandos de INFORMAÇÃO** (Categoria: `info`)

**Validação**: Sem restrições especiais

| Comando | Função | Validação |
|---------|--------|-----------|
| `!menu` | Menu de comandos | - |
| `!help` | Ajuda | - |
| `!status` | Status do bot | - |
| `!info` | Informações | - |

### **🛠️ Comandos de UTILIDADE** (Categoria: `utility`)

**Validação**: Sem restrições especiais

| Comando | Função | Validação |
|---------|--------|-----------|
| `!ping` | Ping | - |
| `!hora` | Horário | - |
| `!data` | Data | - |
| `!clima` | Clima | - |

### **🎨 Comandos de STICKER** (Categoria: `sticker`)

**Validação**: Sem restrições especiais

| Comando | Função | Validação |
|---------|--------|-----------|
| `!s` | Criar sticker | - |
| `!sgif` | Criar sticker animado | - |
| `!sticker` | Criar sticker | - |

### **📥 Comandos de DOWNLOAD** (Categoria: `download`)

**Validação**: Sem restrições especiais

| Comando | Função | Validação |
|---------|--------|-----------|
| `!play` | Baixar áudio | - |
| `!yt` | Baixar do YouTube | - |
| `!ig` | Baixar do Instagram | - |

### **🎲 Comandos VARIADOS** (Categoria: `misc`)

**Validação**: Sem restrições especiais

| Comando | Função | Validação |
|---------|--------|-----------|
| `!dado` | Rolar dado | - |
| `!moeda` | Jogar moeda | - |
| `!piada` | Contar piada | - |

---

## 🔄 Fluxo de Validação

### **1. Processamento de Mensagem Privada**
```typescript
// src/helpers/message.handler.helper.ts
export async function handlePrivateMessage(client: WASocket, botInfo: Bot, message: Message){
    // 1. Verificar se usuário está bloqueado
    if (await procs.isUserBlocked(client, message)) {
        return false
    }

    // 2. Atualizar nome do usuário
    await procs.updateUserName(message)

    // 3. Verificar se é registro de dono
    if (await procs.isOwnerRegister(client, botInfo, message)) {
        return false
    }

    // 4. Verificar se PV está liberado
    if (procs.isIgnoredByPvAllowed(botInfo, message)) {
        return false
    }

    // 5. Verificar modo admin
    if (procs.isIgnoredByAdminMode(botInfo, message)) {
        return false
    }

    // 6. Enviar boas-vindas se necessário
    await procs.sendPrivateWelcome(client, botInfo, message)

    // 7. Ler mensagem
    await procs.readUserMessage(client, message)

    // 8. Processar comando se for válido
    if (isCommand || isAutosticker){
        // Verificar taxa de comandos
        if (await procs.isUserLimitedByCommandRate(client, botInfo, message)) {
            return false
        }

        // Verificar se comando está bloqueado globalmente
        if (await procs.isCommandBlockedGlobally(client, botInfo, message)) {
            return false
        }

        // Incrementar contadores
        await procs.incrementUserCommandsCount(message)
        procs.incrementBotCommandsCount()

        return true
    }

    return false
}
```

### **2. Processamento de Mensagem de Grupo**
```typescript
// src/helpers/message.handler.helper.ts
export async function handleGroupMessage(client: WASocket, group: Group, botInfo: Bot, message: Message){
    // 1. Atualizar nome do usuário
    await procs.updateUserName(message)

    // 2. Verificar se grupo está restrito
    if (await procs.isBotLimitedByGroupRestricted(group, botInfo)) {
        return false
    }

    // 3. Verificar anti-link
    if (await procs.isDetectedByAntiLink(client, botInfo, group, message)) {
        return false
    }

    // 4. Verificar filtro de palavras
    if (await procs.isDetectedByWordFilter(client, botInfo, group, message)) {
        return false
    }

    // 5. Verificar anti-flood
    if (await procs.isDetectedByAntiFlood(client, botInfo, group, message)) {
        return false
    }

    // 6. Verificar registro de dono
    if (await procs.isOwnerRegister(client, botInfo, message)) {
        return false
    }

    // 7. Incrementar atividade do participante
    await procs.incrementParticipantActivity(message, isCommand)

    // 8. Verificar se grupo está mutado
    if (procs.isIgnoredByGroupMuted(group, message)) {
        return false
    }

    // 9. Verificar modo admin
    if (procs.isIgnoredByAdminMode(botInfo, message)) {
        return false
    }

    // 10. Verificar se usuário está bloqueado
    if (await procs.isUserBlocked(client, message)) {
        return false
    }

    // 11. Ler mensagem
    await procs.readUserMessage(client, message)

    // 12. Processar comando se for válido
    if (isCommand || isAutosticker){
        // Verificar taxa de comandos
        if (await procs.isUserLimitedByCommandRate(client, botInfo, message)) {
            return false
        }

        // Verificar se comando está bloqueado globalmente
        if (await procs.isCommandBlockedGlobally(client, botInfo, message)) {
            return false
        }

        // Verificar se comando está bloqueado no grupo
        if (await procs.isCommandBlockedGroup(client, group, botInfo, message)) {
            return false
        }

        // Incrementar contadores
        await procs.incrementUserCommandsCount(message)
        procs.incrementBotCommandsCount()
        await procs.incrementGroupCommandsCount(group)

        return true
    } else {
        // Processar resposta automática
        await procs.autoReply(client, botInfo, group, message)
        return false
    }
}
```

---

## 📝 Exemplos Práticos

### **Exemplo 1: Usuário Comum Tentando Usar Comando Admin**
```typescript
// Usuário: 5521999999999@s.whatsapp.net
// Comando: !admin
// Permissão: isBotAdmin = false

// Resultado:
throw new Error("Apenas *administradores do bot* podem usar este comando.")
```

### **Exemplo 2: Admin Tentando Promover Outro Admin**
```typescript
// Usuário: 5521999999999@s.whatsapp.net (admin)
// Comando: !addadmin @usuario
// Permissão: isBotOwner = false

// Resultado:
throw new Error("Apenas o *dono do bot* pode usar este comando.")
```

### **Exemplo 3: Comando de Grupo em Mensagem Privada**
```typescript
// Usuário: 5521999999999@s.whatsapp.net
// Comando: !ban @usuario
// Contexto: Mensagem privada

// Resultado:
throw new Error("Este comando só pode ser usado em *grupos*.")
```

### **Exemplo 4: Comando Bloqueado Globalmente**
```typescript
// Usuário: 5521999999999@s.whatsapp.net (membro)
// Comando: !s
// Status: Comando bloqueado globalmente

// Resultado:
throw new Error("O comando *!s* está indisponível no momento por ordem do administrador, tente novamente mais tarde.")
```

### **Exemplo 5: Taxa de Comandos Excedida**
```typescript
// Usuário: 5521999999999@s.whatsapp.net (membro)
// Comando: !ping
// Status: Taxa excedida (5 comandos/minuto)

// Resultado:
throw new Error("Você está impossibilitado de mandar comandos por *60* segundos, pega leve cara.")
```

---

## ⚙️ Configurações Especiais

### **Modo Admin**
```typescript
// src/helpers/message.procedures.helper.ts
export function isIgnoredByAdminMode(bot: Bot, message: Message){
    return (bot.admin_mode && !message.isBotAdmin)
}
```

**Quando ativado:**
- Apenas admins do bot podem usar comandos
- Membros comuns são ignorados
- Controlado via `!modoadmin`

### **Taxa de Comandos**
```typescript
// src/helpers/message.procedures.helper.ts
export async function isUserLimitedByCommandRate(client: WASocket, botInfo: Bot, message: Message){
    if (botInfo.command_rate.status){
        const currentTimestamp = Math.round(moment.now()/1000)
        const { isBotAdmin } = message
        const user = await userController.getUser(message.sender)

        // Admins não são limitados
        if (isBotAdmin) return false

        if (user){
            let isUserLimited : boolean

            if (user.command_rate.limited){
                const hasExpiredLimited = currentTimestamp > user.command_rate.expire_limited

                if (hasExpiredLimited) await userController.setLimitedUser(user.id, false, botInfo, currentTimestamp)

                isUserLimited = hasExpiredLimited ? false : true
            } else {
                const hasExpiredCommands = currentTimestamp > user.command_rate.expire_cmds

                if (hasExpiredCommands) await userController.expireCommandsRate(user.id, currentTimestamp)
                else await userController.incrementCommandRate(user.id)

                if (!hasExpiredCommands && user.command_rate.cmds >= botInfo.command_rate.max_cmds_minute) {
                    await userController.setLimitedUser(user.id, true, botInfo, currentTimestamp)
                    isUserLimited = true
                } else {
                    isUserLimited = false
                }
            }

            if (isUserLimited) {
                const replyText = buildText(botTexts.command_rate_limited_message, botInfo.command_rate.block_time)
                await waUtil.replyText(client, message.chat_id, replyText, message.wa_message, { expiration: message.expiration })
                return true
            }
        } else {
            await userController.registerUser(message.sender, message.pushname)
        }
    }

    return false
}
```

**Configuração:**
- `max_cmds_minute`: Máximo de comandos por minuto
- `block_time`: Tempo de bloqueio em segundos
- **Admins são exemptos** da taxa

### **Sistema de Bloqueio de Comandos**

#### **Bloqueio Global**
```typescript
// src/helpers/message.procedures.helper.ts
export async function isCommandBlockedGlobally(client: WASocket, botInfo: Bot, message: Message ){
    const commandBlocked = botInfo.block_cmds.includes(waUtil.removePrefix(botInfo.prefix, message.command))

    if (commandBlocked && !message.isBotAdmin){
        const replyText = buildText(botTexts.globally_blocked_command, message.command)
        await waUtil.replyText(client, message.chat_id, replyText, message.wa_message, {expiration: message.expiration})
        return true
    }

    return false
}
```

#### **Bloqueio por Grupo**
```typescript
// src/helpers/message.procedures.helper.ts
export async function isCommandBlockedGroup(client: WASocket, group: Group, botInfo: Bot, message: Message){
    const commandBlocked = group.block_cmds.includes(waUtil.removePrefix(botInfo.prefix, message.command))

    if (commandBlocked && !message.isGroupAdmin){
        const replyText = buildText(botTexts.group_blocked_command, message.command)
        await waUtil.replyText(client, message.chat_id, replyText, message.wa_message, {expiration: message.expiration})
        return true
    }

    return false
}
```

---

## 🔧 Implementação Técnica

### **Conexão com WhatsApp via Baileys**
```typescript
// src/app.ts
import { makeWASocket, DisconnectReason, useMultiFileAuthState } from "baileys"

const { state, saveCreds } = await useMultiFileAuthState('./auth_info_baileys')
const sock = makeWASocket({
    auth: state,
    printQRInTerminal: true,
    logger: pino({ level: 'silent' }),
    browser: ['LBot', 'Desktop', '1.0.0']
})

// Eventos de conexão
sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect } = update
    if(connection === 'close') {
        const shouldReconnect = (lastDisconnect?.error as any)?.output?.statusCode !== DisconnectReason.loggedOut
        if(shouldReconnect) {
            connectToWhatsApp()
        }
    } else if(connection === 'open') {
        console.log('Conectado ao WhatsApp!')
    }
})
```

### **Sistema de Autenticação**
```typescript
// src/helpers/session.auth.helper.ts
export async function useNeDBAuthState() : Promise<{ state: AuthenticationState, saveCreds: () => Promise<void>}> {
    const write = async (data: any, key: string) => {
        await db.updateAsync({key}, { $set: { data: JSON.stringify(data, BufferJSON.replacer) }}, {upsert: true})
    }

    const read = async (key: string) => {
        const result = await db.findOneAsync({key})
        return result ? JSON.parse(result.data, BufferJSON.reviver) : null
    }

    const remove = async (key: string) => {
        await db.removeAsync({ key }, {multi: false})
    }

    const creds: AuthenticationCreds = await read("creds") || initAuthCreds()

    return {
        state: {
            creds,
            keys: {
                get: async (type, ids) => {
                    const data: { [_: string]: SignalDataTypeMap[typeof type] } = {}
                    await Promise.all(
                        ids.map(async id => {
                            let value = await read(`${type}-${id}`)
                            if (type === "app-state-sync-key" && value) {
                                value = WAProto.Message.AppStateSyncKeyData.fromObject(value)
                            }
                            data[id] = value
                        })
                    )
                    return data
                },
                set: async (data: any) => {
                    const tasks: Promise<void>[] = [];
                    for (const category in data) {
                        for (const id in data[category]) {
                            const value = data[category][id]
                            const key = `${category}-${id}`
                            tasks.push(value ? write(value, key) : remove(key))
                        }
                    }
                    await Promise.all(tasks)
                }
            }
        },
        saveCreds: async () => {
            await write(creds, "creds")
        }
    }
}
```

---

## 📊 Resumo das Validações

| Nível | Identificação | Acesso | Limitações | Comandos Exclusivos |
|-------|---------------|--------|------------|-------------------|
| **DONO** | `isBotOwner = true` | Total | Nenhuma | `!admins`, `!addadmin`, `!rmadmin` |
| **ADMIN** | `isBotAdmin = true` | Administrativo | Nenhuma | Comandos de admin |
| **MEMBRO** | `isBotAdmin = false` | Básico | Taxa, bloqueios | Comandos básicos |

### **Validações por Contexto**
- **Global**: Aplicado a todos os usuários
- **Grupo**: Aplicado apenas em grupos
- **Privado**: Aplicado apenas em mensagens privadas
- **Admin do Grupo**: Aplicado apenas para admins do grupo
- **Bot Admin do Grupo**: Aplicado apenas quando bot é admin do grupo

---

## 🚀 Conclusão

O sistema de validação de permissões do bot WhatsApp é **robusto**, **hierárquico** e **granular**, permitindo controle fino sobre quem pode executar cada comando em diferentes contextos. Utiliza **Baileys** para conexão com o WhatsApp e **NeDB** para persistência de dados, garantindo eficiência e confiabilidade.

O sistema é **extensível** e **manutenível**, com validações claras e bem documentadas, facilitando futuras implementações e modificações.
