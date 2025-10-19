# Sistema de Comandos de Perfil Pessoal - Bot WhatsApp
## Comandos .meusdados, .bio e .niver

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

O sistema de comandos de perfil pessoal permite aos usuários **gerenciar suas informações pessoais** em grupos do WhatsApp, incluindo dados estatísticos, biografia personalizada e data de aniversário. O sistema é **contextual por grupo**, permitindo que cada usuário tenha informações diferentes em cada grupo onde participa.

### **Características Principais:**
- ✅ **Dados estatísticos**: Comando `.meusdados` e `.dados`
- ✅ **Biografia personalizada**: Comando `.bio` com foto e informações
- ✅ **Data de aniversário**: Comando `.niver` com formato DD/MM
- ✅ **Sistema de reações**: Reação ❓ compartilha biografia automaticamente
- ✅ **Contexto por grupo**: Dados específicos para cada grupo
- ✅ **Validações rigorosas**: Controle de permissões e dados
- ✅ **Integração com Baileys**: API nativa do WhatsApp

---

## 🎯 Funcionalidades

### **1. Comando .meusdados / .dados**
```
Usuário: .meusdados
Bot: 📊 SEUS DADOS NO GRUPO
     
     👤 Nome: João Silva
     📝 Mensagens enviadas: 1,247
     ❤️ Reações recebidas: 89
     ⚠️ Advertências: 2
     👑 Cargo: Administrador
     📅 Entrou no grupo: 15/12/2024
     🎂 Aniversário: 15/08
     
     📈 Ranking no grupo: 3° lugar
     🏆 Última atividade: Hoje às 14:30
```

### **2. Comando .bio**
```
Usuário: .bio Sou João, desenvolvedor de 25 anos, 
         apaixonado por tecnologia e música! 🎵💻
         [Envia foto junto]

Bot: ✅ Biografia salva com sucesso!
     Agora quando alguém reagir com ❓ em suas mensagens, 
     sua biografia será enviada automaticamente.
```

### **3. Comando .niver**
```
Usuário: .niver 15/08
Bot: ✅ Data de aniversário configurada: 15/08
     Seu aniversário será lembrado neste grupo!

Usuário: .niver.excluir
Bot: ✅ Data de aniversário removida com sucesso!
```

### **4. Sistema de Reações Automáticas**
```
Usuário A: [Envia mensagem]
Usuário B: [Reage com ❓ na mensagem do Usuário A]
Bot: [Para Usuário B] - Envia biografia do Usuário A
```

---

## 🏗️ Estrutura do Sistema

### **Fluxo de Dados Estatísticos:**
```mermaid
graph TD
    A[Usuário executa .meusdados] --> B[Bot busca dados do usuário no grupo]
    B --> C[Bot calcula estatísticas]
    C --> D[Bot exibe relatório formatado]
```

### **Fluxo de Biografia:**
```mermaid
graph TD
    A[Usuário envia .bio + foto + texto] --> B[Bot valida dados]
    B --> C[Bot salva no banco de dados]
    C --> D[Bot confirma criação]
    D --> E[Biografia disponível para reações ❓]
```

### **Fluxo de Aniversário:**
```mermaid
graph TD
    A[Usuário executa .niver DD/MM] --> B[Bot valida formato da data]
    B --> C[Bot salva data no banco]
    C --> D[Bot confirma configuração]
    D --> E[Data disponível para .meusdados]
```

---

## 🗄️ Banco de Dados

### **Tabela: user_group_stats**
```sql
CREATE TABLE user_group_stats (
    id SERIAL PRIMARY KEY,
    user_id VARCHAR(50) NOT NULL,
    group_id VARCHAR(50) NOT NULL,
    messages_count INTEGER DEFAULT 0,
    reactions_received INTEGER DEFAULT 0,
    warnings_count INTEGER DEFAULT 0,
    user_role VARCHAR(20) DEFAULT 'member',
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_activity TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    birthday VARCHAR(5), -- Formato DD/MM
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Foreign keys
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE CASCADE,
    
    -- Índices
    INDEX idx_user_group_stats_user (user_id),
    INDEX idx_user_group_stats_group (group_id),
    INDEX idx_user_group_stats_birthday (birthday),
    UNIQUE KEY unique_user_group_stats (user_id, group_id)
);
```

