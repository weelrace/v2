# Sistema de Banco de Dados e Verificações - Bot WhatsApp
## Arquitetura Completa de Dados e Validações

---

## 📋 Índice
1. [Visão Geral](#visão-geral)
2. [Arquitetura do Banco de Dados](#arquitetura-do-banco-de-dados)
3. [Estrutura de Dados](#estrutura-de-dados)
4. [Sistema de Verificações](#sistema-de-verificações)
5. [Operações CRUD](#operações-crud)
6. [Validações de Permissão](#validações-de-permissão)
7. [Sistema de Cache](#sistema-de-cache)
8. [Migrações e Backup](#migrações-e-backup)
9. [Performance e Otimização](#performance-e-otimização)
10. [Exemplos Práticos](#exemplos-práticos)

---

## 🔍 Visão Geral

O bot WhatsApp utiliza um **sistema de banco de dados robusto** baseado em **NeDB** (NoSQL embarcado) com **4 arquivos principais** que gerenciam todos os dados do sistema. O sistema implementa **verificações rigorosas** em múltiplas camadas para garantir **integridade**, **segurança** e **performance**.

### **Características Principais:**
- ✅ **4 bancos especializados** para diferentes tipos de dados
- ✅ **Sistema de verificação** em 3 camadas (usuário, grupo, comando)
- ✅ **Validações automáticas** de permissões e integridade
- ✅ **Sistema de migração** para atualizações de schema
- ✅ **Cache inteligente** para otimização de performance
- ✅ **Backup automático** e recuperação de dados

---

## 🏗️ Arquitetura do Banco de Dados

### **1. Estrutura de Arquivos**
```
storage/
├── users.db                    # Usuários e permissões
├── groups.db                   # Grupos e configurações
├── participants.groups.db      # Participantes dos grupos
├── session.db                  # Sessão do WhatsApp
└── bot.json                    # Configurações do bot
```

### **2. Tecnologias Utilizadas**
- **NeDB**: Banco NoSQL embarcado (substituindo MongoDB)
- **TypeScript**: Type-safety e interfaces bem definidas
- **Moment.js**: Manipulação de datas e timestamps
- **Deep Merge**: Fusão inteligente de objetos para migrações

### **3. Padrão de Arquitetura**
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Controllers   │───▶│    Services     │───▶│   NeDB Files    │
│                 │    │                 │    │                 │
│ - BotController │    │ - UserService   │    │ - users.db      │
│ - GroupController│   │ - GroupService  │    │ - groups.db     │
│ - UserController│    │ - ParticipantService│ │ - participants  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

---

## 📊 Estrutura de Dados

### **1. Tabela: users.db**
```typescript
interface User {
    id: string                   // ID único do usuário (ex: 5521999999999@s.whatsapp.net)
    name?: string | null         // Nome do usuário
    commands: number             // Total de comandos executados
    receivedWelcome: boolean     // Se recebeu boas-vindas privadas
    owner: boolean               // Se é dono do bot (Super Admin)
    admin: boolean               // Se é admin do bot
    command_rate: {              // Sistema de taxa de comandos
        limited: boolean         // Se está limitado por taxa
        expire_limited: number   // Timestamp de expiração do limite
        cmds: number             // Comandos executados no período
        expire_cmds: number      // Timestamp de expiração dos comandos
    }
}
```

**Campos Calculados:**
- `isBotOwner`: Calculado dinamicamente (`owner: true`)
- `isBotAdmin`: Calculado dinamicamente (`admin: true`)
- `isGroupAdmin`: Verificado via `participants.groups.db`

### **2. Tabela: groups.db**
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

### **3. Tabela: participants.groups.db**
```typescript
interface Participant {
    group_id: string            // ID do grupo
    user_id: string             // ID do usuário
    registered_since: Date      // Data de registro no grupo
    commands: number            // Comandos executados no grupo
    admin: boolean              // Se é admin do grupo
    msgs: number                // Mensagens enviadas
    image: number               // Imagens enviadas
    audio: number               // Áudios enviados
    sticker: number             // Stickers enviados
    video: number               // Vídeos enviados
    text: number                // Textos enviados
    other: number               // Outros tipos de mídia
    warnings: number            // Avisos recebidos
    antiflood: {                // Sistema anti-flood
        expire: number          // Timestamp de expiração
        msgs: number            // Mensagens no período
    }
}
```

### **4. Arquivo: bot.json**
```typescript
interface Bot {
    started: number              // Timestamp de início
    host_number: string          // Número do bot
    name: string                 // Nome do bot
    prefix: string               // Prefixo dos comandos
    executed_cmds: number        // Comandos executados globalmente
    db_migrated: boolean         // Se foi migrado
    autosticker: boolean         // Auto-sticker global
    commands_pv: boolean         // Comandos em PV
    admin_mode: boolean          // Modo admin
    block_cmds: string[]         // Comandos bloqueados globalmente
    command_rate: {              // Taxa de comandos global
        status: boolean
        max_cmds_minute: number
        block_time: number
    }
}
```

---

## 🔐 Sistema de Verificações

### **1. Verificações de Usuário**
```typescript
// src/helpers/message.procedures.helper.ts

// Verificar se usuário está bloqueado
export async function isUserBlocked(client: WASocket, message: Message): Promise<boolean> {
    const user = await userController.getUser(message.sender)
    return user?.blocked || false
}

// Verificar se usuário recebeu boas-vindas
export async function sendPrivateWelcome(client: WASocket, botInfo: Bot, message: Message) {
    const user = await userController.getUser(message.sender)
    
    if (user && !user.receivedWelcome) {
        const replyText = buildText(botTexts.new_user, botInfo.name, message.pushname)
        await waUtil.sendText(client, message.chat_id, replyText, {expiration: message.expiration})
        await userController.setReceivedWelcome(user.id, true)
    }
}

// Verificar taxa de comandos
export async function isUserLimitedByCommandRate(client: WASocket, botInfo: Bot, message: Message): Promise<boolean> {
    if (!botInfo.command_rate.status) return false
    
    const user = await userController.getUser(message.sender)
    if (!user || message.isBotAdmin) return false

    const currentTimestamp = Math.round(moment.now()/1000)
    
    if (user.command_rate.limited) {
        const hasExpiredLimited = currentTimestamp > user.command_rate.expire_limited
        if (hasExpiredLimited) {
            await userController.setLimitedUser(user.id, false, botInfo, currentTimestamp)
            return false
        }
        return true
    } else {
        const hasExpiredCommands = currentTimestamp > user.command_rate.expire_cmds
        if (hasExpiredCommands) {
            await userController.expireCommandsRate(user.id, currentTimestamp)
        } else {
            await userController.incrementCommandRate(user.id)
        }

        if (!hasExpiredCommands && user.command_rate.cmds >= botInfo.command_rate.max_cmds_minute) {
            await userController.setLimitedUser(user.id, true, botInfo, currentTimestamp)
            return true
        }
        return false
    }
}
```

### **2. Verificações de Grupo**
```typescript
// Verificar se comando está bloqueado no grupo
export async function isCommandBlockedGroup(client: WASocket, group: Group, botInfo: Bot, message: Message): Promise<boolean> {
    const commandName = waUtil.removePrefix(botInfo.prefix, message.command)
    const isCommandBlocked = group.block_cmds.includes(commandName)
    
    if (isCommandBlocked) {
        const replyText = buildText(botTexts.group_blocked_command, commandName)
        await waUtil.replyText(client, group.id, replyText, message.wa_message, {expiration: message.expiration})
        return true
    }
    return false
}

// Verificar se usuário está na lista negra
export async function isUserBlacklisted(group: Group, userId: string): Promise<boolean> {
    return group.blacklist.includes(userId)
}

// Verificar se usuário é admin do grupo
export async function isGroupAdmin(groupId: string, userId: string): Promise<boolean> {
    const participantService = new ParticipantService()
    return await participantService.isGroupAdmin(groupId, userId)
}

// Verificar se bot é admin do grupo
export async function isBotGroupAdmin(groupId: string, botHostNumber: string): Promise<boolean> {
    const participantService = new ParticipantService()
    return await participantService.isGroupAdmin(groupId, botHostNumber)
}
```

### **3. Verificações de Comando**
```typescript
// Verificar se comando está bloqueado globalmente
export async function isCommandBlockedGlobally(client: WASocket, botInfo: Bot, message: Message): Promise<boolean> {
    const commandName = waUtil.removePrefix(botInfo.prefix, message.command)
    const isCommandBlocked = botInfo.block_cmds.includes(commandName)
    
    if (isCommandBlocked) {
        const replyText = buildText(botTexts.globally_blocked_command, commandName)
        await waUtil.replyText(client, message.chat_id, replyText, message.wa_message, {expiration: message.expiration})
        return true
    }
    return false
}

// Verificar se comando existe
export function commandExist(prefix: string, command: string): boolean {
    const commandName = waUtil.removePrefix(prefix, command)
    return Object.keys(allCommands).includes(commandName)
}

// Verificar permissões de comando
export function hasPermission(message: Message, requiredPermission: 'admin' | 'owner' | 'group_admin'): boolean {
    switch (requiredPermission) {
        case 'owner':
            return message.isBotOwner
        case 'admin':
            return message.isBotAdmin
        case 'group_admin':
            return message.isGroupAdmin
        default:
            return false
    }
}
```

---

## 🔄 Operações CRUD

### **1. UserService - Operações de Usuário**
```typescript
export class UserService {
    // CREATE - Registrar usuário
    public async registerUser(userId: string, name?: string|null): Promise<void> {
        const user = await this.getUser(userId)
        if (user || !userId.endsWith('@s.whatsapp.net')) return 
    
        const userData: User = {
            ...this.defaultUser,
            id: userId,
            name
        }
        await db.insertAsync(userData)
    }

    // READ - Buscar usuário
    public async getUser(userId: string): Promise<User | null> {
        return await db.findOneAsync({id: userId}) as User | null
    }

    // READ - Buscar todos os usuários
    public async getUsers(): Promise<User[]> {
        return await db.findAsync({}) as User[]
    }

    // UPDATE - Atualizar nome
    public async setName(userId: string, name: string): Promise<void> {
        await db.updateAsync({id: userId}, {$set: {name}})
    }

    // UPDATE - Definir como admin
    public async setAdmin(userId: string, admin: boolean): Promise<void> {
        await db.updateAsync({id: userId}, {$set: {admin}})
    }

    // UPDATE - Definir como dono
    public async setOwner(userId: string): Promise<void> {
        await db.updateAsync({id: userId}, {$set: {owner: true, admin: true}})
    }

    // UPDATE - Incrementar comandos
    public async increaseUserCommandsCount(userId: string): Promise<void> {
        await db.updateAsync({id: userId}, {$inc: {commands: 1}})
    }

    // UPDATE - Gerenciar taxa de comandos
    public async setLimitedUser(userId: string, isLimited: boolean, botInfo: Bot, currentTimestamp: number): Promise<void> {
        if (isLimited) {
            await db.updateAsync({id: userId}, {
                $set: {
                    'command_rate.limited': isLimited,
                    'command_rate.expire_limited': currentTimestamp + botInfo.command_rate.block_time
                }
            })
        } else {
            await db.updateAsync({id: userId}, {
                $set: {
                    'command_rate.limited': isLimited,
                    'command_rate.expire_limited': 0,
                    'command_rate.cmds': 1,
                    'command_rate.expire_cmds': currentTimestamp + 60
                }
            })
        }
    }
}
```

### **2. GroupService - Operações de Grupo**
```typescript
export class GroupService {
    // CREATE - Registrar grupo
    public async registerGroup(groupMetadata: GroupMetadata): Promise<Group> {
        const group = await this.getGroup(groupMetadata.id)
        if (group) return group

        const groupData: Group = {
            ...this.defaultGroup,
            id: groupMetadata.id,
            name: groupMetadata.subject,
            description: groupMetadata.desc,
            owner: groupMetadata.owner,
            restricted: groupMetadata.announce,
            expiration: groupMetadata.ephemeralDuration
        }

        const newGroup = await db.insertAsync(groupData) as Group

        // Registrar participantes
        for (let participant of groupMetadata.participants) {
            const isAdmin = (participant.admin) ? true : false
            await this.participantService.addParticipant(groupMetadata.id, participant.id, isAdmin)
        }

        return newGroup
    }

    // READ - Buscar grupo
    public async getGroup(groupId: string): Promise<Group | null> {
        return await db.findOneAsync({id: groupId}) as Group | null
    }

    // READ - Buscar todos os grupos
    public async getAllGroups(): Promise<Group[]> {
        return await db.findAsync({}) as Group[]
    }

    // UPDATE - Atualizar nome do grupo
    public async setName(groupId: string, name: string): Promise<void> {
        await db.updateAsync({id: groupId}, {$set: {name}})
    }

    // UPDATE - Configurar boas-vindas
    public async setWelcome(groupId: string, status: boolean, msg: string): Promise<void> {
        await db.updateAsync({id: groupId}, {
            $set: {
                "welcome.status": status,
                "welcome.msg": msg
            }
        })
    }

    // UPDATE - Configurar anti-fake
    public async setAntifake(groupId: string, status: boolean): Promise<void> {
        await db.updateAsync({id: groupId}, {$set: {"antifake.status": status}})
    }

    // UPDATE - Gerenciar lista negra
    public async setBlacklist(groupId: string, userId: string, operation: 'add' | 'remove'): Promise<void> {
        if (operation === 'add') {
            await db.updateAsync({id: groupId}, {$push: {blacklist: userId}})
        } else {
            await db.updateAsync({id: groupId}, {$pull: {blacklist: userId}})
        }
    }

    // UPDATE - Bloquear comandos no grupo
    public async setBlockedCommands(groupId: string, prefix: string, commands: string[], operation: 'add' | 'remove'): Promise<string[]> {
        const group = await this.getGroup(groupId)
        const commandsWithoutPrefix = commands.map(command => removePrefix(prefix, command))

        if (operation === 'add') {
            const blockCommands = commandsWithoutPrefix.filter(command => !group?.block_cmds.includes(command))
            await db.updateAsync({id: groupId}, {$push: {block_cmds: {$each: blockCommands}}})
            return blockCommands.map(command => prefix + command)
        } else {
            const unblockCommands = commandsWithoutPrefix.filter(command => group?.block_cmds.includes(command))
            await db.updateAsync({id: groupId}, {$pull: {block_cmds: {$in: unblockCommands}}})
            return unblockCommands.map(command => prefix + command)
        }
    }

    // DELETE - Remover grupo
    public async removeGroup(groupId: string): Promise<void> {
        await this.participantService.removeParticipants(groupId)
        await db.removeAsync({id: groupId}, {multi: true})
    }
}
```

### **3. ParticipantService - Operações de Participantes**
```typescript
export class ParticipantService {
    // CREATE - Adicionar participante
    public async addParticipant(groupId: string, userId: string, isAdmin: boolean): Promise<void> {
        const isGroupParticipant = await this.isGroupParticipant(groupId, userId)
        if (isGroupParticipant) return
        
        const participant: Participant = {
            ...this.defaultParticipant,
            group_id: groupId,
            user_id: userId,
            admin: isAdmin
        }
        await db.insertAsync(participant)
    }

    // READ - Buscar participante
    public async getParticipantFromGroup(groupId: string, userId: string): Promise<Participant | null> {
        return await db.findOneAsync({group_id: groupId, user_id: userId}) as Participant | null
    }

    // READ - Buscar todos os participantes do grupo
    public async getParticipantsFromGroup(groupId: string): Promise<Participant[]> {
        return await db.findAsync({group_id: groupId}) as Participant[]
    }

    // READ - Verificar se é participante
    public async isGroupParticipant(groupId: string, userId: string): Promise<boolean> {
        const participantsIds = await this.getParticipantsIdsFromGroup(groupId)
        return participantsIds.includes(userId)
    }

    // READ - Verificar se é admin
    public async isGroupAdmin(groupId: string, userId: string): Promise<boolean> {
        const adminsIds = await this.getAdminsIdsFromGroup(groupId)
        return adminsIds.includes(userId)
    }

    // UPDATE - Definir como admin
    public async setAdmin(groupId: string, userId: string, status: boolean): Promise<void> {
        await db.updateAsync({group_id: groupId, user_id: userId}, {$set: {admin: status}})
    }

    // UPDATE - Incrementar atividade
    public async incrementParticipantActivity(groupId: string, userId: string, type: MessageTypes, isCommand: boolean): Promise<void> {
        let incrementedUser = {msgs: 1}
        if (isCommand) incrementedUser.commands = 1
        
        switch (type) {
            case "conversation":
            case "extendedTextMessage":
                incrementedUser.text = 1
                break
            case "imageMessage":
                incrementedUser.image = 1
                break
            case "videoMessage":
                incrementedUser.video = 1
                break
            case "stickerMessage":
                incrementedUser.sticker = 1
                break
            case "audioMessage":
                incrementedUser.audio = 1
                break
            case "documentMessage":
                incrementedUser.other = 1
                break
        }

        await db.updateAsync({group_id: groupId, user_id: userId}, {$inc: incrementedUser})
    }

    // UPDATE - Adicionar aviso
    public async addWarning(groupId: string, userId: string): Promise<void> {
        await db.updateAsync({group_id: groupId, user_id: userId}, {$inc: {warnings: 1}})
    }

    // DELETE - Remover participante
    public async removeParticipant(groupId: string, userId: string): Promise<void> {
        await db.removeAsync({group_id: groupId, user_id: userId}, {})
    }
}
```

---

## 🔐 Validações de Permissão

### **1. Sistema Hierárquico de Permissões**
```typescript
// Estrutura de permissões
interface PermissionLevel {
    DONO: {
        level: 3
        description: "Super Admin - Controle total"
        checks: ["owner: true", "admin: true"]
    }
    ADMIN: {
        level: 2
        description: "Admin do bot - Comandos administrativos"
        checks: ["admin: true"]
    }
    MEMBRO: {
        level: 1
        description: "Membro comum - Comandos básicos"
        checks: ["user exists"]
    }
}
```

### **2. Validação de Comandos por Categoria**
```typescript
// Comandos de Admin (apenas admins)
const adminCommands = ['admin', 'grupos', 'sair', 'sairgrupos', 'anuncio', 'bloquear', 'desbloquear']

// Comandos de Grupo (apenas admins do grupo)
const groupCommands = ['promover', 'rebaixar', 'adicionar', 'remover', 'mt', 'mm', 'adms']

// Comandos de Dono (apenas dono)
const ownerCommands = ['admin', 'prefix', 'nome', 'autosticker', 'modoadmin']

// Validação dinâmica
export function validateCommandPermission(command: string, message: Message): boolean {
    if (ownerCommands.includes(command)) {
        return message.isBotOwner
    }
    if (adminCommands.includes(command)) {
        return message.isBotAdmin
    }
    if (groupCommands.includes(command)) {
        return message.isGroupAdmin
    }
    return true // Comandos públicos
}
```

### **3. Validação de Contexto**
```typescript
// Verificar se comando pode ser executado no contexto
export function validateCommandContext(command: string, isGroup: boolean, isPrivate: boolean): boolean {
    const groupOnlyCommands = ['promover', 'rebaixar', 'mt', 'mm', 'adms']
    const privateOnlyCommands = ['admin', 'prefix', 'nome']
    
    if (groupOnlyCommands.includes(command) && !isGroup) {
        return false
    }
    if (privateOnlyCommands.includes(command) && !isPrivate) {
        return false
    }
    return true
}
```

---

## ⚡ Sistema de Cache

### **1. Cache de Usuários**
```typescript
// Cache de usuários ativos
const userCache = new Map<string, {user: User, timestamp: number}>()
const CACHE_TTL = 5 * 60 * 1000 // 5 minutos

export async function getCachedUser(userId: string): Promise<User | null> {
    const cached = userCache.get(userId)
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
        return cached.user
    }
    
    const user = await userService.getUser(userId)
    if (user) {
        userCache.set(userId, {user, timestamp: Date.now()})
    }
    return user
}
```

### **2. Cache de Grupos**
```typescript
// Cache de grupos ativos
const groupCache = new Map<string, {group: Group, timestamp: number}>()

export async function getCachedGroup(groupId: string): Promise<Group | null> {
    const cached = groupCache.get(groupId)
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
        return cached.group
    }
    
    const group = await groupService.getGroup(groupId)
    if (group) {
        groupCache.set(groupId, {group, timestamp: Date.now()})
    }
    return group
}
```

### **3. Cache de Participantes**
```typescript
// Cache de participantes por grupo
const participantCache = new Map<string, {participants: Participant[], timestamp: number}>()

export async function getCachedParticipants(groupId: string): Promise<Participant[]> {
    const cached = participantCache.get(groupId)
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
        return cached.participants
    }
    
    const participants = await participantService.getParticipantsFromGroup(groupId)
    participantCache.set(groupId, {participants, timestamp: Date.now()})
    return participants
}
```

---

## 🔄 Migrações e Backup

### **1. Sistema de Migração**
```typescript
// src/helpers/database.migrate.helper.ts
export default async function databaseMigration() {
    console.log('🔄 Iniciando migração do banco de dados...')
    
    try {
        // Migrar usuários
        const userService = new UserService()
        await userService.migrateUsers()
        console.log('✅ Usuários migrados')
        
        // Migrar grupos
        const groupService = new GroupService()
        await groupService.migrateGroups()
        console.log('✅ Grupos migrados')
        
        // Migrar participantes
        const participantService = new ParticipantService()
        await participantService.migrateParticipants()
        console.log('✅ Participantes migrados')
        
        console.log('🎉 Migração concluída com sucesso!')
    } catch (error) {
        console.error('❌ Erro na migração:', error)
        throw error
    }
}
```

### **2. Backup Automático**
```typescript
// Sistema de backup automático
export async function createBackup(): Promise<void> {
    const backupDir = `./backups/${new Date().toISOString().split('T')[0]}`
    await fs.ensureDir(backupDir)
    
    // Backup dos arquivos NeDB
    await fs.copy('./storage/users.db', `${backupDir}/users.db`)
    await fs.copy('./storage/groups.db', `${backupDir}/groups.db`)
    await fs.copy('./storage/participants.groups.db', `${backupDir}/participants.groups.db`)
    await fs.copy('./storage/bot.json', `${backupDir}/bot.json`)
    
    console.log(`✅ Backup criado em: ${backupDir}`)
}

// Backup agendado (diário)
setInterval(createBackup, 24 * 60 * 60 * 1000) // 24 horas
```

### **3. Restauração de Backup**
```typescript
export async function restoreBackup(backupDate: string): Promise<void> {
    const backupDir = `./backups/${backupDate}`
    
    if (!await fs.pathExists(backupDir)) {
        throw new Error('Backup não encontrado')
    }
    
    // Restaurar arquivos
    await fs.copy(`${backupDir}/users.db`, './storage/users.db')
    await fs.copy(`${backupDir}/groups.db`, './storage/groups.db')
    await fs.copy(`${backupDir}/participants.groups.db`, './storage/participants.groups.db')
    await fs.copy(`${backupDir}/bot.json`, './storage/bot.json')
    
    console.log(`✅ Backup restaurado: ${backupDate}`)
}
```

---

## 🚀 Performance e Otimização

### **1. Índices de Performance**
```typescript
// Índices recomendados para NeDB
const dbOptions = {
    filename: './storage/users.db',
    autoload: true,
    onload: (err) => {
        if (err) console.error('Erro ao carregar banco:', err)
    }
}

// Índices para consultas frequentes
await db.ensureIndex({fieldName: 'id', unique: true})
await db.ensureIndex({fieldName: 'admin'})
await db.ensureIndex({fieldName: 'owner'})
await db.ensureIndex({fieldName: 'commands'})
```

### **2. Consultas Otimizadas**
```typescript
// Consulta otimizada para buscar admins
export async function getAdminsOptimized(): Promise<User[]> {
    return await db.findAsync({admin: true}, {
        sort: {commands: -1},
        limit: 100
    }) as User[]
}

// Consulta otimizada para ranking de usuários
export async function getUserRanking(limit: number = 10): Promise<User[]> {
    return await db.findAsync({}, {
        sort: {commands: -1},
        limit: limit
    }) as User[]
}

// Consulta otimizada para grupos ativos
export async function getActiveGroups(): Promise<Group[]> {
    return await db.findAsync({muted: false}, {
        sort: {commands_executed: -1}
    }) as Group[]
}
```

### **3. Paginação**
```typescript
// Sistema de paginação para grandes volumes
export async function getUsersPaginated(page: number = 1, limit: number = 50): Promise<{
    users: User[],
    total: number,
    pages: number,
    currentPage: number
}> {
    const skip = (page - 1) * limit
    const users = await db.findAsync({}, {
        sort: {commands: -1},
        skip: skip,
        limit: limit
    }) as User[]
    
    const total = await db.countAsync({})
    const pages = Math.ceil(total / limit)
    
    return {
        users,
        total,
        pages,
        currentPage: page
    }
}
```

---

## 📝 Exemplos Práticos

### **Exemplo 1: Validação Completa de Comando**
```typescript
export async function validateCommandExecution(
    client: WASocket,
    botInfo: Bot,
    message: Message,
    group: Group | null
): Promise<boolean> {
    // 1. Verificar se usuário está bloqueado
    if (await isUserBlocked(client, message)) {
        return false
    }
    
    // 2. Verificar se comando existe
    if (!commandExist(botInfo.prefix, message.command)) {
        return false
    }
    
    // 3. Verificar permissões do usuário
    if (!hasPermission(message, 'admin')) {
        await waUtil.replyText(client, message.chat_id, 
            "❌ Apenas administradores podem usar este comando.", 
            message.wa_message
        )
        return false
    }
    
    // 4. Verificar se comando está bloqueado globalmente
    if (await isCommandBlockedGlobally(client, botInfo, message)) {
        return false
    }
    
    // 5. Verificar se comando está bloqueado no grupo
    if (group && await isCommandBlockedGroup(client, group, botInfo, message)) {
        return false
    }
    
    // 6. Verificar taxa de comandos
    if (await isUserLimitedByCommandRate(client, botInfo, message)) {
        return false
    }
    
    return true
}
```

### **Exemplo 2: Operação Completa de Grupo**
```typescript
export async function createGroupWithParticipants(
    groupMetadata: GroupMetadata
): Promise<Group> {
    const groupService = new GroupService()
    const participantService = new ParticipantService()
    
    try {
        // 1. Criar grupo
        const group = await groupService.registerGroup(groupMetadata)
        
        // 2. Adicionar participantes
        for (const participant of groupMetadata.participants) {
            const isAdmin = participant.admin || false
            await participantService.addParticipant(
                group.id, 
                participant.id, 
                isAdmin
            )
        }
        
        // 3. Configurar padrões
        await groupService.setWelcome(group.id, false, '')
        await groupService.setAntifake(group.id, false)
        await groupService.setAntilink(group.id, false)
        
        // 4. Log da operação
        console.log(`✅ Grupo criado: ${group.name} (${group.id})`)
        
        return group
        
    } catch (error) {
        console.error('❌ Erro ao criar grupo:', error)
        throw error
    }
}
```

### **Exemplo 3: Sistema de Estatísticas**
```typescript
export async function getSystemStats(): Promise<SystemStats> {
    const userService = new UserService()
    const groupService = new GroupService()
    const participantService = new ParticipantService()
    
    // Estatísticas de usuários
    const totalUsers = await userService.getUsers()
    const admins = totalUsers.filter(u => u.admin)
    const owners = totalUsers.filter(u => u.owner)
    
    // Estatísticas de grupos
    const totalGroups = await groupService.getAllGroups()
    const activeGroups = totalGroups.filter(g => !g.muted)
    
    // Estatísticas de participantes
    const totalParticipants = await participantService.getAllParticipants()
    const groupAdmins = totalParticipants.filter(p => p.admin)
    
    // Comandos executados
    const totalCommands = totalUsers.reduce((sum, u) => sum + u.commands, 0)
    const groupCommands = totalGroups.reduce((sum, g) => sum + g.commands_executed, 0)
    
    return {
        users: {
            total: totalUsers.length,
            admins: admins.length,
            owners: owners.length
        },
        groups: {
            total: totalGroups.length,
            active: activeGroups.length,
            muted: totalGroups.length - activeGroups.length
        },
        participants: {
            total: totalParticipants.length,
            admins: groupAdmins.length,
            members: totalParticipants.length - groupAdmins.length
        },
        commands: {
            total: totalCommands + groupCommands,
            userCommands: totalCommands,
            groupCommands: groupCommands
        }
    }
}
```

---

## 🚀 Conclusão

O sistema de banco de dados e verificações do bot WhatsApp é uma **arquitetura robusta e escalável** que oferece:

- ✅ **4 bancos especializados** para diferentes tipos de dados
- ✅ **Sistema de verificação em 3 camadas** (usuário, grupo, comando)
- ✅ **Validações automáticas** de permissões e integridade
- ✅ **Operações CRUD completas** com type-safety
- ✅ **Sistema de cache inteligente** para performance
- ✅ **Migrações automáticas** e backup de segurança
- ✅ **Consultas otimizadas** com índices e paginação

O sistema garante **integridade total** dos dados, **segurança** nas operações e **performance otimizada** para suportar milhares de usuários e grupos simultaneamente.
