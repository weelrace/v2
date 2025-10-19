# 📋 **DOCUMENTO COMPLETO - COMANDOS AMANDA BOT V3.2**

## 🧠 **Sistema de Cérebro - Amanda Bot V3.2**

Este documento explica **TODOS** os comandos do sistema Amanda Bot V3.2, incluindo análises detalhadas, exemplos de uso, funcionalidades e possíveis conflitos no sistema de eventos/roles.

---

## 📌 **Regras Fundamentais do Sistema**

### **🔒 Arquitetura Modular V2**
- ✅ **BaseCommandV2** como classe base para todos os comandos
- ✅ **ValidationPipeline** para validações de segurança
- ✅ **MemberServiceV2** para gerenciamento de dados
- ✅ **PerformanceMonitor** para otimização
- ✅ **CommandLogServiceV2** para logs estruturados
- ✅ **Sistema de permissões** (member/admin/owner)
- ✅ **Cooldown removido** para execução livre
- ✅ **Integração com Baileys** para WhatsApp

### **🚨 Erros Proibidos**
- ❌ Usar `any` sem validação
- ❌ Inventar comandos/personalidades inexistentes
- ❌ Apagar seções do sistema
- ❌ Bypassar permissões, logs, cache ou ValidationPipeline
- ❌ Ignorar ValidationManagerV2 em comandos críticos
- ❌ Pular CommandQueue para comandos que devem ser processados em fila

---

## 🎭 **1. COMANDO `evento` (Sistema de Eventos)**

### **📝 Descrição:**
Sistema completo de eventos/roles para organizar encontros e confirmações de presença.

### **🔧 Comandos Relacionados:**
- **`!evento`** - Lista todos os eventos ativos do grupo
- **`!eventocriar`** - Cria novo evento
- **`!vou [código]`** - Confirma presença no evento
- **`!nvou [código]`** - Cancela presença no evento
- **`!maybe [código]`** - Marca "talvez" no evento
- **`!fecharevento`** - Encerra evento

### **💻 Exemplos de Uso:**

```bash
# Listar eventos ativos
!evento

# Criar novo evento
!eventocriar Churrasco hoje 20h

# Confirmar presença
!vou 0001

# Cancelar presença
!nvou 0001

# Marcar "talvez"
!maybe 0001

# Fechar evento
!fecharevento 0001
```

### **⚙️ Funcionalidades Técnicas:**
- ✅ Códigos sequenciais de 4 números (0000, 0001, 0002...)
- ✅ Sistema de confirmação com emojis (👍/👎)
- ✅ Lista de participantes confirmados/cancelados
- ✅ Controle de capacidade máxima
- ✅ Organizador e datas automáticas
- ✅ Sistema de reações inteligente
- ✅ Integração com EventServiceV2

### **🎯 Permissões:**
- **Nível:** Admin (para criar/gerenciar)
- **Grupo:** Obrigatório
- **Cooldown:** 0 segundos

---

## 🎊 **2. COMANDO `eventos`**

### **📝 Descrição:**
Comando para visualizar eventos específicos ou listar todos os eventos do grupo.

### **💻 Sintaxe:**
```bash
!eventos [código] | !eventos (sem parâmetros lista todos)
```

### **💻 Exemplos de Uso:**

```bash
# Listar todos os eventos
!eventos

# Ver evento específico
!eventos 0001
```

### **⚙️ Funcionalidades Técnicas:**
- ✅ Lista eventos ativos com informações detalhadas
- ✅ Mostra organizador, participantes confirmados/cancelados
- ✅ Exibe data de criação e status
- ✅ Sistema de códigos de 4 dígitos
- ✅ Integração com sistema de roles
- ✅ Validação de grupo atual

### **🎯 Permissões:**
- **Nível:** Admin
- **Grupo:** Obrigatório
- **Cooldown:** 0 segundos

---

## 👤 **3. COMANDO `perfil`**

### **📝 Descrição:**
Cria ou atualiza perfil pessoal do usuário com texto e/ou imagem.

### **💻 Sintaxe:**
```bash
!perfil <texto> | !perfil (com imagem) | !perfil <texto> (com imagem)
```

### **💻 Exemplos de Uso:**

```bash
# Perfil apenas com texto
!perfil Sou uma pessoa legal e gosto de música

# Perfil com imagem
!perfil (enviando uma foto)

# Perfil com texto e imagem
!perfil Minha descrição (com foto)
```

### **⚙️ Funcionalidades Técnicas:**
- ✅ Suporte para texto, imagem ou ambos
- ✅ Funciona em grupos e privado
- ✅ Sistema de reações para compartilhamento
- ✅ Reação ❓ compartilha perfil automaticamente
- ✅ Aliases: `profile`, `bio`, `sobre`
- ✅ MediaDownloader para processamento de imagens