### **Tabela: user_profiles**
```sql
CREATE TABLE user_profiles (
    id SERIAL PRIMARY KEY,
    user_id VARCHAR(50) NOT NULL,
    group_id VARCHAR(50) NOT NULL,
    photo_url TEXT,
    photo_buffer BYTEA,
    bio_text TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT true,
    view_count INTEGER DEFAULT 0,
    share_count INTEGER DEFAULT 0,
    
    -- Foreign keys
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE CASCADE,
    
    -- Índices
    INDEX idx_user_profiles_user (user_id),
    INDEX idx_user_profiles_group (group_id),
    INDEX idx_user_profiles_active (is_active),
    UNIQUE KEY unique_user_profile (user_id, group_id)
);
```

### **Interface TypeScript:**
```typescript
interface UserGroupStats {
    id: number
    userId: string
    groupId: string
    messagesCount: number
    reactionsReceived: number
    warningsCount: number
    userRole: 'owner' | 'admin' | 'member'
    joinedAt: Date
    lastActivity: Date
    birthday?: string // DD/MM
    createdAt: Date
    updatedAt: Date
}

interface UserProfile {
    id: number
    userId: string
    groupId: string
    photoUrl?: string
    photoBuffer?: Buffer
    bioText: string
    createdAt: Date
    updatedAt: Date
    isActive: boolean
    viewCount: number
    shareCount: number
}

interface ProfileReaction {
    id: number
    messageId: string
    reactorId: string
    messageOwnerId: string
    reactionEmoji: string
    groupId: string
    createdAt: Date
}
```

---

## 🛠️ Implementação Técnica

### **1. Service de Estatísticas do Usuário**
```typescript
// src/services/user-stats.service.ts
import { PrismaClient } from '@prisma/client'
import { UserGroupStats } from '../interfaces/user.interface.js'

export class UserStatsService {
    private prisma: PrismaClient

    constructor() {
        this.prisma = new PrismaClient()
    }

    // Obter estatísticas do usuário no grupo
    async getUserGroupStats(userId: string, groupId: string): Promise<UserGroupStats | null> {
        const stats = await this.prisma.userGroupStats.findUnique({
            where: {
                userId_groupId: {
                    userId,
                    groupId
                }
            }
        })

        return stats
    }

    // Criar ou atualizar estatísticas do usuário
    async createOrUpdateUserStats(
        userId: string, 
        groupId: string, 
        userData: Partial<UserGroupStats>
    ): Promise<UserGroupStats> {
        const stats = await this.prisma.userGroupStats.upsert({
            where: {
                userId_groupId: {
                    userId,
                    groupId
                }
            },
            update: {
                ...userData,
                updatedAt: new Date()
            },
            create: {
                userId,
                groupId,
                messagesCount: 0,
                reactionsReceived: 0,
                warningsCount: 0,
                userRole: 'member',
                joinedAt: new Date(),
                lastActivity: new Date(),
                ...userData
            }
        })

        return stats
    }

    // Incrementar contador de mensagens
    async incrementMessagesCount(userId: string, groupId: string): Promise<void> {
        await this.prisma.userGroupStats.upsert({
            where: {
                userId_groupId: {
                    userId,
                    groupId
                }
            },
            update: {
                messagesCount: { increment: 1 },
                lastActivity: new Date()
            },
            create: {
                userId,
                groupId,
                messagesCount: 1,
                lastActivity: new Date()
            }
        })
    }

    // Incrementar reações recebidas
    async incrementReactionsReceived(userId: string, groupId: string): Promise<void> {
        await this.prisma.userGroupStats.upsert({
            where: {
                userId_groupId: {
                    userId,
                    groupId
                }
            },
            update: {
                reactionsReceived: { increment: 1 }
            },
            create: {
                userId,
                groupId,
                reactionsReceived: 1
            }
        })
    }

    // Configurar aniversário
    async setBirthday(userId: string, groupId: string, birthday: string): Promise<void> {
        await this.prisma.userGroupStats.upsert({
            where: {
                userId_groupId: {
                    userId,
                    groupId
                }
            },
            update: {
                birthday,
                updatedAt: new Date()
            },
            create: {
                userId,
                groupId,
                birthday
            }
        })
    }

    // Remover aniversário
    async removeBirthday(userId: string, groupId: string): Promise<void> {
        await this.prisma.userGroupStats.updateMany({
            where: {
                userId,
                groupId
            },
            data: {
                birthday: null,
                updatedAt: new Date()
            }
        })
    }

    // Obter ranking do usuário no grupo
    async getUserRanking(userId: string, groupId: string): Promise<number> {
        const userStats = await this.getUserGroupStats(userId, groupId)
        if (!userStats) return 0

        const usersAbove = await this.prisma.userGroupStats.count({
            where: {
                groupId,
                messagesCount: { gt: userStats.messagesCount }
            }
        })

        return usersAbove + 1
    }

    // Obter estatísticas gerais do grupo
    async getGroupStats(groupId: string): Promise<any> {
        const totalMembers = await this.prisma.userGroupStats.count({
            where: { groupId }
        })

        const totalMessages = await this.prisma.userGroupStats.aggregate({
            where: { groupId },
            _sum: { messagesCount: true }
        })

        const activeUsers = await this.prisma.userGroupStats.count({
            where: {
                groupId,
                lastActivity: {
                    gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // Últimas 24h
                }
            }
        })

        return {
            totalMembers,
            totalMessages: totalMessages._sum.messagesCount || 0,
            activeUsers
        }
    }
}
```

