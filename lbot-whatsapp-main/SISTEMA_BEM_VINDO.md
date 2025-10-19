# Sistema de Boas-Vindas (Bem-Vindo) - Bot WhatsApp

## 📋 Índice
1. [Visão Geral](#visão-geral)
2. [Tipos de Boas-Vindas](#tipos-de-boas-vindas)
3. [Comandos de Configuração](#comandos-de-configuração)
4. [Estrutura Técnica](#estrutura-técnica)
5. [Banco de Dados](#banco-de-dados)
6. [Fluxo de Funcionamento](#fluxo-de-funcionamento)
7. [Validações e Permissões](#validações-e-permissões)
8. [Exemplos Práticos](#exemplos-práticos)
9. [Integração com Eventos](#integração-com-eventos)
10. [Casos de Uso](#casos-de-uso)

---

## 🔍 Visão Geral

O sistema de boas-vindas do bot WhatsApp é um **sistema automático de recepção** que envia mensagens personalizadas quando novos usuários interagem com o bot ou entram em grupos. O sistema possui **dois tipos principais** de boas-vindas: **privadas** (para usuários novos) e **de grupo** (para novos membros).

### **Características Principais:**
- ✅ **2 tipos de boas-vindas**: Privadas e de grupo
- ✅ **Mensagens personalizáveis**: Texto customizado para grupos
- ✅ **Ativação/desativação**: Controle total sobre o sistema
- ✅ **Integração automática**: Disparo automático em eventos
- ✅ **Validações inteligentes**: Evita spam e duplicações
- ✅ **Menções personalizadas**: Menciona o usuário automaticamente

---

## 🎯 Tipos de Boas-Vindas

### **1. 🤖 Boas-Vindas Privadas**
**Quando é disparada:**
- Usuário novo interage com o bot pela primeira vez
- Usuário não recebeu boas-vindas anteriormente

**Características:**
- Enviada apenas uma vez por usuário
- Controle via campo `receivedWelcome` no banco
- Mensagem fixa (não personalizável)
- Enviada em mensagens privadas

### **2. 👥 Boas-Vindas de Grupo**
**Quando é disparada:**
- Novo membro entra no grupo
- Sistema de boas-vindas está ativado no grupo
- Usuário não está na lista negra
- Usuário não é detectado como fake

**Características:**
- Mensagem personalizável por grupo
- Ativação/desativação por grupo
- Menciona o novo membro
- Integração com sistema de moderação

---

## 🛠️ Comandos de Configuração

### **`!bemvindo` - Configurar Boas-Vindas de Grupo**
```typescript
// Validações necessárias:
- message.isGroupAdmin = true (admin do grupo)
- Comando executado em grupo
```

**Sintaxe:**
- `!bemvindo` - Ativar/desativar boas-vindas
- `!bemvindo mensagem personalizada` - Ativar com mensagem customizada

**Comportamento:**
- **Primeira execução**: Ativa boas-vindas com mensagem padrão
- **Com mensagem**: Ativa boas-vindas com texto personalizado
- **Se já ativo**: Desativa o sistema de boas-vindas

---

## 🔧 Estrutura Técnica

### **1. Boas-Vindas Privadas**
```typescript
// src/helpers/message.procedures.helper.ts
export async function sendPrivateWelcome(client: WASocket, botInfo: Bot, message: Message){
    const user = await userController.getUser(message.sender)

    // Verificar se usuário já recebeu boas-vindas
    if (user && !user.receivedWelcome){
        const replyText = buildText(botTexts.new_user, botInfo.name, message.pushname)
        await waUtil.sendText(client, message.chat_id, replyText, {expiration: message.expiration})
        await userController.setReceivedWelcome(user.id, true)
    }
}
```

**Mensagem padrão:**
```typescript
// src/helpers/bot.texts.helper.ts
new_user: "🤖 Boas vindas ao {$1}\n\n"+
`👋 Olá {$2}, vi que você é um usuário novo para abrir o menu de comandos digite *{$p}menu*`
```

### **2. Boas-Vindas de Grupo**
```typescript
// src/events/group-participants-updated.event.ts
async function sendWelcome(client: WASocket, group: Group, botInfo: Bot, userId: string){
    if (group.welcome.status) {
        const customMessage = group.welcome.msg ?  group.welcome.msg + "\n\n" : ""
        const welcomeMessage = buildText(botTexts.group_welcome_message, removeWhatsappSuffix(userId), group.name, customMessage)
        await sendTextWithMentions(client, group.id, welcomeMessage, [userId], {expiration: group.expiration})
    }
}
```

**Mensagem padrão:**
```typescript
// src/helpers/bot.texts.helper.ts
group_welcome_message: "👋 Olá, @{$1}\n"+
"Seja bem vindo(a) ao grupo *{$2}*\n\n"+
"{$3}"+
`Digite *{$p}menu* para ver os comandos.`
```

### **3. Comando de Configuração**
```typescript
// src/commands/group.functions.commands.ts
export async function bemvindoCommand(client: WASocket, botInfo: Bot, message: Message, group: Group){
    const groupController = new GroupController()

    // VALIDAÇÃO: Apenas admins do grupo
    if (!message.isGroupAdmin) {
        throw new Error(botTexts.permission.admin_group_only)
    }
    
    // Alternar status e definir mensagem
    const replyText = group.welcome.status ? groupCommands.bemvindo.msgs.reply_off : groupCommands.bemvindo.msgs.reply_on
    await groupController.setWelcome(group.id, !group.welcome.status, message.text_command || undefined)
    await waUtil.replyText(client, group.id, replyText, message.wa_message, {expiration: message.expiration})
}
```

---

## 🗄️ Banco de Dados

### **Tabela: groups.db**
```typescript
interface Group {
    id: string                   // ID do grupo
    name: string                 // Nome do grupo
    // ... outros campos ...
    welcome: {                   // ← Sistema de boas-vindas
        status: boolean          // ← Se está ativado
        msg: string             // ← Mensagem personalizada
    }
    // ... outros campos ...
}
```

### **Tabela: users.db**
```typescript
interface User {
    id: string                   // ID do usuário
    name?: string | null         // Nome do usuário
    // ... outros campos ...
    receivedWelcome: boolean     // ← Se recebeu boas-vindas privadas
    // ... outros campos ...
}
```

### **Exemplo de Registro de Grupo:**
```json
{
    "id": "120363123456789012@g.us",
    "name": "Grupo de Teste",
    "welcome": {
        "status": true,
        "msg": "Bem-vindos ao nosso grupo! Leiam as regras e sejam bem-vindos!"
    }
}
```

### **Exemplo de Registro de Usuário:**
```json
{
    "id": "5521999999999@s.whatsapp.net",
    "name": "João Silva",
    "receivedWelcome": true,
    "admin": false,
    "owner": false
}
```

---

## 🔄 Fluxo de Funcionamento

### **1. Boas-Vindas Privadas**
```typescript
// Fluxo completo:
1. Usuário envia mensagem privada para o bot
2. Sistema verifica se é usuário novo (receivedWelcome = false)
3. Se for novo: Envia mensagem de boas-vindas
4. Sistema marca receivedWelcome = true
5. Usuário não recebe mais boas-vindas privadas
```

### **2. Boas-Vindas de Grupo**
```typescript
// Fluxo completo:
1. Novo membro entra no grupo
2. Sistema detecta evento 'add' via Baileys
3. Sistema verifica se boas-vindas estão ativadas
4. Sistema verifica se usuário não está na lista negra
5. Sistema verifica se usuário não é fake
6. Se tudo OK: Envia mensagem de boas-vindas
7. Sistema registra participante no banco
```

### **3. Configuração de Boas-Vindas**
```typescript
// Fluxo do comando !bemvindo:
1. Admin executa !bemvindo [mensagem]
2. Sistema valida permissões
3. Sistema alterna status (true/false)
4. Se houver mensagem: Salva texto personalizado
5. Sistema confirma alteração
```

---

## 🔐 Validações e Permissões

### **1. Boas-Vindas Privadas**
```typescript
// Validações automáticas:
- Usuário deve existir no banco
- receivedWelcome deve ser false
- Mensagem deve ser privada (não grupo)
- Bot deve estar funcionando
```

### **2. Boas-Vindas de Grupo**
```typescript
// Validações automáticas:
- group.welcome.status deve ser true
- Usuário não deve estar na lista negra
- Usuário não deve ser detectado como fake
- Bot deve ser admin do grupo (para menções)
- Evento deve ser 'add' (entrada no grupo)
```

### **3. Comando de Configuração**
```typescript
// Validações do comando !bemvindo:
- message.isGroupAdmin = true (admin do grupo)
- Comando deve ser executado em grupo
- Bot deve estar funcionando
```

---

## 📝 Exemplos Práticos

### **Exemplo 1: Boas-Vindas Privada**
```
Usuário novo: Olá bot!
Bot: 🤖 Boas vindas ao LBOT

👋 Olá João, vi que você é um usuário novo para abrir o menu de comandos digite *!menu*
```

### **Exemplo 2: Ativar Boas-Vindas de Grupo**
```
Admin: !bemvindo
Bot: ✅ O recurso de *BOAS VINDAS* foi ativado com sucesso.

[Novos membros receberão boas-vindas automáticas]
```

### **Exemplo 3: Ativar com Mensagem Personalizada**
```
Admin: !bemvindo Bem-vindos ao grupo! Leiam as regras e divirtam-se!
Bot: ✅ O recurso de *BOAS VINDAS* foi ativado com sucesso.

[Novos membros receberão a mensagem personalizada]
```

### **Exemplo 4: Desativar Boas-Vindas**
```
Admin: !bemvindo
Bot: ✅ O recurso de *BOAS VINDAS* foi desativado com sucesso.

[Novos membros não receberão mais boas-vindas]
```

### **Exemplo 5: Boas-Vindas de Grupo (Padrão)**
```
Novo membro entra no grupo
Bot: 👋 Olá, @João
Seja bem vindo(a) ao grupo *Grupo de Teste*

Digite *!menu* para ver os comandos.
```

### **Exemplo 6: Boas-Vindas de Grupo (Personalizada)**
```
Novo membro entra no grupo
Bot: 👋 Olá, @Maria
Seja bem vindo(a) ao grupo *Grupo de Teste*

Bem-vindos ao grupo! Leiam as regras e divirtam-se!

Digite *!menu* para ver os comandos.
```

### **Exemplo 7: Erro - Sem Permissão**
```
Membro: !bemvindo
Bot: Apenas *administradores do grupo* podem usar este comando.
```

---

## 🔌 Integração com Eventos

### **1. Evento de Participantes Atualizados**
```typescript
// src/events/group-participants-updated.event.ts
export async function groupParticipantsUpdated (client: WASocket, event: {id: string, author: string, participants: string[], action: ParticipantAction}, botInfo: Bot){
    // ... validações ...
    
    if (event.action === 'add') {
        // Verificar se participante já existe
        const isParticipant = await groupController.isParticipant(group.id, event.participants[0])
        if (isParticipant) return

        // Verificar lista negra e anti-fake
        if (await isParticipantBlacklisted(client, botInfo, group, event.participants[0])) return
        else if (await isParticipantFake(client, botInfo, group, event.participants[0])) return
        
        // Enviar boas-vindas
        await sendWelcome(client, group, botInfo, event.participants[0])
        await groupController.addParticipant(group.id, event.participants[0])
    }
}
```

### **2. Processamento de Mensagens Privadas**
```typescript
// src/helpers/message.handler.helper.ts
export async function handlePrivateMessage(client: WASocket, botInfo: Bot, message: Message){
    // ... outras validações ...
    
    // Enviar boas-vindas se necessário
    await procs.sendPrivateWelcome(client, botInfo, message)
    
    // ... resto do processamento ...
}
```

### **3. Integração com Sistema de Moderação**
```typescript
// Verificações antes de enviar boas-vindas:
- Lista negra: Usuário não deve estar banido
- Anti-fake: Usuário não deve ser detectado como fake
- Permissões: Bot deve ser admin para menções
- Status: Sistema deve estar ativado
```

---

## 🎯 Casos de Uso

### **1. Onboarding de Novos Usuários**
```
Cenário: Usuário novo interage com o bot
Resultado: Recebe boas-vindas privadas com instruções
Benefício: Orienta sobre como usar o bot
```

### **2. Recepção em Grupos**
```
Cenário: Novo membro entra no grupo
Resultado: Recebe boas-vindas personalizadas
Benefício: Integração imediata e orientação
```

### **3. Comunicação de Regras**
```
Cenário: Admin configura mensagem personalizada
Resultado: Novos membros recebem regras automaticamente
Benefício: Reduz trabalho manual de moderação
```

### **4. Marketing e Apresentação**
```
Cenário: Grupo com propósito específico
Resultado: Mensagem personalizada apresenta o grupo
Benefício: Melhora engajamento e retenção
```

### **5. Controle de Acesso**
```
Cenário: Usuário na lista negra tenta entrar
Resultado: Não recebe boas-vindas, é banido
Benefício: Proteção automática do grupo
```

---

## 📊 Resumo do Sistema

| Aspecto | Boas-Vindas Privadas | Boas-Vindas de Grupo |
|---------|---------------------|---------------------|
| **Disparo** | Primeira interação | Entrada no grupo |
| **Personalização** | Não | Sim |
| **Controle** | Automático | Manual (admin) |
| **Frequência** | Uma vez por usuário | Toda entrada no grupo |
| **Validações** | receivedWelcome | Lista negra, anti-fake |
| **Banco de Dados** | users.db | groups.db |

### **Características Técnicas:**
- ✅ **Eventos automáticos**: Integração com Baileys
- ✅ **Validações inteligentes**: Evita spam e duplicações
- ✅ **Mensagens personalizáveis**: Texto customizado por grupo
- ✅ **Menções automáticas**: Menciona usuário automaticamente
- ✅ **Integração com moderação**: Lista negra e anti-fake
- ✅ **Controle granular**: Ativação/desativação por grupo
- ✅ **Persistência**: Configurações salvas no banco de dados

---

## 🚀 Conclusão

O sistema de boas-vindas do bot WhatsApp é uma **ferramenta essencial de onboarding** que melhora significativamente a experiência dos usuários. Com **dois tipos distintos** (privadas e de grupo), **personalização completa** e **integração automática** com eventos do WhatsApp, o sistema oferece uma solução completa para recepção de novos usuários.

O sistema é **inteligente**, **configurável** e **altamente integrado** com outros sistemas de moderação, proporcionando aos administradores as ferramentas necessárias para criar uma experiência de boas-vindas profissional e eficaz.
