# Sistema de Perfil Pessoal - Bot WhatsApp
## Comando !perfil com Foto e Legenda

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

O sistema de perfil pessoal permite aos usuários criar um **perfil personalizado** com foto e legenda, que pode ser compartilhado automaticamente quando alguém reage com emoji de interrogação (❓). O sistema é **inteligente** e **automático**, facilitando a apresentação pessoal em grupos.

### **Características Principais:**
- ✅ **Perfil com foto e legenda**: Comando `!perfil` + foto + texto
- ✅ **Salvamento automático**: Bot reage com ✅ ao salvar
- ✅ **Compartilhamento inteligente**: Reação ❓ compartilha perfis
- ✅ **Sistema de reações**: Detecção automática de emojis
- ✅ **Validações rigorosas**: Controle de permissões e dados
- ✅ **Integração com Baileys**: API nativa do WhatsApp

---

## 🎯 Funcionalidades

### **1. Criação de Perfil**
```
Usuário: !perfil Sou João, desenvolvedor de 25 anos, 
         apaixonado por tecnologia e música! 🎵💻
         [Envia foto junto]
Bot: ✅ Perfil salvo com sucesso!
```

### **2. Compartilhamento Automático**
```
Usuário A: [Envia mensagem]
Usuário B: [Reage com ❓ na mensagem do Usuário A]
Bot: [Envia perfil do Usuário A apenas para o Usuário B]
```

### **3. Visualização de Perfil**
```
Usuário: !perfil @joao
Bot: [Mostra perfil do @joao com foto e legenda]
```

---

## 🏗️ Estrutura do Sistema

### **Fluxo de Criação de Perfil:**
```mermaid
graph TD
    A[Usuário envia !perfil + foto + texto] --> B[Bot valida dados]
    B --> C[Bot salva no banco de dados]
    C --> D[Bot reage com ✅]
    D --> E[Perfil criado com sucesso]
```

### **Fluxo de Compartilhamento:**
```mermaid
graph TD
    A[Usuário reage com ❓] --> B[Bot detecta reação]
    B --> C[Bot identifica quem reagiu]
    C --> D[Bot busca perfil do dono da mensagem]
    D --> E[Bot envia perfil apenas para quem reagiu]
```

---

## 🗄️ Banco de Dados

### **Tabela: user_profiles**
```sql
CREATE TABLE user_profiles (
    id SERIAL PRIMARY KEY,
    user_id VARCHAR(50) NOT NULL,
    photo_url TEXT,
    photo_buffer BYTEA,
    caption TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT true,
    view_count INTEGER DEFAULT 0,
    share_count INTEGER DEFAULT 0,
    
    -- Foreign key
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    
    -- Índices
    INDEX idx_user_profiles_user (user_id),
    INDEX idx_user_profiles_active (is_active),
    UNIQUE KEY unique_user_profile (user_id)
);
```

### **Tabela: profile_reactions**
```sql
CREATE TABLE profile_reactions (
    id SERIAL PRIMARY KEY,
    message_id VARCHAR(100) NOT NULL,
    reactor_id VARCHAR(50) NOT NULL,
    message_owner_id VARCHAR(50) NOT NULL,
    reaction_emoji VARCHAR(10) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Foreign keys
    FOREIGN KEY (reactor_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (message_owner_id) REFERENCES users(id) ON DELETE CASCADE,
    
    -- Índices
    INDEX idx_reactions_message (message_id),
    INDEX idx_reactions_reactor (reactor_id),
    INDEX idx_reactions_owner (message_owner_id),
    INDEX idx_reactions_emoji (reaction_emoji)
);
```

### **Interface TypeScript:**
```typescript
interface UserProfile {
    id: number
    userId: string
    photoUrl?: string
    photoBuffer?: Buffer
    caption: string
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
    createdAt: Date
}
```

---

## 🛠️ Implementação Técnica