### **2. Service de Perfil de Usuário**
```typescript
// src/services/user-profile.service.ts
import { PrismaClient } from '@prisma/client'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'
import { UserProfile } from '../interfaces/user.interface.js'

export class UserProfileService {
    private prisma: PrismaClient
    private profilesPath = './storage/profiles'

    constructor() {
        this.prisma = new PrismaClient()
        this.ensureProfilesDirectory()
    }

    private async ensureProfilesDirectory() {
        try {
            await mkdir(this.profilesPath, { recursive: true })
        } catch (error) {
            // Diretório já existe
        }
    }

    // Criar ou atualizar biografia
    async createOrUpdateBio(
        userId: string,
        groupId: string,
        bioText: string,
        photoBuffer?: Buffer
    ): Promise<UserProfile> {
        const profileData: any = {
            userId,
            groupId,
            bioText,
            updatedAt: new Date()
        }

        // Salvar foto se fornecida
        if (photoBuffer) {
            const fileName = `${userId}_${groupId}_${Date.now()}.jpg`
            const filePath = path.join(this.profilesPath, fileName)
            
            await writeFile(filePath, photoBuffer)
            profileData.photoUrl = filePath
            profileData.photoBuffer = photoBuffer
        }

        const profile = await this.prisma.userProfile.upsert({
            where: {
                userId_groupId: {
                    userId,
                    groupId
                }
            },
            update: profileData,
            create: {
                ...profileData,
                createdAt: new Date(),
                isActive: true,
                viewCount: 0,
                shareCount: 0
            }
        })

        return profile
    }

    // Buscar biografia do usuário no grupo
    async getUserBio(userId: string, groupId: string): Promise<UserProfile | null> {
        const profile = await this.prisma.userProfile.findUnique({
            where: {
                userId_groupId: {
                    userId,
                    groupId
                },
                isActive: true
            }
        })

        if (profile) {
            // Incrementar contador de visualizações
            await this.prisma.userProfile.update({
                where: { id: profile.id },
                data: { viewCount: { increment: 1 } }
            })
        }

        return profile
    }

    // Processar reação de biografia
    async processBioReaction(
        messageId: string,
        reactorId: string,
        messageOwnerId: string,
        groupId: string,
        reactionEmoji: string
    ): Promise<UserProfile | null> {
        // Verificar se é reação de biografia (❓)
        if (reactionEmoji !== '❓') return null

        // Evitar auto-reação
        if (reactorId === messageOwnerId) return null

        // Buscar biografia do dono da mensagem
        const ownerBio = await this.getUserBio(messageOwnerId, groupId)

        // Salvar reação
        await this.prisma.profileReaction.create({
            data: {
                messageId,
                reactorId,
                messageOwnerId,
                reactionEmoji,
                groupId
            }
        })

        return ownerBio
    }

    // Incrementar contador de compartilhamentos
    async incrementShareCount(userId: string, groupId: string): Promise<void> {
        await this.prisma.userProfile.updateMany({
            where: {
                userId,
                groupId,
                isActive: true
            },
            data: {
                shareCount: { increment: 1 }
            }
        })
    }

    // Remover biografia
    async removeBio(userId: string, groupId: string): Promise<void> {
        await this.prisma.userProfile.updateMany({
            where: {
                userId,
                groupId
            },
            data: {
                isActive: false,
                updatedAt: new Date()
            }
        })
    }
}
```

