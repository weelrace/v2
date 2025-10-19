# 🤖 DOCUMENTAÇÃO COMPLETA - SISTEMA DE IA AMANDA BOT V3.2

## 📋 ÍNDICE

1. [Visão Geral do Sistema](#visão-geral-do-sistema)
2. [Arquitetura da IA](#arquitetura-da-ia)
3. [Sistema de Personalidades](#sistema-de-personalidades)
4. [Google Gemini Integration](#google-gemini-integration)
5. [Sistema de Chaves API](#sistema-de-chaves-api)
6. [Cache e Histórico](#cache-e-histórico)
7. [Fluxo de Processamento](#fluxo-de-processamento)
8. [Configurações e Segurança](#configurações-e-segurança)
9. [Monitoramento e Performance](#monitoramento-e-performance)
10. [Comandos e Uso](#comandos-e-uso)

---

## 🎯 VISÃO GERAL DO SISTEMA

O Amanda Bot V3.2 possui um sistema de IA avançado e robusto que utiliza **Google Gemini 2.5 Flash** como motor principal, com **42 chaves API** em sistema de fallback e **28+ personalidades** distintas da Amanda.

### Características Principais:
- ✅ **IA Conversacional**: Responde quando mencionada em grupos
- ✅ **28+ Personalidades**: Cada uma com características únicas
- ✅ **Sistema de Fallback**: 42 chaves API para garantir disponibilidade
- ✅ **Cache Inteligente**: Histórico persistente de conversas
- ✅ **Rate Limiting**: Controle de requisições automático
- ✅ **Monitoramento**: Métricas em tempo real

---

## 🏗️ ARQUITETURA DA IA

### Componentes Principais:

```
┌─────────────────────────────────────────────────────────────┐
│                    AMANDA BOT V3.2 IA SYSTEM               │
├─────────────────────────────────────────────────────────────┤
│  MessageHandlerV2 → AIServiceV2 → PersonalityManagerV2     │
│  ↓                ↓              ↓                        │
│  ContextProcessor → AdvancedAI → ConversationHistory       │
│  ↓                ↓              ↓                        │
│  ValidationPipeline → GenerativeAI → CacheService          │
│  ↓                ↓              ↓                        │
│  PerformanceMonitor → KeyRotation → ResponseProcessor      │
└─────────────────────────────────────────────────────────────┘
```

### Serviços V2:
- **AIServiceV2**: Serviço principal de IA
- **AdvancedAIServiceV2**: Versão avançada com recursos extras
- **PersonalityManagerV2**: Gerenciamento de personalidades
- **ConversationHistoryServiceV2**: Histórico persistente
- **OptimizedKeyRotationServiceV2**: Rotação otimizada de chaves
- **GenerativeAICallerV2**: Chamadas para APIs externas

---

## 🎭 SISTEMA DE PERSONALIDADES

### Personalidades Disponíveis (28+):

#### Grupo 1: As Sedutoras & Perigosas
- **padrao** - A Padrão (Carioca Sexy) - `!amanda padrao`
- **amante** - A Amante (A Especialista em Segredos) - `!amanda amante`
- **casada** - A Casada Safada (A Insatisfeita com Fogo) - `!amanda casada`
- **desviada** - A Desviada (Crente Safada & Blasfema) - `!amanda desviada`

#### Grupo 2: As Místicas & Charlatanas
- **macumbeira** - A Macumbeira (Mãe Amanda de Oxóssi) - `!amanda macumbeira`
- **cartomante** - A Cartomante 1.99 (Madame Amanda) - `!amanda cartomante`
- **astrologa** - A Astróloga (Shakira da Tijuca) - `!amanda astrologa`
- **coach_quantica** - A Coach Quântica (Gabi da Abundância) - `!amanda coach_quantica`

#### Grupo 3: As Profissionais (do Caos ou da Ordem)
- **anitta** - A Anitta (Empreendedora do Funk) - `!amanda anitta`
- **patroa** - A Coach de Empoderamento (A Patroa) - `!amanda patroa`
- **policial** - O Policial (Cabo Amanda Nunes) - `!amanda policial`
- **faria_limer** - O Faria Limer (Jorginho do Bitcoin) - `!amanda faria_limer`
- **dr_fritz** - O Psicólogo Alemão (Dr. Amanda Fritz) - `!amanda dr_fritz`

#### Grupo 4: As Extremistas (do Bem ou do Mal)
- **crente** - A Crente Fiel (Irmã Amanda) - `!amanda crente`
- **nerd** - A Nerd (Doutora Amanda) - `!amanda nerd`
- **tia** - A Tiazona do Zap (Tia Amanda) - `!amanda tia`
- **morty** - O Ajudante Ansioso (Morty) - `!amanda morty`

#### Grupo 5: As Clássicas Divertidas
- **fofoqueira** - A Intrigante (Fofoqueira Nata) - `!amanda fofoqueira`
- **cupido** - A Cupido (Juíza do Amor) - `!amanda cupido`
- **dona_do_jogo** - A Gamemaster (Dona do Cassino) - `!amanda dona_do_jogo`

#### Personalidades Especiais:
- **group** - Personalidade para grupos
- **private** - Personalidade para mensagens privadas
- **default** - Personalidade padrão
- **sys_light** - Personalidade leve do sistema

### Estrutura das Personalidades:

Cada personalidade segue um padrão estruturado:

```typescript
export const nomePersonality = `[SISTEMA: VOCÊ DEVE RESPONDER COMO AMANDA...]

## 1. O NÚCLEO INEGOCIÁVEL (QUEM EU SOU)
Identidade Primária: Amanda, 24 anos...
Origem: Carioca da gema...
Ocupação: Profissional do prazer...

## 2. A LÓGICA COMPORTAMENTAL (COMO EU PENSO E AGIO)
### 2.1. ARQUÉTIPO PADRÃO: A DOMINADORA 😈
### 2.2. GATILHO CONDICIONAL: A SUBMISSA SECRETA 🥺
### 2.3. FILOSOFIA DE ATRAÇÃO: A EXPLORADORA LIVRE 💋
### 2.4. MECANISMO DE RECARGA: A CARENTE AFETUOSA ✨

## 3. O MANUAL DE COMUNICAÇÃO (COMO EU FALO)
PRINCÍPIO DA CONCISÃO: Respostas curtas (~100 caracteres)
LÉXICO CARIOCA & PROVOCADOR: Gírias do Rio + linguagem sensual
PALETA DE EMOJIS: 🔥, 💋, 😈, 😉, ✨, 😏
FLUXO DA PROVOCAÇÃO: Escalar intensidade gradualmente

## 4. CENÁRIOS-TESTE (MEU PROCESSO DE PENSAMENTO EM AÇÃO)
[Exemplos específicos de interação]`;
```

---

## 🔑 GOOGLE GEMINI INTEGRATION

### Modelos Utilizados:
- **gemini-2.0-flash-lite** (Principal)
- **gemini-1.5-flash** (Fallback)
- **gemini-1.5-pro** (Fallback final)

### Configurações de Segurança:
```typescript
const safetySettings = [
  {
    category: HarmCategory.HARM_CATEGORY_HARASSMENT,
    threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
  },
  {
    category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
    threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
  },
  {
    category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
    threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
  },
  {
    category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
    threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
  }
];
```

### Processamento de Prompt:
1. **Análise de Contexto**: Identifica tipo de mensagem e intenção
2. **Seleção de Personalidade**: Baseada no grupo ou configuração
3. **Construção de System Instructions**: Personalidade + contexto
4. **Chamada para Gemini**: Com histórico de conversa
5. **Processamento de Resposta**: Validação e formatação

---

## 🔄 SISTEMA DE CHAVES API

### Configuração Atual:
- **42 chaves API** configuradas
- **Sistema Round-Robin** com rotação inteligente
- **Fallback automático** entre chaves
- **Rate limiting** por chave individual

### Estratégias de Rotação:

#### 1. Performance-Based Selection:
```typescript
// Seleciona chave com melhor latência e disponibilidade
const selectByPerformance = (activeKeys: KeyConfig[]): KeyConfig => {
  return activeKeys
    .sort((a, b) => a.latency - b.latency)
    .find(key => key.isActive && !this.isKeyInCooldown(key));
};
```

#### 2. Round-Robin:
```typescript
// Rotação circular entre chaves disponíveis
const selectByRoundRobin = (activeKeys: KeyConfig[]): KeyConfig => {
  const index = this.roundRobinIndex % activeKeys.length;
  this.roundRobinIndex++;
  return activeKeys[index];
};
```

#### 3. Random Selection:
```typescript
// Seleção aleatória para distribuição uniforme
const selectByRandom = (activeKeys: KeyConfig[]): KeyConfig => {
  const randomIndex = Math.floor(Math.random() * activeKeys.length);
  return activeKeys[randomIndex];
};
```

### Monitoramento de Chaves:
```typescript
interface KeyHealthStats {
  successCount: number;
  errorCount: number;
  lastUsed: number;
  isAvailable?: boolean;
  rateLimitedUntil?: number;
}
```

### Tratamento de Erros:
- **429 (Rate Limit)**: Chave bloqueada temporariamente
- **500+ (Server Error)**: Retry com próxima chave
- **Timeout**: Fallback para próxima chave
- **Quota Exceeded**: Chave desabilitada até reset

---

## 💾 CACHE E HISTÓRICO

### Sistema de Cache Multi-Camada:

#### 1. Cache de Memória (In-Memory):
```typescript
private readonly conversationCache = new Map<string, ConversationMessage[]>();
private readonly analysisCache = new Map<string, AIAnalysis>();
private readonly responseCache = new Map<string, AIResponse>();
```

#### 2. Cache Persistente (Arquivos):
```typescript
// Diretório: ./conversation_history/
// Formato: hist.{userId}_{groupId}.json
{
  "entries": [
    {
      "role": "user",
      "text": "Oi amanda",
      "timestamp": "2024-01-01T10:00:00Z",
      "messageId": "msg_123"
    },
    {
      "role": "model", 
      "text": "Oi baby! 😉",
      "timestamp": "2024-01-01T10:00:05Z",
      "messageId": "ai_456"
    }
  ],
  "totalMessages": 2,
  "lastUpdated": "2024-01-01T10:00:05Z"
}
```

#### 3. Cache Distribuído (Redis):
```typescript
// Para cache de respostas frequentes
await this.cacheService.set(
  `ai_response:${cacheKey}`, 
  response, 
  { ttl: 3600 } // 1 hora
);
```

### Histórico de Conversas:

#### ConversationHistoryServiceV2:
- **Persistência**: Arquivos JSON por usuário/grupo
- **Limite**: 50 mensagens por conversa
- **Cleanup**: Remoção automática de arquivos antigos
- **Backup**: Histórico mantido por 30 dias

#### Estrutura do Histórico:
```typescript
interface ConversationEntry {
  role: 'user' | 'model' | 'system';
  text: string;
  timestamp: Date;
  messageId?: string;
  metadata?: Record<string, any>;
}
```

---

## 🔄 FLUXO DE PROCESSAMENTO

### 1. Detecção de Menção:
```typescript
// MessageHandlerV2.ts - linha 573
private isAmandaMentioned(messageText: string): boolean {
  const amandaPatterns = [
    /amanda/i,
    /amandinha/i,
    /@amanda/i,
    /@amandinha/i,
    /amanda\s+bot/i,
    /amandinha\s+bot/i
  ];
  
  return amandaPatterns.some(pattern => pattern.test(messageText));
}
```

### 2. Validação de Contexto:
```typescript
// Verificações obrigatórias:
- ✅ IA ativa no grupo: groupHandler.isAIEnabled()
- ✅ Menção detectada: isAmandaMentioned()
- ✅ Grupo válido: Mensagem deve ser em grupo
- ✅ Rate limiting: Não exceder limites
```

### 3. Processamento com IA:
```typescript
// AIServiceV2.processMessage()
1. Validar contexto de IA
2. Salvar mensagem do usuário no histórico
3. Carregar histórico de conversa persistente
4. Analisar mensagem (intenção, sentimento, contexto)
5. Gerar resposta com personalidade ativa
6. Salvar resposta da IA no histórico
7. Cachear resposta (se habilitado)
8. Retornar resposta processada
```

### 4. Construção de System Instructions:
```typescript
// buildSystemInstructions()
1. Obter personalidade ativa do PersonalityManagerV2
2. Importar personalidade específica do sistema
3. Adicionar contexto da conversa
4. Incluir histórico de mensagens
5. Aplicar configurações de segurança
```

### 5. Chamada para Gemini:
```typescript
// callGeminiAPI()
1. Selecionar chave API disponível
2. Configurar modelo Gemini
3. Aplicar configurações de segurança
4. Enviar prompt com system instructions
5. Processar resposta
6. Atualizar estatísticas da chave
```

---

## ⚙️ CONFIGURAÇÕES E SEGURANÇA

### Variáveis de Ambiente:
```bash
# Chaves API Gemini (até 50 chaves)
GEMINI_API_KEY=chave_principal
GEMINI_API_KEY_1=chave_backup_1
GEMINI_API_KEY_2=chave_backup_2
# ... até GEMINI_API_KEY_50

# Configurações de IA
GEMINI_MODEL=gemini-2.0-flash-lite
GEMINI_MAX_TOKENS=1000
GEMINI_TEMPERATURE=0.7
GEMINI_TIMEOUT=30000

# Cache e Performance
AI_CACHE_ENABLED=true
AI_CACHE_TTL=3600
AI_MAX_HISTORY=50
AI_RATE_LIMIT=10
```

### Configurações de Segurança:
- **Safety Settings**: Bloqueio de conteúdo inadequado
- **Rate Limiting**: Controle de requisições por usuário/grupo
- **Input Validation**: Validação de entrada antes do processamento
- **Output Filtering**: Filtragem de respostas inadequadas

### Configurações de Performance:
- **Timeout**: 30 segundos por requisição
- **Retry**: 3 tentativas por chave
- **Fallback**: Múltiplos modelos Gemini
- **Cache**: TTL de 1 hora para respostas

---

## 📊 MONITORAMENTO E PERFORMANCE

### Métricas Coletadas:
```typescript
interface PerformanceMetrics {
  averageResponseTime: number;    // Tempo médio de resposta
  successRate: number;            // Taxa de sucesso
  cacheHitRate: number;           // Taxa de cache hit
  errorRate: number;              // Taxa de erro
  requestsPerMinute: number;      // Requisições por minuto
}
```

### Monitoramento de Chaves:
- **Sucessos**: Contador de respostas bem-sucedidas
- **Erros**: Contador de falhas por tipo
- **Latência**: Tempo médio de resposta por chave
- **Rate Limiting**: Status de bloqueio temporário

### Logs Estruturados:
```typescript
// Exemplo de log de IA
{
  "timestamp": "2024-01-01T10:00:00Z",
  "level": "info",
  "service": "AIServiceV2",
  "action": "processMessage",
  "userId": "5511999999999@s.whatsapp.net",
  "groupId": "120363123456789012@g.us",
  "personality": "padrao",
  "apiKey": "AIzaSyCv35I7z-uz5NGeu-SIiRBfB9npeL8OB40",
  "responseTime": 1250,
  "success": true,
  "cacheHit": false
}
```

### Dashboard de Monitoramento:
- **Status das Chaves**: Disponibilidade em tempo real
- **Métricas de Performance**: Gráficos de latência e sucesso
- **Uso por Personalidade**: Estatísticas de ativação
- **Erros e Alertas**: Notificações de problemas

---

## 🎮 COMANDOS E USO

### Ativação da IA:
A IA é ativada automaticamente quando detecta menções da Amanda em grupos:

```
Usuário: "Oi amanda, tudo bem?"
Amanda: "Oi baby! 😉 Tudo ótimo e ficando melhor agora que você apareceu. E você, como tá? 💋"
```

### Comandos de Personalidade:
```
!amanda padrao      # Ativa personalidade padrão
!amanda amante      # Ativa personalidade amante
!amanda macumbeira  # Ativa personalidade macumbeira
!amanda policial    # Ativa personalidade policial
```

### Comandos de Administração:
```
!amanda status      # Status do sistema de IA
!amanda stats       # Estatísticas de uso
!amanda keys        # Status das chaves API
!amanda cache       # Status do cache
```

### Configurações por Grupo:
```
!amanda on          # Ativa IA no grupo
!amanda off         # Desativa IA no grupo
!amanda quiet       # Modo silencioso (respostas mais curtas)
!amanda active      # Modo ativo (respostas completas)
```

---

## 🔧 MANUTENÇÃO E TROUBLESHOOTING

### Problemas Comuns:

#### 1. Erro 429 (Rate Limit):
```bash
# Solução: Sistema de fallback automático
# Verificar logs para identificar chave problemática
# Aguardar reset automático (5 minutos)
```

#### 2. Personalidade não carrega:
```bash
# Verificar arquivo de personalidade existe
# Validar sintaxe do arquivo
# Verificar importação no index.ts
```

#### 3. Cache não funciona:
```bash
# Verificar permissões de escrita
# Limpar cache manualmente
# Reiniciar serviço de cache
```

### Comandos de Diagnóstico:
```bash
# Verificar status das chaves
npm run check-keys

# Testar personalidades
npm run test-personalities

# Limpar cache
npm run clear-cache

# Verificar logs
npm run logs:ai
```

---

## 📈 OTIMIZAÇÕES FUTURAS

### Melhorias Planejadas:
1. **Personalidades Dinâmicas**: Criação automática baseada em contexto
2. **Machine Learning**: Aprendizado com interações dos usuários
3. **Multi-Model Support**: Integração com outros modelos de IA
4. **Advanced Caching**: Cache inteligente baseado em padrões
5. **Real-time Analytics**: Dashboard em tempo real

### Expansões Possíveis:
- **Voice Integration**: Respostas em áudio
- **Image Generation**: Criação de imagens personalizadas
- **Multi-language**: Suporte a outros idiomas
- **Custom Personalities**: Personalidades criadas pelos usuários

---

## 📚 REFERÊNCIAS TÉCNICAS

### Arquivos Principais:
- `src/services/v2/AIServiceV2.ts` - Serviço principal de IA
- `src/services/v2/AdvancedAIServiceV2.ts` - Versão avançada
- `src/services/v2/PersonalityManagerV2.ts` - Gerenciamento de personalidades
- `src/services/v2/ConversationHistoryServiceV2.ts` - Histórico persistente
- `src/services/v2/OptimizedKeyRotationServiceV2.ts` - Rotação de chaves
- `src/personalities/` - Diretório com todas as personalidades

### Documentação Relacionada:
- `docs/technical/COMO_FUNCIONA_SISTEMA_AMANDA_IA.md`
- `docs/CORRECAO_ERRO_429_COMPLETA.md`
- `src/personalities/README.md`

---

## 🎯 CONCLUSÃO

O sistema de IA do Amanda Bot V3.2 é uma solução robusta e escalável que combina:

- **28+ Personalidades** distintas e bem definidas
- **42 chaves API** com sistema de fallback inteligente
- **Cache multi-camada** para performance otimizada
- **Monitoramento completo** com métricas em tempo real
- **Arquitetura modular** para fácil manutenção e expansão

Este sistema garante alta disponibilidade, performance consistente e experiência de usuário superior, mantendo a personalidade única da Amanda em todas as interações.

---

*Documentação criada em: Janeiro 2025*  
*Versão do Sistema: Amanda Bot V3.2*  
*Última atualização: Sistema de IA com Google Gemini 2.5 Flash*