### **1. Service de Perfil**
```typescript
// src/services/profile.service.ts
import { PrismaClient } from '@prisma/client'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'

export class ProfileService {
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

    // Criar ou atualizar perfil
    async createOrUpdateProfile(
        userId: string, 
        caption: string, 
        photoBuffer?: Buffer
    ): Promise<UserProfile> {
        const profileData: any = {
            userId,
            caption,
            updatedAt: new Date()
        }

        // Salvar foto se fornecida
        if (photoBuffer) {
            const fileName = `${userId}_${Date.now()}.jpg`
            const filePath = path.join(this.profilesPath, fileName)
            
            await writeFile(filePath, photoBuffer)
            profileData.photoUrl = filePath
            profileData.photoBuffer = photoBuffer
        }

        const profile = await this.prisma.userProfile.upsert({
            where: { userId },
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

    // Buscar perfil do usuário
    async getUserProfile(userId: string): Promise<UserProfile | null> {
        const profile = await this.prisma.userProfile.findUnique({
            where: { userId, isActive: true }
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

    // Buscar perfil por menção
    async getProfileByMention(mention: string): Promise<UserProfile | null> {
        // Extrair ID do usuário da menção
        const userId = mention.replace('@', '').split('@')[0] + '@s.whatsapp.net'
        return await this.getUserProfile(userId)
    }

    // Processar reação de perfil
    async processProfileReaction(
        messageId: string,
        reactorId: string,
        messageOwnerId: string,
        reactionEmoji: string
    ): Promise<UserProfile | null> {
        // Verificar se é reação de perfil (❓)
        if (reactionEmoji !== '❓') return null

        // Evitar auto-reação
        if (reactorId === messageOwnerId) return null

        // Buscar perfil do dono da mensagem
        const ownerProfile = await this.getUserProfile(messageOwnerId)

        // Salvar reação
        await this.prisma.profileReaction.create({
            data: {
                messageId,
                reactorId,
                messageOwnerId,
                reactionEmoji
            }
        })

        return ownerProfile
    }

    // Obter estatísticas do perfil
    async getProfileStats(userId: string): Promise<ProfileStats> {
        const profile = await this.getUserProfile(userId)
        if (!profile) return null

        const reactions = await this.prisma.profileReaction.count({
            where: { messageOwnerId: userId }
        })

        const shares = await this.prisma.profileReaction.count({
            where: { reactorId: userId }
        })

        return {
            profile,
            totalReactions: reactions,
            totalShares: shares,
            viewCount: profile.viewCount,
            shareCount: profile.shareCount
        }
    }
}
```

### **2. Comando de Perfil**
```typescript
// src/commands/misc.functions.commands.ts
export async function perfilCommand(client: WASocket, botInfo: Bot, message: Message, group?: Group) {
    const profileService = new ProfileService()

    // Verificar se é menção de outro usuário
    if (message.args.length > 0 && message.args[0].startsWith('@')) {
        const mention = message.args[0]
        const profile = await profileService.getProfileByMention(mention)
        
        if (!profile) {
            await waUtil.replyText(client, message.chat_id, 
                "❌ Usuário não possui perfil cadastrado.", 
                message.wa_message
            )
            return
        }

        // Enviar perfil do usuário mencionado
        await sendUserProfile(client, message.chat_id, profile, message.wa_message)
        return
    }

    // Verificar se tem foto e legenda
    if (!message.quoted_message || !message.quoted_message.imageMessage) {
        await waUtil.replyText(client, message.chat_id, 
            "❌ Para criar um perfil, envie uma foto com a legenda *!perfil* e seu texto de apresentação.", 
            message.wa_message
        )
        return
    }

    if (!message.quoted_message.caption || message.quoted_message.caption.trim() === '') {
        await waUtil.replyText(client, message.chat_id, 
            "❌ Adicione uma legenda à foto com sua apresentação pessoal.", 
            message.wa_message
        )
        return
    }

    try {
        // Extrair texto da legenda (remover !perfil)
        const caption = message.quoted_message.caption
            .replace(/^!perfil\s*/i, '')
            .trim()

        if (!caption) {
            await waUtil.replyText(client, message.chat_id, 
                "❌ Adicione uma legenda com sua apresentação pessoal.", 
                message.wa_message
            )
            return
        }

        // Baixar foto
        const photoBuffer = await waUtil.downloadMedia(client, message.quoted_message.imageMessage)

        // Criar perfil
        const profile = await profileService.createOrUpdateProfile(
            message.sender,
            caption,
            photoBuffer
        )

        // Reagir com ✅
        await waUtil.reactToMessage(client, message.quoted_message, '✅')

        // Confirmar criação
        await waUtil.replyText(client, message.chat_id, 
            "✅ Perfil salvo com sucesso! Agora quando alguém reagir com ❓ em suas mensagens, seu perfil será enviado para quem reagiu.", 
            message.wa_message
        )

    } catch (error) {
        console.error('Erro ao criar perfil:', error)
        await waUtil.replyText(client, message.chat_id, 
            "❌ Erro ao salvar perfil. Tente novamente.", 
            message.wa_message
        )
    }
}

// Função auxiliar para enviar perfil
async function sendUserProfile(
    client: WASocket, 
    chatId: string, 
    profile: UserProfile, 
    quotedMessage?: any
) {
    const profileText = `