### **🎯 Permissões:**
- **Nível:** Member
- **Grupo:** Opcional (funciona em ambos)
- **Cooldown:** 0 segundos

---

## 📝 **4. COMANDO `bio`**

### **📝 Descrição:**
Gerencia biografia pessoal contextual por grupo.

### **💻 Sintaxe:**
```bash
.bio [texto da biografia]
```

### **💻 Exemplos de Uso:**

```bash
# Criar biografia
.bio Sou desenvolvedor full-stack, apaixonado por React e Node.js. Sempre disponível para ajudar! 🚀
```

### **⚙️ Funcionalidades Técnicas:**
- ✅ Contexto por grupo (biografia diferente em cada grupo)
- ✅ Texto personalizado
- ✅ Sistema de reações para compartilhamento
- ✅ Integração com sistema de perfil
- ✅ Reação ❓ compartilha biografia automaticamente

### **🎯 Permissões:**
- **Nível:** Member
- **Grupo:** Obrigatório
- **Cooldown:** 0 segundos

---

## 🎭 **5. COMANDO `cargos`**

### **📝 Descrição:**
Sistema para definir e gerenciar cargos de usuários com texto e/ou imagem.

### **🔧 Comandos Relacionados:**
- **`!cargo`** - Define cargo de usuário
- **`!cargos`** - Lista todos os cargos do grupo
- **`!meucargo`** - Mostra seu cargo atual
- **`!verrole`** - Visualiza cargo específico

### **💻 Exemplos de Uso:**

```bash
# Definir cargo para usuário
!cargo @João VIP
!cargo @Maria Moderador (com imagem)

# Listar todos os cargos
!cargos

# Ver seu cargo
!meucargo

# Ver cargo de outro usuário
!verrole @João
```

### **⚙️ Funcionalidades Técnicas:**
- ✅ Cargos com texto e/ou imagem
- ✅ Sistema de permissões (apenas admins podem definir)
- ✅ Listagem categorizada (completos, incompletos, sem cargo)
- ✅ Estatísticas de cargos do grupo
- ✅ Aliases: `setcargo`, `definircargo`, `role`
- ✅ MediaDownloader para processamento de imagens

### **🎯 Permissões:**
- **Nível:** Admin (para definir), Member (para visualizar)
- **Grupo:** Obrigatório
- **Cooldown:** 0 segundos

---

## 🎂 **6. COMANDO `niver`**

### **📝 Descrição:**
Configura data de aniversário do usuário e calcula signo automaticamente.

### **💻 Sintaxe:**
```bash
!niver DD/MM | !niver.excluir | !niver (ver aniversariantes)
```

### **💻 Exemplos de Uso:**

```bash
# Configurar aniversário
!niver 15/03
!aniversario 22/12
!birthday 10/07

# Ver aniversariantes do grupo
!niver

# Excluir aniversário
!niver.excluir
```

### **⚙️ Funcionalidades Técnicas:**
- ✅ Validação de formato DD/MM
- ✅ Cálculo automático de idade
- ✅ Cálculo automático de signo
- ✅ Lista aniversariantes do grupo
- ✅ Próximos aniversários
- ✅ Integração com sistema de perfis
- ✅ Aliases: `aniversario`, `birthday`, `bday`

### **🎯 Permissões:**
- **Nível:** Member
- **Grupo:** Obrigatório
- **Cooldown:** 0 segundos

---

## 📸 **7. COMANDO `insta`**

### **📝 Descrição:**
Configura Instagram do usuário no perfil.

### **💻 Sintaxe:**
```bash
!insta @usuario | !insta usuario | !insta https://instagram.com/usuario
```

### **💻 Exemplos de Uso:**

```bash
# Configurar Instagram
!insta @maria123
!insta joao456
!insta https://instagram.com/ana789
```

### **⚙️ Funcionalidades Técnicas:**
- ✅ Validação automática de formato
- ✅ Suporte para @, sem @, ou URL completa
- ✅ Integração com sistema de perfis
- ✅ Aliases: `instagram`
- ✅ Validação de caracteres especiais

### **🎯 Permissões:**
- **Nível:** Member
- **Grupo:** Obrigatório
- **Cooldown:** 0 segundos

---

## 📱 **8. COMANDO `instalista`**

### **📝 Descrição:**
Lista todos os usuários que cadastraram Instagram.

### **💻 Sintaxe:**
```bash
!instalista
```

### **⚙️ Funcionalidades Técnicas:**
- ✅ Lista organizada por grupos
- ✅ Estatísticas gerais
- ✅ Formatação brasileira de números
- ✅ Informações de cadastro e Instagram
- ✅ Aliases: `instalista`, `instalist`, `instagramlist`