### **3. Comando .meusdados**
```typescript
// src/commands/info.functions.commands.ts
import { WASocket } from 'baileys'
import { Bot } from '../interfaces/bot.interface.js'
import { Group } from '../interfaces/group.interface.js'
import { Message } from '../interfaces/message.interface.js'
import { UserStatsService } from '../services/user-stats.service.js'
import { UserService } from '../services/user.service.js'
import * as waUtil from '../utils/whatsapp.util.js'
import { buildText } from '../utils/general.util.js'
import botTexts from '../helpers/bot.texts.helper.js'

export async function meusdadosCommand(
    client: WASocket, 
    botInfo: Bot, 
    message: Message, 
    group?: Group
) {
    const userStatsService = new UserStatsService()
    const userService = new UserService()

    // Verificar se é grupo
    if (!message.isGroupMsg || !group) {
        throw new Error(botTexts.permission.group)
    }

    try {
        // Buscar dados do usuário
        const userStats = await userStatsService.getUserGroupStats(message.sender, group.id)
        const user = await userService.getUser(message.sender)
        
        if (!userStats) {
            await waUtil.replyText(client, message.chat_id, 
                "❌ Não foi possível encontrar seus dados neste grupo.", 
                message.wa_message
            )
            return
        }

        // Calcular ranking
        const ranking = await userStatsService.getUserRanking(message.sender, group.id)
        
        // Formatar data de entrada
        const joinedDate = userStats.joinedAt.toLocaleDateString('pt-BR')
        
        // Formatar última atividade
        const lastActivity = userStats.lastActivity.toLocaleString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        })

        // Determinar emoji do cargo
        let roleEmoji = '👤'
        if (userStats.userRole === 'owner') roleEmoji = '👑'
        else if (userStats.userRole === 'admin') roleEmoji = '🛡️'

        const dadosText = `
📊 *SEUS DADOS NO GRUPO*

👤 *Nome:* ${user?.name || 'Não informado'}
📝 *Mensagens enviadas:* ${userStats.messagesCount.toLocaleString()}
❤️ *Reações recebidas:* ${userStats.reactionsReceived}
⚠️ *Advertências:* ${userStats.warningsCount}
${roleEmoji} *Cargo:* ${userStats.userRole === 'owner' ? 'Dono' : userStats.userRole === 'admin' ? 'Administrador' : 'Membro'}
📅 *Entrou no grupo:* ${joinedDate}
${userStats.birthday ? `🎂 *Aniversário:* ${userStats.birthday}` : ''}

📈 *Ranking no grupo:* ${ranking}° lugar
🏆 *Última atividade:* ${lastActivity}
        `.trim()

        await waUtil.replyText(client, message.chat_id, dadosText, message.wa_message)

    } catch (error) {
        console.error('Erro ao buscar dados do usuário:', error)
        await waUtil.replyText(client, message.chat_id, 
            "❌ Erro ao buscar seus dados. Tente novamente.", 
            message.wa_message
        )
    }
}

// Alias para .dados
export const dadosCommand = meusdadosCommand
```

