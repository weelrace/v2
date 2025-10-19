# 👤 Guia Completo do Sistema de Perfil - Bot WhatsApp

## 📋 Índice
1. [Visão Geral](#visão-geral)
2. [Tipos de Perfil](#tipos-de-perfil)
3. [Comandos de Perfil](#comandos-de-perfil)
4. [Sistema de Dados do Usuário](#sistema-de-dados-do-usuário)
5. [Comandos de Informações Pessoais](#comandos-de-informações-pessoais)
6. [Estrutura do Banco de Dados](#estrutura-do-banco-de-dados)
7. [Implementação Técnica](#implementação-técnica)
8. [Exemplos Práticos](#exemplos-práticos)
9. [Validações e Permissões](#validações-e-permissões)

---

## 🔍 Visão Geral

O bot possui um **sistema completo de perfil** que permite aos usuários gerenciar suas informações pessoais, dados estatísticos e apresentação em grupos do WhatsApp. O sistema é **contextual e inteligente**, oferecendo diferentes tipos de perfil para diferentes necessidades.

### **Características Principais:**
- ✅ **Dados estatísticos** - Comandos usados, tipo de usuário, etc.
- ✅ **Informações pessoais** - Nome, biografia, aniversário
- ✅ **Perfil com foto** - Sistema de apresentação visual
- ✅ **Contexto por grupo** - Dados específicos para cada grupo
- ✅ **Sistema de reações** - Compartilhamento automático
- ✅ **Validações rigorosas** - Controle de permissões
- ✅ **Banco de dados integrado** - Armazenamento persistente

---

## 🎯 Tipos de Perfil

### **1. 📊 Perfil de Dados Estatísticos**
**Comando:** `.meusdados` / `.dados`
**Função:** Mostra estatísticas de uso do bot
**Contexto:** Global (mesmo em todos os grupos)

### **2. 👤 Perfil Pessoal com Foto**
**Comando:** `!perfil`
**Função:** Cria perfil visual com foto e legenda
**Contexto:** Global (mesmo em todos os grupos)

### **3. 📝 Perfil de Informações Pessoais**
**Comando:** `.bio` / `.niver`
**Função:** Gerencia biografia e aniversário
**Contexto:** Por grupo (diferente em cada grupo)

### **4. 📈 Perfil de Grupo**
**Comando:** `.membro`
**Função:** Mostra dados específicos do usuário no grupo
**Contexto:** Específico do grupo

---

## 🛠️ Comandos de Perfil

### **1. Comando .meusdados - Dados Estatísticos**

**Funcionalidade:** Mostra dados estatísticos globais do usuário no bot.

**Uso:**
```
.meusdados
```

**Informações Exibidas:**
- ✅ **Tipo de usuário** (Owner, Admin, User)
- ✅ **Nome** registrado no bot
- ✅ **Comandos usados** (total)
- ✅ **Status** de boas-vindas

**Exemplo:**
```
Usuário: .meusdados

Bot: 📊 *Seus dados de uso*

*Tipo de usuário*: Owner
*Nome*: João Silva
*Comandos usados*: 1,247 comandos
```

### **2. Comando !perfil - Perfil com Foto**

**Funcionalidade:** Cria perfil visual com foto e legenda personalizada.

**Uso:**
```
!perfil [texto de apresentação]
[Enviar foto junto com o comando]
```

**Características:**
- ✅ **Foto obrigatória** - Deve enviar imagem
- ✅ **Legenda personalizada** - Texto de apresentação
- ✅ **Reação automática** - Bot reage com ✅ ao salvar
- ✅ **Compartilhamento inteligente** - Reação ❓ compartilha perfil

**Exemplo:**
```
Usuário: !perfil Sou João, desenvolvedor de 25 anos, apaixonado por tecnologia! 🎵💻
[Envia foto junto]

Bot: ✅ Perfil salvo com sucesso! Agora quando alguém reagir com ❓ em suas mensagens, seu perfil será enviado para quem reagiu.
```

### **3. Comando .bio - Biografia Personalizada**

**Funcionalidade:** Gerencia biografia pessoal (contextual por grupo).

**Uso:**
```
.bio [texto da biografia]
```

**Características:**
- ✅ **Contexto por grupo** - Biografia diferente em cada grupo
- ✅ **Texto personalizado** - Qualquer conteúdo
- ✅ **Sistema de reações** - Compartilhamento automático

**Exemplo:**
```
Usuário: .bio Sou desenvolvedor full-stack, apaixonado por React e Node.js. Sempre disponível para ajudar! 🚀

Bot: ✅ Biografia atualizada com sucesso!
```

### **4. Comando .niver - Data de Aniversário**

**Funcionalidade:** Define data de aniversário no formato DD/MM.

**Uso:**
```
.niver DD/MM
```

**Características:**
- ✅ **Formato específico** - DD/MM (ex: 15/08)
- ✅ **Contexto por grupo** - Aniversário diferente em cada grupo
- ✅ **Validação de formato** - Apenas datas válidas

**Exemplo:**
```
Usuário: .niver 15/08

Bot: ✅ Aniversário salvo: 15/08
```

### **5. Comando .membro - Perfil de Grupo**

**Funcionalidade:** Mostra dados específicos do usuário no grupo atual.

**Uso:**
```
.membro @usuário
.membro [responder mensagem]
```

**Permissões:** Apenas admins do grupo

**Informações Exibidas:**
- ✅ **Nome** do usuário
- ✅ **Número** de telefone
- ✅ **Advertências** recebidas
- ✅ **Data de entrada** no grupo
- ✅ **Estatísticas** de mensagens por tipo
- ✅ **Comandos usados** no grupo

**Exemplo:**
```
Admin: .membro @joao

Bot: 👤 *DADOS DO MEMBRO*

*Nome*: João Silva
*Número*: 5521999999999
*Advertências*: 2
*Entrou no grupo*: 15/12/2024
*Comandos usados*: 45
*Mensagens*: 1,247
  ├ Texto: 890
  ├ Imagem: 234
  ├ Vídeo: 89
  ├ Sticker: 123
  ├ Áudio: 45
  └ Outros: 76
```

---

## 📊 Sistema de Dados do Usuário

### **1. Estrutura de Dados Globais**

```typescript
interface User {
    id: string                    // ID do usuário (número@s.whatsapp.net)
    name?: string | null          // Nome do usuário
    commands: number              // Total de comandos usados
    receivedWelcome: boolean      // Se recebeu boas-vindas
    owner: boolean                // Se é dono do bot
    admin: boolean                // Se é admin do bot
    command_rate: UserCommandRate // Controle de rate limiting
}

interface UserCommandRate {
    limited: boolean              // Se está limitado
    expire_limited: number        // Timestamp de expiração do limite
    cmds: number                  // Comandos usados no período
    expire_cmds: number          // Timestamp de expiração dos comandos
}
```

### **2. Dados por Grupo**

```typescript
interface Participant {
    id: string                    // ID do participante
    group_id: string             // ID do grupo
    user_id: string              // ID do usuário
    name?: string                // Nome no grupo
    bio?: string                 // Biografia no grupo
    birthday?: string            // Aniversário (DD/MM)
    warnings: number             // Advertências recebidas
    registered_since: string     // Data de entrada
    commands: number             // Comandos no grupo
    msgs: number                 // Total de mensagens
    text: number                 // Mensagens de texto
    image: number                // Mensagens de imagem
    video: number                // Mensagens de vídeo
    sticker: number              // Mensagens de sticker
    audio: number                // Mensagens de áudio
    other: number                // Outros tipos de mensagem
}
```

### **3. Sistema de Perfil Visual**

```typescript
interface UserProfile {
    userId: string               // ID do usuário
    bio: string                  // Biografia
    photoBuffer?: Buffer         // Foto em buffer
    createdAt: Date             // Data de criação
    updatedAt: Date             // Data de atualização
    isActive: boolean           // Se está ativo
    viewCount: number           // Visualizações
    shareCount: number          // Compartilhamentos
}
```

---

## 🔧 Implementação Técnica

### **1. Serviço de Usuário**

```typescript
// src/services/user.service.ts
export class UserService {
    private defaultUser: User = {
        id: '',
        name: '',
        commands: 0,
        receivedWelcome: false,
        owner: false,
        admin: false,
        command_rate: {
            limited: false,
            expire_limited: 0,
            cmds: 1,
            expire_cmds: Math.round(moment.now()/1000) + 60
        }
    }

    // Registrar usuário
    public async registerUser(userId: string, name?: string|null){
        const user = await this.getUser(userId)
        if (user || !userId.endsWith('@s.whatsapp.net')) return 
    
        const userData: User = {
            ...this.defaultUser,
            id: userId,
            name
        }

        await db.insertAsync(userData)
    }

    // Obter dados do usuário
    public async getUser(userId: string){
        const user = await db.findOneAsync({id: userId}) as User | null
        return user
    }

    // Incrementar contador de comandos
    public async increaseUserCommandsCount(userId: string){
        await db.updateAsync({id: userId}, {$inc: {commands: 1}})
    }

    // Definir nome do usuário
    public async setName(userId: string, name: string){
        await db.updateAsync({id: userId}, {$set:{name}})
    }

    // Marcar boas-vindas como recebidas
    public async setReceivedWelcome(userId: string, status = true){
        await db.updateAsync({id: userId}, {$set: {receivedWelcome: status}})
    }
}
```

### **2. Comando de Dados Pessoais**

```typescript
// src/commands/info.functions.commands.ts
export async function meusdadosCommand(client: WASocket, botInfo: Bot, message: Message, group?: Group){
    const userData = await new UserController().getUser(message.sender)

    if (!userData) {
        throw new Error(infoCommands.meusdados.msgs.error_not_found)
    }

    const userName = userData.name || '---'
    const userType = userData.owner ? botTexts.user_types.owner : 
                    (userData.admin ? botTexts.user_types.admin : botTexts.user_types.user)
    
    let replyText = buildText(infoCommands.meusdados.msgs.reply, userType, userName, userData.commands)

    await waUtil.replyText(client, message.chat_id, replyText, message.wa_message, {
        expiration: message.expiration
    })
}
```

### **3. Sistema de Perfil com Foto**

```typescript
// Processamento do comando !perfil
export async function perfilCommand(client: WASocket, botInfo: Bot, message: Message, group?: Group){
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
            "❌ Erro ao criar perfil. Tente novamente.", 
            message.wa_message
        )
    }
}
```

### **4. Sistema de Reações para Perfil**

```typescript
// Processamento de reações para compartilhar perfil
export async function handleMessageReaction(client: WASocket, reaction: any){
    const { key, reaction: reactionData } = reaction
    
    // Verificar se é reação de perfil (❓)
    if (reactionData.text !== '❓') return

    // Evitar auto-reação
    if (reactionData.sender === key.participant) return

    // Buscar perfil do dono da mensagem
    const ownerProfile = await profileService.getUserProfile(key.participant)
    
    if (ownerProfile) {
        // Enviar perfil apenas para quem reagiu
        const profileText = `👤 *Perfil de ${ownerProfile.userId.split('@')[0]}*\n\n${ownerProfile.bio}`
        
        await client.sendMessage(reactionData.sender, {
            image: ownerProfile.photoBuffer,
            caption: profileText
        })
    }
}
```

---

## 📝 Exemplos Práticos

### **Exemplo 1: Visualizar Dados Pessoais**

```
Usuário: .meusdados

Bot: 📊 *Seus dados de uso*

*Tipo de usuário*: Owner
*Nome*: João Silva
*Comandos usados*: 1,247 comandos
```

### **Exemplo 2: Criar Perfil com Foto**

```
Usuário: !perfil Sou João, desenvolvedor de 25 anos, apaixonado por tecnologia e música! 🎵💻
[Envia foto junto]

Bot: ✅ Perfil salvo com sucesso! Agora quando alguém reagir com ❓ em suas mensagens, seu perfil será enviado para quem reagiu.
```

### **Exemplo 3: Definir Biografia**

```
Usuário: .bio Sou desenvolvedor full-stack, especializado em React e Node.js. Sempre disponível para ajudar com dúvidas de programação! 🚀

Bot: ✅ Biografia atualizada com sucesso!
```

### **Exemplo 4: Definir Aniversário**

```
Usuário: .niver 15/08

Bot: ✅ Aniversário salvo: 15/08
```

### **Exemplo 5: Compartilhar Perfil via Reação**

```
Usuário A: Olá pessoal, como estão?
Usuário B: [Reage com ❓ na mensagem do Usuário A]

Bot: [Envia perfil do Usuário A apenas para o Usuário B]
👤 *Perfil de 5521999999999*

Sou João, desenvolvedor de 25 anos, apaixonado por tecnologia e música! 🎵💻
[Foto do perfil]
```

### **Exemplo 6: Ver Dados de Membro (Admin)**

```
Admin: .membro @joao

Bot: 👤 *DADOS DO MEMBRO*

*Nome*: João Silva
*Número*: 5521999999999
*Advertências*: 2
*Entrou no grupo*: 15/12/2024
*Comandos usados*: 45
*Mensagens*: 1,247
  ├ Texto: 890
  ├ Imagem: 234
  ├ Vídeo: 89
  ├ Sticker: 123
  ├ Áudio: 45
  └ Outros: 76
```

### **Exemplo 7: Erro - Sem Foto**

```
Usuário: !perfil Sou João
[Envia apenas texto, sem foto]

Bot: ❌ Para criar um perfil, envie uma foto com a legenda *!perfil* e seu texto de apresentação.
```

### **Exemplo 8: Erro - Sem Legenda**

```
Usuário: !perfil
[Envia foto sem legenda]

Bot: ❌ Adicione uma legenda à foto com sua apresentação pessoal.
```

### **Exemplo 9: Erro - Formato de Data Inválido**

```
Usuário: .niver 32/13

Bot: ❌ Formato de data inválido. Use DD/MM (ex: 15/08)
```

### **Exemplo 10: Erro - Sem Permissão**

```
Membro: .membro @admin

Bot: Apenas *administradores do grupo* podem usar este comando.
```

---

## 🔐 Validações e Permissões

### **1. Validações de Dados**

```typescript
// Validações para perfil com foto
- Deve ter foto obrigatoriamente
- Deve ter legenda com texto
- Texto não pode estar vazio após remover !perfil
- Foto deve ser válida e baixável

// Validações para aniversário
- Formato deve ser DD/MM
- Dia deve estar entre 01-31
- Mês deve estar entre 01-12
- Data deve ser válida

// Validações para biografia
- Texto não pode estar vazio
- Máximo de caracteres permitidos
- Caracteres especiais permitidos
```

### **2. Permissões por Comando**

```typescript
// Comandos públicos (qualquer usuário)
- .meusdados - Dados pessoais
- !perfil - Criar perfil com foto
- .bio - Definir biografia
- .niver - Definir aniversário

// Comandos de admin (apenas admins do grupo)
- .membro - Ver dados de membro específico
```

### **3. Validações de Contexto**

```typescript
// Validações de grupo
- Comando deve ser executado em grupo
- Bot deve estar no grupo
- Usuário deve ser membro do grupo

// Validações de usuário
- Usuário deve estar registrado no banco
- Usuário deve ter permissões adequadas
- Rate limiting deve ser respeitado
```

---

## 🎯 Casos de Uso

### **1. Apresentação Pessoal**
```
Cenário: Usuário novo no grupo quer se apresentar
Solução: Usar !perfil com foto e texto de apresentação
Resultado: Perfil salvo e compartilhável via reações
```

### **2. Verificação de Dados**
```
Cenário: Usuário quer ver suas estatísticas
Solução: Usar .meusdados
Resultado: Dados estatísticos completos
```

### **3. Gestão de Informações**
```
Cenário: Usuário quer definir biografia e aniversário
Solução: Usar .bio e .niver
Resultado: Informações personalizadas por grupo
```

### **4. Moderação de Grupo**
```
Cenário: Admin quer ver dados de membro específico
Solução: Usar .membro @usuário
Resultado: Dados completos do membro no grupo
```

### **5. Compartilhamento Inteligente**
```
Cenário: Alguém quer conhecer outro usuário
Solução: Reagir com ❓ na mensagem do usuário
Resultado: Perfil enviado automaticamente
```

---

## 🚀 Conclusão

O sistema de perfil do bot oferece uma **experiência completa e personalizada** para gerenciamento de informações pessoais:

### **Funcionalidades Principais:**
- ✅ **Dados estatísticos** - Comando `.meusdados`
- ✅ **Perfil visual** - Comando `!perfil` com foto
- ✅ **Biografia personalizada** - Comando `.bio`
- ✅ **Data de aniversário** - Comando `.niver`
- ✅ **Dados de grupo** - Comando `.membro`

### **Características Técnicas:**
- ✅ **Banco de dados integrado** - Armazenamento persistente
- ✅ **Contexto por grupo** - Dados específicos
- ✅ **Sistema de reações** - Compartilhamento automático
- ✅ **Validações rigorosas** - Controle de qualidade
- ✅ **Rate limiting** - Proteção contra spam

### **Vantagens:**
- ✅ **Experiência personalizada** - Cada usuário tem seu perfil
- ✅ **Facilidade de uso** - Comandos simples e intuitivos
- ✅ **Integração nativa** - Funciona perfeitamente com WhatsApp
- ✅ **Flexibilidade** - Diferentes tipos de perfil
- ✅ **Moderação** - Ferramentas para admins

O sistema garante que cada usuário possa **se apresentar adequadamente** e **gerenciar suas informações** de forma organizada e profissional!