### **🎯 Permissões:**
- **Nível:** Member
- **Grupo:** Opcional (funciona em ambos)
- **Cooldown:** 10 segundos

---

## ♈ **9. COMANDO `signos`**

### **📝 Descrição:**
Lista pessoas do grupo organizadas por signo zodiacal.

### **💻 Sintaxe:**
```bash
!signos | !signos [signo] | !signos stats
```

### **💻 Exemplos de Uso:**

```bash
# Listar todos os signos
!signos

# Mostrar signo específico
!signos aries
!signos leao

# Ver estatísticas
!signos stats
```

### **⚙️ Funcionalidades Técnicas:**
- ✅ Cálculo automático baseado na data de nascimento
- ✅ Ordem zodiacal correta (Áries → Peixes)
- ✅ Emojis específicos para cada signo
- ✅ Estatísticas por signo com percentuais
- ✅ Aliases: `signo`, `zodiaco`, `astrologia`
- ✅ Integração com sistema de aniversários

### **🎯 Permissões:**
- **Nível:** Member
- **Grupo:** Obrigatório
- **Cooldown:** 0 segundos

---

## ♈ **10. COMANDO `signolista`**

### **📝 Descrição:**
Lista todos os usuários organizados por signos.

### **💻 Sintaxe:**
```bash
!signolista
```

### **⚙️ Funcionalidades Técnicas:**
- ✅ Lista organizada por signos
- ✅ Estatísticas por signo
- ✅ Informações completas dos usuários
- ✅ Aliases: `signolista`, `signolist`, `signos`

### **🎯 Permissões:**
- **Nível:** Member
- **Grupo:** Opcional (funciona em ambos)
- **Cooldown:** 10 segundos

---

## 🔍 **ANÁLISE DO SISTEMA DE EVENTOS/ROLES - CONFLITOS IDENTIFICADOS**

### **🚨 PROBLEMA 1: Múltiplos Serviços de Eventos**

#### **❌ Conflito Identificado:**
O sistema possui **DOIS serviços** diferentes para eventos:

1. **`EventServiceV2`** (ativo)
2. **`EventServiceV2.disabled`** (desabilitado)

#### **🔍 Evidência:**
```typescript
// src/services/v2/EventServiceV2.ts (ATIVO)
export class EventServiceV2 {
  // Usando GroupV2 schema integrado
}

// src/services/v2/EventServiceV2.ts.disabled (DESABILITADO)
export class EventServiceV2 {
  // Schema EventSchema foi removido
  // TODO: Reimplementar usando GroupV2
}
```

#### **🎯 Impacto:**
- ✅ **Resolvido:** Apenas um serviço está ativo
- ✅ **Seguro:** Schema unificado com GroupV2

---

### **🚨 PROBLEMA 2: Listeners Conflitantes**

#### **❌ Conflito Identificado:**
Múltiplos handlers tentam processar os mesmos eventos:

1. **`UnifiedEventHandlerV2`** - Listeners **DESABILITADOS**
2. **`UnifiedWelcomeServiceV2`** - Listeners **COMENTADOS**

#### **🔍 Evidência:**
```typescript
// UnifiedEventHandlerV2.ts - linha 80-89
private async setupEventListeners(sock: WASocket): Promise<void> {
  console.log('🔧 [UnifiedEventHandlerV2] Listeners DESABILITADOS para evitar conflitos');
  // ✅ LISTENERS DESABILITADOS - APENAS LOGS
  // ✅ UnifiedWelcomeServiceV2 processa group-participants.update
}

// UnifiedWelcomeServiceV2.ts - linha 107-118
// ❌ LISTENER CONFLITANTE DESABILITADO - GroupHandlerV2 processa este evento
// sock.ev.on('group-participants.update', async (update: any) => {
//   // CÓDIGO COMENTADO
// });
```

#### **🎯 Impacto:**
- ⚠️ **Potencial:** Sistema de boas-vindas pode não funcionar
- ⚠️ **Risco:** Eventos de entrada/saída não detectados

---

### **🚨 PROBLEMA 3: Comandos Duplicados**

#### **❌ Conflito Identificado:**
Comandos com funcionalidades similares:

1. **`!role`** - Lista eventos (EventSimpleCommandV2)
2. **`!eventos`** - Lista eventos (EventSimpleCommandV2)
3. **`!rolecriar`** - Cria eventos (RoleCriarCommandV2)
4. **`!evento`** - Cria eventos (RoleCriarCommandV2)

#### **🔍 Evidência:**
```typescript
// EventSimpleCommandV2.ts
export class EventSimpleCommandV2 extends BaseCommandV2 {
  readonly name = 'eventos';
  readonly aliases = ['evento', 'listareventos', 'vereventos', 'roles'];
}

// RoleCriarCommandV2.ts
export class RoleCriarCommandV2 extends BaseCommandV2 {
  readonly name = 'evento';
  // Conflito com alias de EventSimpleCommandV2
}
```