### **4. Comando .bio**
```typescript
// src/commands/misc.functions.commands.ts
import { WASocket } from 'baileys'
import { Bot } from '../interfaces/bot.interface.js'
import { Group } from '../interfaces/group.interface.js'
import { Message } from '../interfaces/message.interface.js'
import { UserProfileService } from '../services/user-profile.service.js'
import * as waUtil from '../utils/whatsapp.util.js'
import botTexts from '../helpers/bot.texts.helper.js'

export async function bioCommand(
    client: WASocket, 
    botInfo: Bot, 
    message: Message, 
    group?: Group
) {
    const profileService = new UserProfileService()

    // Verificar se é grupo
    if (!message.isGroupMsg || !group) {
        throw new Error(botTexts.permission.group)
    }

    // Verificar se tem foto e legenda
    if (!message.quotedMessage || !message.quotedMessage.imageMessage) {
        await waUtil.replyText(client, message.chat_id, 
            "❌ Para criar uma biografia, envie uma foto com a legenda *.bio* e seu texto de apresentação.", 
            message.wa_message
        )
        return
    }

    if (!message.quotedMessage.caption || message.quotedMessage.caption.trim() === '') {
        await waUtil.replyText(client, message.chat_id, 
            "❌ Adicione uma legenda à foto com sua apresentação pessoal.", 
            message.wa_message
        )
        return
    }

    try {
        // Extrair texto da legenda (remover .bio)
        const bioText = message.quotedMessage.caption
            .replace(/^\.bio\s*/i, '')
            .trim()

        if (!bioText) {
            await waUtil.replyText(client, message.chat_id, 
                "❌ Adicione uma legenda com sua apresentação pessoal.", 
                message.wa_message
            )
            return
        }

        // Baixar foto
        const photoBuffer = await waUtil.downloadMedia(client, message.quotedMessage.imageMessage)

        // Criar biografia
        const profile = await profileService.createOrUpdateBio(
            message.sender,
            group.id,
            bioText,
            photoBuffer
        )

        // Reagir com ✅
        await waUtil.reactToMessage(client, message.quotedMessage, '✅')

        // Confirmar criação
        await waUtil.replyText(client, message.chat_id, 
            "✅ Biografia salva com sucesso! Agora quando alguém reagir com ❓ em suas mensagens, sua biografia será enviada automaticamente.", 
            message.wa_message
        )

    } catch (error) {
        console.error('Erro ao criar biografia:', error)
        await waUtil.replyText(client, message.chat_id, 
            "❌ Erro ao salvar biografia. Tente novamente.", 
            message.wa_message
        )
    }
}
```

### **5. Comando .niver**
```typescript
// src/commands/misc.functions.commands.ts
import { WASocket } from 'baileys'
import { Bot } from '../interfaces/bot.interface.js'
import { Group } from '../interfaces/group.interface.js'
import { Message } from '../interfaces/message.interface.js'
import { UserStatsService } from '../services/user-stats.service.js'
import * as waUtil from '../utils/whatsapp.util.js'
import botTexts from '../helpers/bot.texts.helper.js'

export async function niverCommand(
    client: WASocket, 
    botInfo: Bot, 
    message: Message, 
    group?: Group
) {
    const userStatsService = new UserStatsService()

    // Verificar se é grupo
    if (!message.isGroupMsg || !group) {
        throw new Error(botTexts.permission.group)
    }

    // Verificar se é comando de exclusão
    if (message.args.length > 0 && message.args[0] === 'excluir') {
        try {
            await userStatsService.removeBirthday(message.sender, group.id)
            
            await waUtil.replyText(client, message.chat_id, 
                "✅ Data de aniversário removida com sucesso!", 
                message.wa_message
            )
            return
        } catch (error) {
            console.error('Erro ao remover aniversário:', error)
            await waUtil.replyText(client, message.chat_id, 
                "❌ Erro ao remover aniversário. Tente novamente.", 
                message.wa_message
            )
            return
        }
    }

    // Verificar argumentos
    if (!message.args.length) {
        await waUtil.replyText(client, message.chat_id, 
            "❌ Use: *.niver DD/MM* para configurar sua data de aniversário.\n" +
            "Exemplo: *.niver 15/08*\n\n" +
            "Use: *.niver.excluir* para remover sua data de aniversário.", 
            message.wa_message
        )
        return
    }

    const birthdayInput = message.args[0]

    // Validar formato DD/MM
    const birthdayRegex = /^(\d{2})\/(\d{2})$/
    const match = birthdayInput.match(birthdayRegex)

    if (!match) {
        await waUtil.replyText(client, message.chat_id, 
            "❌ Formato inválido! Use o formato DD/MM.\n" +
            "Exemplo: *.niver 15/08*", 
            message.wa_message
        )
        return
    }

    const day = parseInt(match[1])
    const month = parseInt(match[2])

    // Validar dia (1-31)
    if (day < 1 || day > 31) {
        await waUtil.replyText(client, message.chat_id, 
            "❌ Dia inválido! O dia deve estar entre 01 e 31.", 
            message.wa_message
        )
        return
    }

    // Validar mês (1-12)
    if (month < 1 || month > 12) {
        await waUtil.replyText(client, message.chat_id, 
            "❌ Mês inválido! O mês deve estar entre 01 e 12.", 
            message.wa_message
        )
        return
    }

    try {
        // Salvar aniversário
        await userStatsService.setBirthday(message.sender, group.id, birthdayInput)

        await waUtil.replyText(client, message.chat_id, 
            `✅ Data de aniversário configurada: *${birthdayInput}*\n` +
            `Seu aniversário será lembrado neste grupo!`, 
            message.wa_message
        )

    } catch (error) {
        console.error('Erro ao configurar aniversário:', error)
        await waUtil.replyText(client, message.chat_id, 
            "❌ Erro ao configurar aniversário. Tente novamente.", 
            message.wa_message
        )
    }
}
```

