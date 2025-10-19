# 🤖 Scripts RPA para Teste do Comando Play - Amanda Bot V3.2

Este conjunto de scripts permite testar o comando play do Amanda Bot V3.2 de forma automatizada, simulando o comportamento real de usuários no WhatsApp.

## 📁 Arquivos Incluídos

- `src/scripts/rpa-test-play-real.ts` - Script principal de teste RPA (completo)
- `src/scripts/rpa-test-simple.ts` - Script simplificado de teste RPA
- `src/scripts/rpa-test-403-error.ts` - Script específico para teste de erro 403
- `src/scripts/test-rpa-specific.ts` - Script para testes específicos e comparativos
- `run-rpa-test.js` - Script de execução simplificado
- `run-advanced-test.js` - Script de execução avançado com opções
- `run-403-test.js` - Script específico para teste de erro 403
- `README-RPA-TEST.md` - Este arquivo de documentação

## 🚀 Como Usar

### 1. Teste RPA Simplificado (Recomendado)

Execute o teste simplificado que funciona sem dependências complexas:

```bash
# Opção 1: Script simplificado
node run-rpa-test.js

# Opção 2: Diretamente com TypeScript
npx ts-node src/scripts/rpa-test-simple.ts
```

### 2. Teste RPA Completo (Avançado)

Execute o teste completo que simula múltiplos usuários testando diferentes músicas:

```bash
# Opção 1: Script avançado
node run-advanced-test.js --type simple

# Opção 2: Diretamente com TypeScript
npx ts-node src/scripts/rpa-test-play-real.ts
```

### 3. Teste de Música Específica

Teste uma música específica com todas as implementações:

```bash
# Usando script avançado
node run-advanced-test.js --type compare --music "Bohemian Rhapsody Queen"

# Ou diretamente
npx ts-node src/scripts/test-rpa-specific.ts --music "Bohemian Rhapsody Queen"
```

### 4. Teste de Implementação Específica

Teste uma música com uma implementação específica:

```bash
# Usando script avançado
node run-advanced-test.js --type specific --music "Imagine John Lennon" --implementation "Lbot"

# Ou diretamente
npx ts-node src/scripts/test-rpa-specific.ts --music "Imagine John Lennon" --implementation "Lbot"
```

### 5. Teste de Estresse

Execute múltiplas requisições para testar performance e rotação de chaves:

```bash
# Usando script avançado
node run-advanced-test.js --type stress --count 10 --delay 1000

# Ou diretamente
npx ts-node src/scripts/test-rpa-specific.ts --stress-test --count 20 --delay 500
```

### 6. Teste Específico de Erro 403

Execute teste específico para o erro 403 Forbidden:

```bash
# Script simplificado
node run-403-test.js

# Ou diretamente
npx ts-node src/scripts/rpa-test-403-error.ts
```

## 📊 O que os Scripts Testam

### ✅ Funcionalidades Testadas

1. **Busca de Músicas**
   - Busca por nome e artista
   - Validação de resultados encontrados
   - Tratamento de músicas não encontradas

2. **Validações de Segurança**
   - Verificação de transmissões ao vivo
   - Limite de duração (6 minutos)
   - Validação de URLs

3. **Performance**
   - Medição de latência
   - Tempo de resposta
   - Distribuição de carga

4. **Rotação de Chaves**
   - Uso de múltiplas chaves API
   - Distribuição balanceada
   - Fallback automático

5. **Erro 403 Forbidden**
   - Teste específico para detecção de bloqueios do YouTube
   - Comparação entre implementações
   - Análise de resistência ao erro 403

6. **Implementações**
   - LbotPlayCommandV2
   - DefinitivePlayCommandV2
   - RobustPlayCommandV2

### 🎵 Músicas de Teste

O script inclui 10 músicas pré-definidas para teste:

1. Bohemian Rhapsody - Queen
2. Imagine - John Lennon
3. Hotel California - Eagles
4. Stairway to Heaven - Led Zeppelin
5. Sweet Child O Mine - Guns N Roses
6. Billie Jean - Michael Jackson
7. Like a Rolling Stone - Bob Dylan
8. Smells Like Teen Spirit - Nirvana
9. Wonderwall - Oasis
10. Creep - Radiohead