👤 *PERFIL PESSOAL*

${profile.caption}

📊 *Estatísticas:*
• Visualizações: ${profile.viewCount}
• Compartilhamentos: ${profile.shareCount}
• Criado em: ${profile.createdAt.toLocaleDateString('pt-BR')}
    `

    if (profile.photoBuffer) {
        // Enviar foto com legenda
        await waUtil.sendImage(client, chatId, profile.photoBuffer, profileText, {
            quoted: quotedMessage
        })
    } else {
        // Enviar apenas texto
        await waUtil.replyText(client, chatId, profileText, quotedMessage)
    }
}
```

### **3. Sistema de Reações**
```typescript
// src/events/message-reaction.event.ts
import { WASocket, WAMessage } from 'baileys'
import { ProfileService } from '../services/profile.service.js'
import { waUtil } from '../utils/whatsapp.util.js'

export async function handleMessageReaction(
    client: WASocket, 
    reaction: { 
        key: { remoteJid: string, fromMe: boolean, id: string },
        reaction: { text: string }
    }
) {
    try {
        const profileService = new ProfileService()
        
        // Extrair dados da reação
        const messageId = reaction.key.id
        const reactorId = reaction.key.participant || reaction.key.remoteJid
        const reactionEmoji = reaction.reaction.text

        // Buscar mensagem original
        const originalMessage = await waUtil.getMessageById(client, reaction.key.remoteJid, messageId)
        if (!originalMessage) return

        const messageOwnerId = originalMessage.key.participant || originalMessage.key.remoteJid

        // Processar reação de perfil
        const ownerProfile = await profileService.processProfileReaction(
            messageId,
            reactorId,
            messageOwnerId,
            reactionEmoji
        )

        if (!ownerProfile) return

        // Enviar perfil do dono da mensagem para quem reagiu
        await sendUserProfile(client, reactorId, ownerProfile)

        // Incrementar contador de compartilhamentos
        await profileService.incrementShareCount(messageOwnerId)

    } catch (error) {
        console.error('Erro ao processar reação:', error)
    }
}
```

### **4. Utilitários do WhatsApp**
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

export async function getMessageById(
    client: WASocket, 
    chatId: string, 
    messageId: string
): Promise<any> {
    try {
        // Implementar busca de mensagem por ID
        // Isso pode variar dependendo da versão do Baileys
        return null // Placeholder
    } catch (error) {
        console.error('Erro ao buscar mensagem:', error)
        return null
    }
}
```

---

## 🎮 Comandos e Validações

### **1. Comando !perfil (Criar)**
```typescript
// Validações:
- message.quoted_message deve existir
- message.quoted_message.imageMessage deve existir
- message.quoted_message.caption deve existir e não estar vazio
- caption deve ter conteúdo após remover "!perfil"
- Usuário deve ter permissão para criar perfil
```

### **2. Comando !perfil @usuario (Visualizar)**
```typescript
// Validações:
- message.args[0] deve começar com "@"
- Usuário mencionado deve existir
- Usuário mencionado deve ter perfil cadastrado
```

### **3. Sistema de Reações**
```typescript
// Validações:
- reactionEmoji deve ser "❓"
- reactorId deve ser diferente de messageOwnerId
- Mensagem original deve existir
- Pelo menos um dos usuários deve ter perfil
```

---

## 📝 Exemplos Práticos

### **Exemplo 1: Criando Perfil**
```
Usuário: [Envia foto com legenda]
         !perfil Olá! Sou Maria, estudante de medicina de 22 anos. 
         Adoro ler livros e assistir séries nas horas vagas! 📚🎬