### **6. Sistema de Reações para Biografia**
```typescript
// src/events/message-reaction.event.ts
import { WASocket, WAMessage } from 'baileys'
import { UserProfileService } from '../services/user-profile.service.js'
import * as waUtil from '../utils/whatsapp.util.js'

export async function handleMessageReaction(
    client: WASocket, 
    reaction: { 
        key: { remoteJid: string, fromMe: boolean, id: string },
        reaction: { text: string }
    }
) {
    try {
        const profileService = new UserProfileService()
        
        // Extrair dados da reação
        const messageId = reaction.key.id
        const reactorId = reaction.key.participant || reaction.key.remoteJid
        const reactionEmoji = reaction.reaction.text
        const groupId = reaction.key.remoteJid

        // Buscar mensagem original
        const originalMessage = await waUtil.getMessageById(client, reaction.key.remoteJid, messageId)
        if (!originalMessage) return

        const messageOwnerId = originalMessage.key.participant || originalMessage.key.remoteJid

        // Processar reação de biografia
        const ownerBio = await profileService.processBioReaction(
            messageId,
            reactorId,
            messageOwnerId,
            groupId,
            reactionEmoji
        )

        if (!ownerBio) return

        // Enviar biografia do dono da mensagem para quem reagiu
        await sendUserBio(client, reactorId, ownerBio)

        // Incrementar contador de compartilhamentos
        await profileService.incrementShareCount(messageOwnerId, groupId)

    } catch (error) {
        console.error('Erro ao processar reação:', error)
    }
}

// Função auxiliar para enviar biografia
async function sendUserBio(
    client: WASocket, 
    chatId: string, 
    profile: UserProfile, 
    quotedMessage?: any
) {
    const bioText = `
👤 *BIOGRAFIA PESSOAL*

${profile.bioText}

📊 *Estatísticas:*
• Visualizações: ${profile.viewCount}
• Compartilhamentos: ${profile.shareCount}
• Criado em: ${profile.createdAt.toLocaleDateString('pt-BR')}
    `.trim()

    if (profile.photoBuffer) {
        // Enviar foto com legenda
        await waUtil.sendImage(client, chatId, profile.photoBuffer, bioText, {
            quoted: quotedMessage
        })
    } else {
        // Enviar apenas texto
        await waUtil.replyText(client, chatId, bioText, quotedMessage)
    }
}
```

---

## 🎮 Comandos e Validações

### **1. Comando .meusdados / .dados**
```typescript
// Validações:
- message.isGroupMsg deve ser true
- group deve existir
- userStats deve existir no banco de dados
- Ranking deve ser calculado corretamente
- Formatação de datas deve seguir padrão brasileiro
```