## 📄 Relatórios Gerados

### 1. Relatório Principal (Markdown)
- Localização: `logs/rpa-play-test-YYYY-MM-DDTHH-MM-SS.md`
- Conteúdo: Relatório completo com estatísticas e detalhes

### 2. Relatório de Estresse (JSON)
- Localização: `logs/stress-test-YYYY-MM-DDTHH-MM-SS.json`
- Conteúdo: Dados brutos do teste de estresse

### 3. Relatório de Erro 403 (Markdown)
- Localização: `logs/rpa-403-test-YYYY-MM-DDTHH-MM-SS.md`
- Conteúdo: Análise específica do erro 403 Forbidden

## 🔧 Configuração

### Pré-requisitos

1. **Node.js** (versão 16 ou superior)
2. **TypeScript** (`npm install -g typescript`)
3. **ts-node** (`npm install -g ts-node`)
4. **Dependências do Amanda Bot V3.2**

### Variáveis de Ambiente

Certifique-se de que as seguintes variáveis estão configuradas:

```bash
# Chaves API do Google Gemini
GEMINI_API_KEY_1=...
GEMINI_API_KEY_2=...
# ... (até 42 chaves)

# Configurações do MongoDB
MONGODB_URI=...

# Configurações do Redis
REDIS_URL=...
```

## 📊 Interpretando os Resultados

### ✅ Sucesso Total (100%)
- Todos os testes passaram
- Sistema funcionando perfeitamente
- Pronto para produção

### ⚠️ Sucesso Parcial (80-99%)
- Maioria dos testes passou
- Alguns problemas menores
- Investigar erros específicos

### ❌ Falha Crítica (<80%)
- Muitos testes falharam
- Problemas graves no sistema
- Correções urgentes necessárias

### 📈 Métricas Importantes

- **Latência Média**: Deve ser < 2000ms
- **Taxa de Sucesso**: Deve ser > 95%
- **Distribuição de Chaves**: Deve ser balanceada
- **Tempo de Resposta**: Deve ser consistente
- **Taxa de Erro 403**: Deve ser < 10% (DefinitivePlayCommandV2 recomendado)

## 🐛 Solução de Problemas

### Erro: "Música não encontrada"
- Verificar conectividade com YouTube
- Testar com músicas diferentes
- Verificar configuração das chaves API

### Erro: "Rate limit exceeded"
- Verificar rotação de chaves
- Aumentar delay entre testes
- Verificar limites das chaves API

### Erro: "HTTP 403 Forbidden"
- **Priorizar DefinitivePlayCommandV2** (yt-dlp é mais robusto)
- Verificar User-Agent e headers
- Implementar rotação de proxies se necessário
- Considerar usar RobustPlayCommandV2 com mais fallbacks

### Erro: "Timeout"
- Verificar conectividade de rede
- Aumentar timeout das requisições
- Verificar status dos serviços

### Erro: "Module not found"
- Verificar instalação das dependências
- Executar `npm install`
- Verificar caminhos dos arquivos

## 🔄 Integração com CI/CD

Os scripts podem ser integrados em pipelines de CI/CD:

```yaml
# Exemplo para GitHub Actions
- name: Test Play Command
  run: |
    npm install
    npx ts-node src/scripts/rpa-test-play-real.ts
    
- name: Upload Test Report
  uses: actions/upload-artifact@v2
  with:
    name: rpa-test-report
    path: logs/
```

## 📝 Logs e Monitoramento

### Logs Gerados
- Console logs durante execução
- Arquivos de relatório em `logs/`
- Métricas de performance
- Estatísticas de uso de chaves

### Monitoramento Recomendado
- Executar testes regularmente
- Monitorar taxa de sucesso
- Acompanhar latência média
- Verificar distribuição de chaves

## 🎯 Próximos Passos

1. **Automatização**: Integrar com cron jobs
2. **Alertas**: Configurar notificações de falhas
3. **Dashboard**: Criar interface web para resultados
4. **Métricas**: Adicionar mais métricas de performance
5. **Testes**: Expandir para outros comandos

---

*Documentação gerada para Amanda Bot V3.2 - Sistema de Testes RPA*
