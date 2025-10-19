# Sistema de Rolês - Bot WhatsApp
## Comandos .roles, .role.vou e .role.nvou

---

## 📋 Índice
1. [Visão Geral](#visão-geral)
2. [Funcionalidades](#funcionalidades)
3. [Estrutura do Sistema](#estrutura-do-sistema)
4. [Banco de Dados](#banco-de-dados)
5. [Implementação Técnica](#implementação-técnica)
6. [Sistema de Reações](#sistema-de-reações)
7. [Comandos e Validações](#comandos-e-validações)
8. [Exemplos Práticos](#exemplos-práticos)
9. [Integração com Baileys](#integração-com-baileys)

---

## 🔍 Visão Geral

O sistema de rolês permite aos **administradores** organizar e gerenciar eventos sociais (rolês) dentro dos grupos do WhatsApp, com funcionalidades de **confirmação de presença** e **listagem automática**. O sistema é **inteligente** e **flexível**, oferecendo múltiplas formas de interação.

### **Características Principais:**
- ✅ **Listagem de rolês**: Comando `.roles` para visualizar eventos ativos
- ✅ **Confirmação de presença**: Comando `.role.vou` e reações 🙋
- ✅ **Desistência**: Comando `.role.nvou` e reações 🤷
- ✅ **Controle de permissões**: ADMs podem exibir no grupo ou PV
- ✅ **Sistema de reações**: Detecção automática de emojis
- ✅ **Múltiplas formas de uso**: Comandos, citações e reações
- ✅ **Integração com Baileys**: API nativa do WhatsApp

---

## 🎯 Funcionalidades

### **1. Comando .roles**
```
ADM: .roles
Bot: 🎉 ROLÊS ORGANIZADOS NO MOMENTO
     
     🎊 Role #001 - Festa na Praia
     📅 Data: 20/12/2024 às 19:00
     📍 Local: Praia de Copacabana
     👥 Confirmados: 8/15 pessoas
     👤 Organizador: @joao
     
     🎭 Role #002 - Cinema
     📅 Data: 22/12/2024 às 20:00
     📍 Local: Shopping Center
     👥 Confirmados: 3/10 pessoas
     👤 Organizador: @maria

ADM: .roles pv
Bot: [Envia lista no privado do ADM]
```

### **2. Comando .role.vou**
```
Usuário: .role.vou 001
Bot: ✅ Presença confirmada no Role #001 - Festa na Praia!
     📅 Data: 20/12/2024 às 19:00
     📍 Local: Praia de Copacabana
     👥 Total confirmados: 9/15 pessoas

Usuário: .role.vou [citando mensagem do rolê]
Bot: ✅ Presença confirmada no Role #001 - Festa na Praia!

Usuário: [Reage com 🙋 na mensagem do rolê]
Bot: ✅ Presença confirmada no Role #001 - Festa na Praia!
```

### **3. Comando .role.nvou**
```
Usuário: .role.nvou 001
Bot: ❌ Desistência registrada do Role #001 - Festa na Praia.
     👥 Total confirmados: 8/15 pessoas

Usuário: .role.nvou [citando mensagem do rolê]
Bot: ❌ Desistência registrada do Role #001 - Festa na Praia.

Usuário: [Reage com 🤷 na mensagem do rolê]
Bot: ❌ Desistência registrada do Role #001 - Festa na Praia.
```

---

## 🏗️ Estrutura do Sistema

### **Fluxo de Listagem de Rolês:**
```mermaid
graph TD
    A[Usuário executa .roles] --> B[Bot verifica permissões]
    B --> C{É ADM?}
    C -->|Sim| D[Bot exibe no grupo ou PV conforme parâmetro]
    C -->|Não| E[Bot envia lista no PV do usuário]
    D --> F[Lista de rolês ativos]
    E --> F
```

### **Fluxo de Confirmação de Presença:**
```mermaid
graph TD
    A[Usuário confirma presença] --> B[Bot identifica método]
    B --> C{Código, citação ou reação?}
    C -->|Código| D[Bot busca rolê por código]
    C -->|Citação| E[Bot extrai ID da mensagem]
    C -->|Reação| F[Bot identifica rolê pela reação]
    D --> G[Bot valida rolê ativo]
    E --> G
    F --> G
    G --> H[Bot confirma presença]
    H --> I[Bot atualiza contadores]
```

### **Fluxo de Desistência:**
```mermaid
graph TD
    A[Usuário desiste do rolê] --> B[Bot identifica método]
    B --> C{Código, citação ou reação?}
    C -->|Código| D[Bot busca rolê por código]
    C -->|Citação| E[Bot extrai ID da mensagem]
    C -->|Reação| F[Bot identifica rolê pela reação]
    D --> G[Bot valida presença confirmada]
    E --> G
    F --> G
    G --> H[Bot remove presença]
    H --> I[Bot atualiza contadores]
```

---

## 🗄️ Banco de Dados

### **Tabela: group_roles**
```sql
CREATE TABLE group_roles (
    id SERIAL PRIMARY KEY,
    role_code VARCHAR(10) NOT NULL,
    group_id VARCHAR(50) NOT NULL,
    title VARCHAR(100) NOT NULL,
    description TEXT,
    date_time DATETIME NOT NULL,
    location VARCHAR(200),
    max_participants INTEGER,
    organizer_id VARCHAR(50) NOT NULL,
    message_id VARCHAR(100), -- ID da mensagem de divulgação
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Foreign keys
    FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE CASCADE,
    FOREIGN KEY (organizer_id) REFERENCES users(id) ON DELETE CASCADE,
    
    -- Índices
    INDEX idx_group_roles_code (role_code),
    INDEX idx_group_roles_group (group_id),
    INDEX idx_group_roles_organizer (organizer_id),
    INDEX idx_group_roles_active (is_active),
    INDEX idx_group_roles_message (message_id),
    UNIQUE KEY unique_role_code_group (role_code, group_id)
);
```

### **Tabela: role_participants**
```sql
CREATE TABLE role_participants (
    id SERIAL PRIMARY KEY,
    role_id INTEGER NOT NULL,
    user_id VARCHAR(50) NOT NULL,
    group_id VARCHAR(50) NOT NULL,
    confirmed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status ENUM('confirmed', 'cancelled') DEFAULT 'confirmed',
    
    -- Foreign keys
    FOREIGN KEY (role_id) REFERENCES group_roles(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE CASCADE,
    
    -- Índices
    INDEX idx_role_participants_role (role_id),
    INDEX idx_role_participants_user (user_id),
    INDEX idx_role_participants_group (group_id),
    INDEX idx_role_participants_status (status),
    UNIQUE KEY unique_role_user (role_id, user_id)
);
```

### **Tabela: role_reactions**
```sql
CREATE TABLE role_reactions (
    id SERIAL PRIMARY KEY,
    role_id INTEGER NOT NULL,
    message_id VARCHAR(100) NOT NULL,
    reactor_id VARCHAR(50) NOT NULL,
    reaction_emoji VARCHAR(10) NOT NULL,
    action_type ENUM('confirm', 'cancel') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Foreign keys
    FOREIGN KEY (role_id) REFERENCES group_roles(id) ON DELETE CASCADE,
    FOREIGN KEY (reactor_id) REFERENCES users(id) ON DELETE CASCADE,
    
    -- Índices
    INDEX idx_role_reactions_role (role_id),
    INDEX idx_role_reactions_message (message_id),
    INDEX idx_role_reactions_reactor (reactor_id),
    INDEX idx_role_reactions_emoji (reaction_emoji),
    INDEX idx_role_reactions_action (action_type)
);
```

### **Interface TypeScript:**
```typescript
interface GroupRole {
    id: number
    roleCode: string
    groupId: string
    title: string
    description?: string
    dateTime: Date
    location?: string
    maxParticipants?: number
    organizerId: string
    messageId?: string
    isActive: boolean
    createdAt: Date
    updatedAt: Date
}

interface RoleParticipant {
    id: number
    roleId: number
    userId: string
    groupId: string
    confirmedAt: Date
    status: 'confirmed' | 'cancelled'
}

interface RoleReaction {
    id: number
    roleId: number
    messageId: string
    reactorId: string
    reactionEmoji: string
    actionType: 'confirm' | 'cancel'
    createdAt: Date
}

interface RoleStats {
    role: GroupRole
    confirmedCount: number
    cancelledCount: number
    totalParticipants: number
    isFull: boolean
    isExpired: boolean
}
```

---

## 🛠️ Implementação Técnica

### **1. Service de Rolês**
```typescript
// src/services/role.service.ts
import { PrismaClient } from '@prisma/client'
import { GroupRole, RoleParticipant, RoleStats } from '../interfaces/role.interface.js'

export class RoleService {
    private prisma: PrismaClient

    constructor() {
        this.prisma = new PrismaClient()
    }

    // Criar novo rolê
    async createRole(
        groupId: string,
        title: string,
        description: string,
        dateTime: Date,
        location: string,
        maxParticipants: number,
        organizerId: string,
        messageId?: string
    ): Promise<GroupRole> {
        // Gerar código único do rolê
        const roleCode = await this.generateRoleCode(groupId)
        
        const role = await this.prisma.groupRole.create({
            data: {
                roleCode,
                groupId,
                title,
                description,
                dateTime,
                location,
                maxParticipants,
                organizerId,
                messageId,
                isActive: true
            }
        })

        return role
    }

    // Gerar código único para o rolê
    private async generateRoleCode(groupId: string): Promise<string> {
        let code: string
        let exists = true
        
        while (exists) {
            code = Math.random().toString(36).substring(2, 5).toUpperCase()
            const existingRole = await this.prisma.groupRole.findFirst({
                where: {
                    roleCode: code,
                    groupId,
                    isActive: true
                }
            })
            exists = !!existingRole
        }
        
        return code!
    }

    // Buscar rolê por código
    async getRoleByCode(roleCode: string, groupId: string): Promise<GroupRole | null> {
        const role = await this.prisma.groupRole.findFirst({
            where: {
                roleCode,
                groupId,
                isActive: true
            }
        })

        return role
    }

    // Buscar rolê por ID da mensagem
    async getRoleByMessageId(messageId: string, groupId: string): Promise<GroupRole | null> {
        const role = await this.prisma.groupRole.findFirst({
            where: {
                messageId,
                groupId,
                isActive: true
            }
        })

        return role
    }

    // Listar rolês ativos do grupo
    async getActiveRoles(groupId: string): Promise<GroupRole[]> {
        const roles = await this.prisma.groupRole.findMany({
            where: {
                groupId,
                isActive: true,
                dateTime: {
                    gte: new Date() // Apenas rolês futuros
                }
            },
            orderBy: {
                dateTime: 'asc'
            }
        })

        return roles
    }

    // Obter estatísticas do rolê
    async getRoleStats(roleId: number): Promise<RoleStats | null> {
        const role = await this.prisma.groupRole.findUnique({
            where: { id: roleId }
        })

        if (!role) return null

        const confirmedCount = await this.prisma.roleParticipant.count({
            where: {
                roleId,
                status: 'confirmed'
            }
        })

        const cancelledCount = await this.prisma.roleParticipant.count({
            where: {
                roleId,
                status: 'cancelled'
            }
        })

        const isFull = role.maxParticipants ? confirmedCount >= role.maxParticipants : false
        const isExpired = role.dateTime < new Date()

        return {
            role,
            confirmedCount,
            cancelledCount,
            totalParticipants: confirmedCount + cancelledCount,
            isFull,
            isExpired
        }
    }

    // Confirmar presença no rolê
    async confirmPresence(roleId: number, userId: string, groupId: string): Promise<boolean> {
        try {
            // Verificar se já está confirmado
            const existingParticipant = await this.prisma.roleParticipant.findFirst({
                where: {
                    roleId,
                    userId
                }
            })

            if (existingParticipant) {
                if (existingParticipant.status === 'confirmed') {
                    return false // Já confirmado
                } else {
                    // Reativar participação cancelada
                    await this.prisma.roleParticipant.update({
                        where: { id: existingParticipant.id },
                        data: {
                            status: 'confirmed',
                            confirmedAt: new Date()
                        }
                    })
                    return true
                }
            }

            // Criar nova confirmação
            await this.prisma.roleParticipant.create({
                data: {
                    roleId,
                    userId,
                    groupId,
                    status: 'confirmed'
                }
            })

            return true
        } catch (error) {
            console.error('Erro ao confirmar presença:', error)
            return false
        }
    }

    // Cancelar presença no rolê
    async cancelPresence(roleId: number, userId: string): Promise<boolean> {
        try {
            const participant = await this.prisma.roleParticipant.findFirst({
                where: {
                    roleId,
                    userId,
                    status: 'confirmed'
                }
            })

            if (!participant) {
                return false // Não estava confirmado
            }

            await this.prisma.roleParticipant.update({
                where: { id: participant.id },
                data: {
                    status: 'cancelled'
                }
            })

            return true
        } catch (error) {
            console.error('Erro ao cancelar presença:', error)
            return false
        }
    }

    // Verificar se usuário está confirmado
    async isUserConfirmed(roleId: number, userId: string): Promise<boolean> {
        const participant = await this.prisma.roleParticipant.findFirst({
            where: {
                roleId,
                userId,
                status: 'confirmed'
            }
        })

        return !!participant
    }

    // Obter lista de confirmados
    async getConfirmedParticipants(roleId: number): Promise<RoleParticipant[]> {
        const participants = await this.prisma.roleParticipant.findMany({
            where: {
                roleId,
                status: 'confirmed'
            },
            orderBy: {
                confirmedAt: 'asc'
            }
        })

        return participants
    }

    // Processar reação de rolê
    async processRoleReaction(
        roleId: number,
        messageId: string,
        reactorId: string,
        reactionEmoji: string
    ): Promise<'confirmed' | 'cancelled' | null> {
        // Verificar se é reação de confirmação (🙋)
        const confirmEmojis = ['🙋', '🙋‍♂️', '🙋‍♀️', '🙋🏽', '🙋🏾', '🙋🏿']
        const cancelEmojis = ['🤷', '🤷‍♂️', '🤷‍♀️', '🤷🏽', '🤷🏾', '🤷🏿']

        let actionType: 'confirm' | 'cancel' | null = null

        if (confirmEmojis.includes(reactionEmoji)) {
            actionType = 'confirm'
        } else if (cancelEmojis.includes(reactionEmoji)) {
            actionType = 'cancel'
        }

        if (!actionType) return null

        // Salvar reação
        await this.prisma.roleReaction.create({
            data: {
                roleId,
                messageId,
                reactorId,
                reactionEmoji,
                actionType
            }
        })

        // Processar ação
        if (actionType === 'confirm') {
            const success = await this.confirmPresence(roleId, reactorId, '')
            return success ? 'confirmed' : null
        } else {
            const success = await this.cancelPresence(roleId, reactorId)
            return success ? 'cancelled' : null
        }
    }

    // Desativar rolê
    async deactivateRole(roleId: number): Promise<void> {
        await this.prisma.groupRole.update({
            where: { id: roleId },
            data: {
                isActive: false,
                updatedAt: new Date()
            }
        })
    }

    // Atualizar mensagem do rolê
    async updateRoleMessage(roleId: number, messageId: string): Promise<void> {
        await this.prisma.groupRole.update({
            where: { id: roleId },
            data: {
                messageId,
                updatedAt: new Date()
            }
        })
    }
}
```

### **2. Comando .roles**
```typescript
// src/commands/group.functions.commands.ts
import { WASocket } from 'baileys'
import { Bot } from '../interfaces/bot.interface.js'
import { Group } from '../interfaces/group.interface.js'
import { Message } from '../interfaces/message.interface.js'
import { RoleService } from '../services/role.service.js'
import { UserService } from '../services/user.service.js'
import * as waUtil from '../utils/whatsapp.util.js'
import { buildText } from '../utils/general.util.js'
import botTexts from '../helpers/bot.texts.helper.js'

export async function rolesCommand(
    client: WASocket, 
    botInfo: Bot, 
    message: Message, 
    group?: Group
) {
    const roleService = new RoleService()
    const userService = new UserService()

    // Verificar se é grupo
    if (!message.isGroupMsg || !group) {
        throw new Error(botTexts.permission.group)
    }

    try {
        // Verificar se é administrador
        const user = await userService.getUser(message.sender)
        const isAdmin = user?.admin || false

        // Buscar rolês ativos
        const activeRoles = await roleService.getActiveRoles(group.id)

        if (activeRoles.length === 0) {
            const emptyMessage = "🎉 *ROLÊS ORGANIZADOS*\n\n" +
                               "📭 Nenhum rolê está sendo organizado no momento.\n" +
                               "Fique atento às próximas organizações!"

            if (isAdmin) {
                // ADM pode escolher onde exibir
                const sendToPrivate = message.args.length > 0 && message.args[0].toLowerCase() === 'pv'
                
                if (sendToPrivate) {
                    await waUtil.sendText(client, message.sender, emptyMessage)
                } else {
                    await waUtil.replyText(client, message.chat_id, emptyMessage, message.wa_message)
                }
            } else {
                // Membro comum recebe no PV
                await waUtil.sendText(client, message.sender, emptyMessage)
            }
            return
        }

        // Construir lista de rolês
        let rolesList = "🎉 *ROLÊS ORGANIZADOS NO MOMENTO*\n\n"

        for (const role of activeRoles) {
            const stats = await roleService.getRoleStats(role.id)
            if (!stats) continue

            const organizer = await userService.getUser(role.organizerId)
            const organizerName = organizer?.name || waUtil.removeWhatsappSuffix(role.organizerId)

            const dateTime = role.dateTime.toLocaleString('pt-BR', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            })

            const locationText = role.location ? `📍 *Local:* ${role.location}\n` : ''
            const maxParticipantsText = role.maxParticipants ? `/${role.maxParticipants}` : ''

            rolesList += `🎊 *Role #${role.roleCode}* - ${role.title}\n` +
                        `📅 *Data:* ${dateTime}\n` +
                        locationText +
                        `👥 *Confirmados:* ${stats.confirmedCount}${maxParticipantsText} pessoas\n` +
                        `👤 *Organizador:* ${organizerName}\n\n`
        }

        // Enviar lista conforme permissões
        if (isAdmin) {
            const sendToPrivate = message.args.length > 0 && message.args[0].toLowerCase() === 'pv'
            
            if (sendToPrivate) {
                await waUtil.sendText(client, message.sender, rolesList)
                await waUtil.replyText(client, message.chat_id, 
                    "✅ Lista de rolês enviada no seu privado!", 
                    message.wa_message
                )
            } else {
                await waUtil.replyText(client, message.chat_id, rolesList, message.wa_message)
            }
        } else {
            // Membro comum recebe no PV
            await waUtil.sendText(client, message.sender, rolesList)
            await waUtil.replyText(client, message.chat_id, 
                "✅ Lista de rolês enviada no seu privado!", 
                message.wa_message
            )
        }

    } catch (error) {
        console.error('Erro ao listar rolês:', error)
        await waUtil.replyText(client, message.chat_id, 
            "❌ Erro ao buscar rolês. Tente novamente.", 
            message.wa_message
        )
    }
}
```

### **3. Comando .role.vou**
```typescript
// src/commands/group.functions.commands.ts
export async function roleVouCommand(
    client: WASocket, 
    botInfo: Bot, 
    message: Message, 
    group?: Group
) {
    const roleService = new RoleService()

    // Verificar se é grupo
    if (!message.isGroupMsg || !group) {
        throw new Error(botTexts.permission.group)
    }

    try {
        let role: GroupRole | null = null

        // Verificar se tem argumento (código do rolê)
        if (message.args.length > 0) {
            const roleCode = message.args[0].toUpperCase()
            role = await roleService.getRoleByCode(roleCode, group.id)
        }
        // Verificar se está citando uma mensagem
        else if (message.isQuoted && message.quotedMessage) {
            const quotedMessageId = message.quotedMessage.wa_message?.key?.id
            if (quotedMessageId) {
                role = await roleService.getRoleByMessageId(quotedMessageId, group.id)
            }
        }

        if (!role) {
            await waUtil.replyText(client, message.chat_id, 
                "❌ Rolê não encontrado!\n\n" +
                "Use: *.role.vou CODIGO* para confirmar por código\n" +
                "Ou cite uma mensagem de divulgação do rolê", 
                message.wa_message
            )
            return
        }

        // Verificar se o rolê ainda está ativo
        if (role.dateTime < new Date()) {
            await waUtil.replyText(client, message.chat_id, 
                "❌ Este rolê já aconteceu!", 
                message.wa_message
            )
            return
        }

        // Verificar se já está confirmado
        const isAlreadyConfirmed = await roleService.isUserConfirmed(role.id, message.sender)
        if (isAlreadyConfirmed) {
            await waUtil.replyText(client, message.chat_id, 
                "✅ Você já está confirmado neste rolê!", 
                message.wa_message
            )
            return
        }

        // Confirmar presença
        const success = await roleService.confirmPresence(role.id, message.sender, group.id)
        
        if (!success) {
            await waUtil.replyText(client, message.chat_id, 
                "❌ Erro ao confirmar presença. Tente novamente.", 
                message.wa_message
            )
            return
        }

        // Obter estatísticas atualizadas
        const stats = await roleService.getRoleStats(role.id)
        if (!stats) return

        const dateTime = role.dateTime.toLocaleString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        })

        const locationText = role.location ? `📍 *Local:* ${role.location}\n` : ''
        const maxParticipantsText = role.maxParticipants ? `/${role.maxParticipants}` : ''
        const isFullText = stats.isFull ? '\n🚨 *ROLÊ LOTADO!*' : ''

        const confirmText = `✅ *Presença confirmada no Role #${role.roleCode} - ${role.title}!*\n\n` +
                           `📅 *Data:* ${dateTime}\n` +
                           locationText +
                           `👥 *Total confirmados:* ${stats.confirmedCount}${maxParticipantsText} pessoas${isFullText}`

        await waUtil.replyText(client, message.chat_id, confirmText, message.wa_message)

    } catch (error) {
        console.error('Erro ao confirmar presença:', error)
        await waUtil.replyText(client, message.chat_id, 
            "❌ Erro ao confirmar presença. Tente novamente.", 
            message.wa_message
        )
    }
}
```

### **4. Comando .role.nvou**
```typescript
// src/commands/group.functions.commands.ts
export async function roleNvouCommand(
    client: WASocket, 
    botInfo: Bot, 
    message: Message, 
    group?: Group
) {
    const roleService = new RoleService()

    // Verificar se é grupo
    if (!message.isGroupMsg || !group) {
        throw new Error(botTexts.permission.group)
    }

    try {
        let role: GroupRole | null = null

        // Verificar se tem argumento (código do rolê)
        if (message.args.length > 0) {
            const roleCode = message.args[0].toUpperCase()
            role = await roleService.getRoleByCode(roleCode, group.id)
        }
        // Verificar se está citando uma mensagem
        else if (message.isQuoted && message.quotedMessage) {
            const quotedMessageId = message.quotedMessage.wa_message?.key?.id
            if (quotedMessageId) {
                role = await roleService.getRoleByMessageId(quotedMessageId, group.id)
            }
        }

        if (!role) {
            await waUtil.replyText(client, message.chat_id, 
                "❌ Rolê não encontrado!\n\n" +
                "Use: *.role.nvou CODIGO* para desistir por código\n" +
                "Ou cite uma mensagem de divulgação do rolê", 
                message.wa_message
            )
            return
        }

        // Verificar se está confirmado
        const isConfirmed = await roleService.isUserConfirmed(role.id, message.sender)
        if (!isConfirmed) {
            await waUtil.replyText(client, message.chat_id, 
                "❌ Você não está confirmado neste rolê!", 
                message.wa_message
            )
            return
        }

        // Cancelar presença
        const success = await roleService.cancelPresence(role.id, message.sender)
        
        if (!success) {
            await waUtil.replyText(client, message.chat_id, 
                "❌ Erro ao cancelar presença. Tente novamente.", 
                message.wa_message
            )
            return
        }

        // Obter estatísticas atualizadas
        const stats = await roleService.getRoleStats(role.id)
        if (!stats) return

        const cancelText = `❌ *Desistência registrada do Role #${role.roleCode} - ${role.title}.*\n\n` +
                          `👥 *Total confirmados:* ${stats.confirmedCount} pessoas`

        await waUtil.replyText(client, message.chat_id, cancelText, message.wa_message)

    } catch (error) {
        console.error('Erro ao cancelar presença:', error)
        await waUtil.replyText(client, message.chat_id, 
            "❌ Erro ao cancelar presença. Tente novamente.", 
            message.wa_message
        )
    }
}
```

### **5. Sistema de Reações para Rolês**
```typescript
// src/events/message-reaction.event.ts
import { WASocket, WAMessage } from 'baileys'
import { RoleService } from '../services/role.service.js'
import * as waUtil from '../utils/whatsapp.util.js'

export async function handleMessageReaction(
    client: WASocket, 
    reaction: { 
        key: { remoteJid: string, fromMe: boolean, id: string },
        reaction: { text: string }
    }
) {
    try {
        const roleService = new RoleService()
        
        // Extrair dados da reação
        const messageId = reaction.key.id
        const reactorId = reaction.key.participant || reaction.key.remoteJid
        const reactionEmoji = reaction.reaction.text
        const groupId = reaction.key.remoteJid

        // Buscar rolê pela mensagem
        const role = await roleService.getRoleByMessageId(messageId, groupId)
        if (!role) return

        // Processar reação do rolê
        const result = await roleService.processRoleReaction(
            role.id,
            messageId,
            reactorId,
            reactionEmoji
        )

        if (!result) return

        // Enviar confirmação
        const userName = waUtil.removeWhatsappSuffix(reactorId)
        
        if (result === 'confirmed') {
            const confirmText = `✅ *Presença confirmada no Role #${role.roleCode} - ${role.title}!*`
            await waUtil.sendText(client, reactorId, confirmText)
        } else if (result === 'cancelled') {
            const cancelText = `❌ *Desistência registrada do Role #${role.roleCode} - ${role.title}.*`
            await waUtil.sendText(client, reactorId, cancelText)
        }

    } catch (error) {
        console.error('Erro ao processar reação de rolê:', error)
    }
}
```

---

## 🎮 Comandos e Validações

### **1. Comando .roles**
```typescript
// Validações:
- message.isGroupMsg deve ser true
- group deve existir
- Verificar se usuário é administrador
- Buscar rolês ativos e futuros
- Enviar no grupo (ADM) ou PV (membro comum)
```

### **2. Comando .role.vou**
```typescript
// Validações:
- message.isGroupMsg deve ser true
- Verificar se rolê existe (por código ou citação)
- Verificar se rolê ainda está ativo
- Verificar se usuário já está confirmado
- Confirmar presença e atualizar contadores
```

### **3. Comando .role.nvou**
```typescript
// Validações:
- message.isGroupMsg deve ser true
- Verificar se rolê existe (por código ou citação)
- Verificar se usuário está confirmado
- Cancelar presença e atualizar contadores
```

### **4. Sistema de Reações**
```typescript
// Validações:
- reactionEmoji deve ser 🙋 (confirmar) ou 🤷 (cancelar)
- Mensagem deve ser de um rolê válido
- Usuário deve ter permissão para confirmar/cancelar
- Processar ação e enviar confirmação
```

---

## 📝 Exemplos Práticos

### **Exemplo 1: Listando Rolês (ADM)**
```
ADM: .roles

Bot: 🎉 ROLÊS ORGANIZADOS NO MOMENTO
     
     🎊 Role #ABC - Festa na Praia
     📅 Data: 20/12/2024 às 19:00
     📍 Local: Praia de Copacabana
     👥 Confirmados: 8/15 pessoas
     👤 Organizador: João
     
     🎭 Role #XYZ - Cinema
     📅 Data: 22/12/2024 às 20:00
     📍 Local: Shopping Center
     👥 Confirmados: 3/10 pessoas
     👤 Organizador: Maria

ADM: .roles pv

Bot: [Envia lista no privado do ADM]
     ✅ Lista de rolês enviada no seu privado!
```

### **Exemplo 2: Listando Rolês (Membro)**
```
Membro: .roles

Bot: ✅ Lista de rolês enviada no seu privado!

[No PV do membro]
🎉 ROLÊS ORGANIZADOS NO MOMENTO
     
     🎊 Role #ABC - Festa na Praia
     📅 Data: 20/12/2024 às 19:00
     📍 Local: Praia de Copacabana
     👥 Confirmados: 8/15 pessoas
     👤 Organizador: João
```

### **Exemplo 3: Confirmando Presença por Código**
```
Usuário: .role.vou ABC

Bot: ✅ Presença confirmada no Role #ABC - Festa na Praia!
     📅 Data: 20/12/2024 às 19:00
     📍 Local: Praia de Copacabana
     👥 Total confirmados: 9/15 pessoas
```

### **Exemplo 4: Confirmando Presença por Citação**
```
Usuário: .role.vou [citando mensagem do rolê]

Bot: ✅ Presença confirmada no Role #ABC - Festa na Praia!
```

### **Exemplo 5: Confirmando Presença por Reação**
```
Usuário: [Reage com 🙋 na mensagem do rolê]

Bot: [No PV do usuário] - ✅ Presença confirmada no Role #ABC - Festa na Praia!
```

### **Exemplo 6: Desistindo do Rolê**
```
Usuário: .role.nvou ABC

Bot: ❌ Desistência registrada do Role #ABC - Festa na Praia.
     👥 Total confirmados: 8/15 pessoas

Usuário: [Reage com 🤷 na mensagem do rolê]

Bot: [No PV do usuário] - ❌ Desistência registrada do Role #ABC - Festa na Praia.
```

### **Exemplo 7: Erros Comuns**
```
Usuário: .role.vou INVALID

Bot: ❌ Rolê não encontrado!
     Use: .role.vou CODIGO para confirmar por código
     Ou cite uma mensagem de divulgação do rolê

Usuário: .role.vou ABC (já confirmado)

Bot: ✅ Você já está confirmado neste rolê!

Usuário: .role.nvou ABC (não confirmado)

Bot: ❌ Você não está confirmado neste rolê!
```

### **Exemplo 8: Rolê Lotado**
```
Usuário: .role.vou XYZ

Bot: ✅ Presença confirmada no Role #XYZ - Cinema!
     📅 Data: 22/12/2024 às 20:00
     📍 Local: Shopping Center
     👥 Total confirmados: 10/10 pessoas
     🚨 ROLÊ LOTADO!
```

---

## 🔧 Integração com Baileys

### **1. Detecção de Reações**
```typescript
// src/socket.ts
import { makeWASocket, DisconnectReason, useMultiFileAuthState } from 'baileys'

export default async function connect() {
    const { state, saveCreds } = await useMultiFileAuthState('./storage/session')
    
    const socket = makeWASocket({
        auth: state,
        printQRInTerminal: true,
        logger: P({ level: 'silent' }),
        browser: ['LBOT', 'Chrome', '4.0.0'],
        generateHighQualityLinkPreview: true
    })

    // Detectar reações
    socket.ev.on('messages.reaction', async (reactions) => {
        for (const reaction of reactions) {
            await handleMessageReaction(socket, reaction)
        }
    })

    // ... resto da configuração
}
```

### **2. Utilitários do WhatsApp**
```typescript
// src/utils/whatsapp.util.ts
export async function sendText(
    client: WASocket, 
    chatId: string, 
    text: string
): Promise<void> {
    try {
        await client.sendMessage(chatId, {
            text: text
        })
    } catch (error) {
        console.error('Erro ao enviar texto:', error)
    }
}

export async function replyText(
    client: WASocket, 
    chatId: string, 
    text: string, 
    quotedMessage: any,
    options?: any
): Promise<void> {
    try {
        await client.sendMessage(chatId, {
            text: text,
            quoted: quotedMessage,
            ...options
        })
    } catch (error) {
        console.error('Erro ao responder texto:', error)
    }
}
```

---

## 📊 Estatísticas e Analytics

### **1. Métricas de Rolês**
```typescript
interface RoleAnalytics {
    totalRoles: number
    activeRoles: number
    completedRoles: number
    totalParticipants: number
    averageParticipants: number
    mostPopularRole: GroupRole
    mostActiveOrganizer: string
}

// Obter analytics do grupo
async function getGroupRoleAnalytics(groupId: string): Promise<RoleAnalytics> {
    const totalRoles = await this.prisma.groupRole.count({
        where: { groupId }
    })

    const activeRoles = await this.prisma.groupRole.count({
        where: {
            groupId,
            isActive: true,
            dateTime: { gte: new Date() }
        }
    })

    const completedRoles = await this.prisma.groupRole.count({
        where: {
            groupId,
            dateTime: { lt: new Date() }
        }
    })

    const totalParticipants = await this.prisma.roleParticipant.count({
        where: {
            groupId,
            status: 'confirmed'
        }
    })

    const averageParticipants = totalRoles > 0 ? totalParticipants / totalRoles : 0

    return {
        totalRoles,
        activeRoles,
        completedRoles,
        totalParticipants,
        averageParticipants,
        mostPopularRole: null, // Implementar busca
        mostActiveOrganizer: null // Implementar busca
    }
}
```

### **2. Relatórios de Participação**
```typescript
// Comando .rolestats
export async function rolestatsCommand(client: WASocket, botInfo: Bot, message: Message, group?: Group) {
    const roleService = new RoleService()
    
    if (!message.isGroupMsg || !group) {
        throw new Error(botTexts.permission.group)
    }

    const analytics = await roleService.getGroupRoleAnalytics(group.id)
    
    const statsText = `
📊 *ESTATÍSTICAS DE ROLÊS DO GRUPO*

🎊 *Rolês organizados:* ${analytics.totalRoles}
🟢 *Rolês ativos:* ${analytics.activeRoles}
✅ *Rolês concluídos:* ${analytics.completedRoles}
👥 *Total de participações:* ${analytics.totalParticipants}
📈 *Média por rolê:* ${analytics.averageParticipants.toFixed(1)} pessoas
    `.trim()

    await waUtil.replyText(client, message.chat_id, statsText, message.wa_message)
}
```

---

## 🚀 Conclusão

O sistema de rolês oferece uma **experiência completa e organizada** de gerenciamento de eventos sociais no WhatsApp, com:

- ✅ **Listagem inteligente** com controle de permissões
- ✅ **Múltiplas formas de confirmação** - comandos, citações e reações
- ✅ **Sistema de reações automáticas** - 🙋 para confirmar, 🤷 para desistir
- ✅ **Controle de lotação** e validações rigorosas
- ✅ **Estatísticas em tempo real** de participação
- ✅ **Flexibilidade de uso** - ADMs podem exibir no grupo ou PV
- ✅ **Integração nativa** com Baileys
- ✅ **Experiência fluida** para organizadores e participantes

O sistema é **intuitivo e eficiente**: organizadores podem facilmente gerenciar eventos, enquanto participantes têm múltiplas formas convenientes de confirmar ou cancelar sua presença. As reações automáticas tornam o processo ainda mais fluido e natural.