### **2. Comando .bio**
```typescript
// Validações:
- message.isGroupMsg deve ser true
- message.quotedMessage deve existir
- message.quotedMessage.imageMessage deve existir
- message.quotedMessage.caption deve existir e não estar vazio
- bioText deve ter conteúdo após remover ".bio"
- Usuário deve ter permissão para criar biografia
```

### **3. Comando .niver**
```typescript
// Validações:
- message.isGroupMsg deve ser true
- Formato DD/MM deve ser válido
- Dia deve estar entre 01-31
- Mês deve estar entre 01-12
- Comando .niver.excluir deve remover aniversário
```

### **4. Sistema de Reações**
```typescript
// Validações:
- reactionEmoji deve ser "❓"
- reactorId deve ser diferente de messageOwnerId
- Mensagem original deve existir
- Biografia deve existir no grupo específico
```

---

## 📝 Exemplos Práticos

### **Exemplo 1: Visualizando Dados Estatísticos**
```
Usuário: .meusdados

Bot: 📊 SEUS DADOS NO GRUPO
     
     👤 Nome: João Silva
     📝 Mensagens enviadas: 1,247
     ❤️ Reações recebidas: 89
     ⚠️ Advertências: 2
     👑 Cargo: Administrador
     📅 Entrou no grupo: 15/12/2024
     🎂 Aniversário: 15/08
     
     📈 Ranking no grupo: 3° lugar
     🏆 Última atividade: 15/12/2024 às 14:30
```

### **Exemplo 2: Criando Biografia**
```
Usuário: [Envia foto com legenda]
         .bio Olá! Sou Maria, estudante de medicina de 22 anos. 
         Adoro ler livros e assistir séries nas horas vagas! 📚🎬

Bot: ✅ Biografia salva com sucesso! Agora quando alguém reagir com ❓ 
     em suas mensagens, sua biografia será enviada automaticamente.
```

### **Exemplo 3: Configurando Aniversário**
```
Usuário: .niver 15/08

Bot: ✅ Data de aniversário configurada: 15/08
     Seu aniversário será lembrado neste grupo!

Usuário: .niver.excluir

Bot: ✅ Data de aniversário removida com sucesso!
```

### **Exemplo 4: Compartilhamento Automático de Biografia**
```
João: [Envia mensagem normal]
Maria: [Reage com ❓ na mensagem do João]

Bot: [Para Maria] - Envia biografia do João
     👤 BIOGRAFIA PESSOAL
     
     Olá! Sou João, desenvolvedor de 25 anos, 
     apaixonado por tecnologia e música! 🎵💻
     
     📊 Estatísticas:
     • Visualizações: 15
     • Compartilhamentos: 3
     • Criado em: 15/12/2024
```

### **Exemplo 5: Usuário Sem Biografia**
```
João: [Não tem biografia] [Envia mensagem]
Maria: [Reage com ❓ na mensagem do João]

Bot: [Nada acontece - João não tem biografia]
```

### **Exemplo 6: Validação de Data de Aniversário**
```
Usuário: .niver 32/08

Bot: ❌ Dia inválido! O dia deve estar entre 01 e 31.

Usuário: .niver 15/13

Bot: ❌ Mês inválido! O mês deve estar entre 01 e 12.

Usuário: .niver 15-08

Bot: ❌ Formato inválido! Use o formato DD/MM.
     Exemplo: .niver 15/08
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

### **2. Processamento de Mídia**
```typescript
// src/utils/media.util.ts
export async function processProfileImage(imageBuffer: Buffer): Promise<Buffer> {
    try {
        // Redimensionar imagem para otimizar armazenamento
        const sharp = require('sharp')
        
        const processedBuffer = await sharp(imageBuffer)
            .resize(512, 512, { fit: 'inside', withoutEnlargement: true })
            .jpeg({ quality: 85 })
            .toBuffer()

        return processedBuffer
    } catch (error) {
        console.error('Erro ao processar imagem:', error)
        return imageBuffer // Retornar original em caso de erro
    }
}
```

### **3. Utilitários do WhatsApp**
```typescript
// src/utils/whatsapp.util.ts
export async function reactToMessage(
    client: WASocket, 
    message: any, 
    emoji: string
): Promise<void> {
    try {
        await client.sendMessage(message.key.remoteJid, {
            react: {
                text: emoji,
                key: message.key
            }
        })
    } catch (error) {
        console.error('Erro ao reagir à mensagem:', error)
    }
}