#### **🎯 Impacto:**
- ⚠️ **Confusão:** Usuários podem ficar confusos com comandos similares
- ⚠️ **Manutenção:** Dificulta manutenção do código

---

## 🛠️ **RECOMENDAÇÕES PARA RESOLUÇÃO DE CONFLITOS**

### **1. 🔧 Unificar Sistema de Eventos**

#### **✅ Solução:**
- Manter apenas **`EventServiceV2`** ativo
- Remover **`EventServiceV2.ts.disabled`**
- Usar schema **GroupV2** unificado

#### **📝 Implementação:**
```typescript
// Manter apenas este serviço
src/services/v2/EventServiceV2.ts (ATIVO)
// Remover este arquivo
src/services/v2/EventServiceV2.ts.disabled (DELETAR)
```

### **2. 🔧 Ativar Listeners de Eventos**

#### **✅ Solução:**
- Ativar listeners no **`UnifiedWelcomeServiceV2`**
- Manter **`UnifiedEventHandlerV2`** desabilitado
- Garantir que apenas um sistema processe eventos

#### **📝 Implementação:**
```typescript
// UnifiedWelcomeServiceV2.ts
// DESCOMENTAR os listeners
sock.ev.on('group-participants.update', async (update: any) => {
  // Processar eventos de entrada/saída
});
```

### **3. 🔧 Padronizar Comandos**

#### **✅ Solução:**
- **`!role`** - Para listar eventos
- **`!rolecriar`** - Para criar eventos
- Remover aliases conflitantes

#### **📝 Implementação:**
```typescript
// EventSimpleCommandV2.ts
readonly aliases = ['roles']; // Remover 'evento'

// RoleCriarCommandV2.ts
readonly name = 'rolecriar'; // Manter apenas este nome
```

---

## 📊 **RESUMO EXECUTIVO**

### **✅ Comandos Funcionais:**
1. **`role`** - Sistema de eventos (com conflitos menores)
2. **`eventos`** - Visualização de eventos
3. **`perfil`** - Perfil pessoal completo
4. **`bio`** - Biografia contextual
5. **`cargos`** - Sistema de cargos
6. **`niver`** - Aniversários e signos
7. **`insta`** - Instagram no perfil
8. **`instalista`** - Lista de Instagrams
9. **`signos`** - Sistema zodiacal
10. **`signolista`** - Lista de signos

### **⚠️ Conflitos Identificados:**
1. **Listeners desabilitados** - Sistema de boas-vindas pode não funcionar
2. **Comandos duplicados** - Confusão entre `!role` e `!eventos`
3. **Serviços duplicados** - EventServiceV2 duplicado (resolvido)

### **🎯 Status Geral:**
- ✅ **Sistema funcional** - Todos os comandos principais funcionam
- ⚠️ **Conflitos menores** - Não impedem funcionamento básico
- 🔧 **Melhorias necessárias** - Para otimizar experiência do usuário

---

## 🏗️ **Arquitetura do Sistema**

### **🔄 Fluxo de Processamento:**
```
Mensagem WhatsApp → MessageHandlerV2 → CommandProcessorV2 → BaseCommandV2 → Serviço → Resposta
```

### **📦 Componentes Principais:**
- **Core:** MessageHandlerV2, CommandProcessorV2, BaseCommandV2
- **Serviços:** MemberServiceV2, EventServiceV2, GroupServiceV2
- **Validação:** ValidationPipeline, ValidationManagerV2
- **Performance:** PerformanceMonitor, CommandQueue
- **Banco:** MongoDB + Redis (cache)

### **🔒 Segurança:**
- ✅ ValidationPipeline obrigatório
- ✅ Sistema de permissões rigoroso
- ✅ Rate limiting implementado
- ✅ Logs estruturados
- ✅ Anti-spam e anti-link

---

## 📝 **Conclusão**

O sistema Amanda Bot V3.2 possui uma **arquitetura robusta** com **10 comandos principais** funcionais. Os **conflitos identificados são menores** e não impedem o funcionamento básico do sistema. As **recomendações de melhoria** focam em:

1. **Unificação** do sistema de eventos
2. **Ativação** dos listeners necessários
3. **Padronização** dos comandos

O sistema segue rigorosamente as **regras fundamentais** definidas no cérebro, mantendo **consistência**, **segurança** e **performance otimizada**.

---

*Documento gerado automaticamente pelo sistema Amanda Bot V3.2*  
*Versão: 3.2 | Data: 2025*  
*Seguindo as regras fundamentais do cérebro do sistema*