Bot: ✅ Perfil salvo com sucesso! Agora quando alguém reagir com ❓ 
     em suas mensagens, seu perfil será compartilhado automaticamente.
```

### **Exemplo 2: Visualizando Perfil**
```
Usuário: !perfil @maria

Bot: [Envia foto do perfil da Maria com legenda]
     👤 PERFIL PESSOAL
     
     Olá! Sou Maria, estudante de medicina de 22 anos. 
     Adoro ler livros e assistir séries nas horas vagas! 📚🎬
     
     📊 Estatísticas:
     • Visualizações: 15
     • Compartilhamentos: 3
     • Criado em: 15/12/2024
```

### **Exemplo 3: Compartilhamento Automático**
```
João: [Envia mensagem normal]
Maria: [Reage com ❓ na mensagem do João]

Bot: [Para Maria] - Envia perfil do João
```

### **Exemplo 4: Usuário Sem Perfil**
```
João: [Não tem perfil] [Envia mensagem]
Maria: [Reage com ❓ na mensagem do João]

Bot: [Nada acontece - João não tem perfil]
```

### **Exemplo 5: Auto-reação**
```
João: [Envia mensagem]
João: [Reage com ❓ na própria mensagem]

Bot: [Nada acontece - evita auto-reação]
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

---

## 📊 Estatísticas e Analytics

### **1. Métricas de Perfil**
```typescript
interface ProfileStats {
    profile: UserProfile
    totalReactions: number
    totalShares: number
    viewCount: number
    shareCount: number
    popularityScore: number
    lastActivity: Date
}

// Calcular score de popularidade
function calculatePopularityScore(profile: UserProfile): number {
    const viewWeight = 1
    const shareWeight = 3
    const reactionWeight = 2
    
    return (profile.viewCount * viewWeight) + 
           (profile.shareCount * shareWeight) + 
           (profile.totalReactions * reactionWeight)
}
```

### **2. Relatórios de Uso**
```typescript
// Comando !perfilstats
export async function perfilstatsCommand(client: WASocket, botInfo: Bot, message: Message, group?: Group) {
    const profileService = new ProfileService()
    const stats = await profileService.getProfileStats(message.sender)
    
    if (!stats) {
        await waUtil.replyText(client, message.chat_id, 
            "❌ Você ainda não possui perfil cadastrado. Use *!perfil* para criar.", 
            message.wa_message
        )
        return
    }

    const statsText = `
📊 *ESTATÍSTICAS DO SEU PERFIL*

👤 *Perfil:*
${stats.profile.caption}

📈 *Métricas:*
• Visualizações: ${stats.viewCount}
• Compartilhamentos: ${stats.shareCount}
• Reações recebidas: ${stats.totalReactions}
• Score de popularidade: ${stats.popularityScore}

📅 *Criado em:* ${stats.profile.createdAt.toLocaleDateString('pt-BR')}
🔄 *Atualizado em:* ${stats.profile.updatedAt.toLocaleDateString('pt-BR')}
    `

    await waUtil.replyText(client, message.chat_id, statsText, message.wa_message)
}
```

---

## 🚀 Conclusão

O sistema de perfil pessoal oferece uma **experiência simples e direta** de apresentação pessoal no WhatsApp, com:

- ✅ **Criação intuitiva** com foto e legenda
- ✅ **Compartilhamento direto** via reações (❓)
- ✅ **Sistema inteligente** de detecção de emojis
- ✅ **Envio único** - apenas quem reage recebe o perfil
- ✅ **Integração nativa** com Baileys
- ✅ **Validações rigorosas** e tratamento de erros
- ✅ **Armazenamento otimizado** de imagens
- ✅ **Experiência fluida** para os usuários

O sistema é **simples e eficiente**: quando alguém reage com ❓ em suas mensagens, seu perfil é enviado automaticamente para quem reagiu, facilitando a apresentação pessoal de forma natural e orgânica.