export async function downloadMedia(
    client: WASocket, 
    mediaMessage: any
): Promise<Buffer | null> {
    try {
        const stream = await client.downloadMediaMessage(mediaMessage)
        if (!stream) return null

        const chunks: Buffer[] = []
        for await (const chunk of stream) {
            chunks.push(chunk)
        }

        return Buffer.concat(chunks)
    } catch (error) {
        console.error('Erro ao baixar mídia:', error)
        return null
    }
}

export async function sendImage(
    client: WASocket, 
    chatId: string, 
    imageBuffer: Buffer, 
    caption?: string,
    options?: any
): Promise<void> {
    try {
        await client.sendMessage(chatId, {
            image: imageBuffer,
            caption: caption,
            ...options
        })
    } catch (error) {
        console.error('Erro ao enviar imagem:', error)
    }
}
```

---

## 📊 Estatísticas e Analytics

### **1. Métricas de Usuário**
```typescript
interface UserMetrics {
    messagesCount: number
    reactionsReceived: number
    warningsCount: number
    ranking: number
    lastActivity: Date
    birthday?: string
    bioViews: number
    bioShares: number
}

// Calcular score de atividade
function calculateActivityScore(userStats: UserGroupStats): number {
    const messageWeight = 1
    const reactionWeight = 3
    const recencyWeight = 2
    
    const daysSinceActivity = Math.floor(
        (Date.now() - userStats.lastActivity.getTime()) / (1000 * 60 * 60 * 24)
    )
    
    const recencyScore = Math.max(0, 30 - daysSinceActivity)
    
    return (userStats.messagesCount * messageWeight) + 
           (userStats.reactionsReceived * reactionWeight) + 
           (recencyScore * recencyWeight)
}
```

### **2. Relatórios de Grupo**
```typescript
// Comando .grupoinfo
export async function grupoinfoCommand(client: WASocket, botInfo: Bot, message: Message, group?: Group) {
    const userStatsService = new UserStatsService()
    
    if (!message.isGroupMsg || !group) {
        throw new Error(botTexts.permission.group)
    }

    const groupStats = await userStatsService.getGroupStats(group.id)
    
    const infoText = `
📊 *INFORMAÇÕES DO GRUPO*

👥 *Total de membros:* ${groupStats.totalMembers}
💬 *Total de mensagens:* ${groupStats.totalMessages.toLocaleString()}
🟢 *Usuários ativos (24h):* ${groupStats.activeUsers}

📈 *Estatísticas gerais:*
• Média de mensagens por usuário: ${Math.round(groupStats.totalMessages / groupStats.totalMembers)}
• Taxa de atividade: ${Math.round((groupStats.activeUsers / groupStats.totalMembers) * 100)}%
    `.trim()

    await waUtil.replyText(client, message.chat_id, infoText, message.wa_message)
}
```

---

## 🚀 Conclusão

O sistema de comandos de perfil pessoal oferece uma **experiência completa e contextual** de gerenciamento de informações pessoais no WhatsApp, com:

- ✅ **Dados estatísticos detalhados** por grupo
- ✅ **Biografia personalizada** com foto e texto
- ✅ **Sistema de aniversários** com validação rigorosa
- ✅ **Compartilhamento inteligente** via reações (❓)
- ✅ **Contexto por grupo** - dados específicos para cada grupo
- ✅ **Ranking e métricas** de atividade
- ✅ **Validações rigorosas** e tratamento de erros
- ✅ **Armazenamento otimizado** de imagens
- ✅ **Experiência fluida** para os usuários

O sistema é **simples e eficiente**: cada usuário pode ter informações diferentes em cada grupo, permitindo maior controle sobre sua privacidade e apresentação pessoal. Quando alguém reage com ❓ em suas mensagens, sua biografia é enviada automaticamente para quem reagiu, facilitando a apresentação pessoal de forma natural e orgânica.
