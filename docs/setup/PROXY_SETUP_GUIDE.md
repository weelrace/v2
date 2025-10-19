# 🌐 Guia de Configuração de Proxy - Bright Data

## 🎯 Objetivo

Resolver o **erro 403** ao baixar músicas do YouTube usando proxy da Bright Data.

## 📋 Pré-requisitos

- ✅ Conta Bright Data configurada
- ✅ Credenciais do proxy (já configuradas no `.env`)
- ✅ Node.js instalado
- ✅ Pacotes necessários: `axios`, `https-proxy-agent`

## 🚀 Instalação

### 1. Instalar Dependências

```bash
npm install axios https-proxy-agent dotenv
```

### 2. Verificar Arquivo .env

O arquivo `.env` já está configurado com suas credenciais:

```env
PROXY_URL=http://brd-customer-hl_80e17362-zone-datacenter_proxy1:yxcl5w4yzrrl@brd.superproxy.io:33335
PROXY_KEY=7e9ad9a0e829e2cd64ceac1fc18af808abc709bf57ff9aa1376f37929a71d067
ENABLE_PROXY=true
```

## 🧪 Testar o Proxy

### Antes de usar no bot, teste se o proxy está funcionando:

```bash
npx ts-node test-proxy.ts
```

**Resultado esperado:**
```
✅ PROXY FUNCIONANDO CORRETAMENTE!
📍 Resposta: ip=xxx.xxx.xxx.xxx
```

## 🎵 Usar no Bot

### 1. O proxy já está integrado no comando `!play`

O sistema automaticamente:
- ✅ Tenta baixar música com proxy (evita erro 403)
- ✅ Se falhar, tenta sem proxy (fallback)
- ✅ Tenta múltiplos vídeos se necessário

### 2. Testar no WhatsApp

```
!play nome da música
```

### 3. Logs Esperados

```
🌐 [AdvancedPlay] Usando proxy Bright Data
✅ [AdvancedPlay] Download concluído com proxy!
```

## 📊 Estratégias de Download

O sistema usa **4 estratégias** na seguinte ordem:

1. **🌐 COM PROXY** → Tenta baixar usando Bright Data (evita 403)
2. **🔓 SEM PROXY** → Tenta conexão direta (se proxy falhar)
3. **🔄 VÍDEO ALTERNATIVO** → Tenta próximo vídeo da busca
4. **⚠️ ERRO** → Informa usuário que não conseguiu

## 🛠️ Troubleshooting

### ❌ Erro: "Proxy connection failed"

**Soluções:**
```bash
# 1. Verificar se as credenciais estão corretas
cat .env | grep PROXY_URL

# 2. Testar conexão do proxy
npx ts-node test-proxy.ts

# 3. Verificar se a conta Bright Data está ativa
```

### ❌ Erro: "403 Forbidden" ainda aparece

**Soluções:**
1. Certifique-se que `ENABLE_PROXY=true` no `.env`
2. Reinicie o bot para carregar as novas configurações
3. Teste o proxy manualmente: `npx ts-node test-proxy.ts`

### ❌ Erro: "Cannot find module 'https-proxy-agent'"

**Solução:**
```bash
npm install https-proxy-agent
```

## 🔒 Segurança

### ⚠️ IMPORTANTE: Proteja suas credenciais

1. **NÃO commite o arquivo `.env`** no Git
2. O `.gitignore` já está configurado para ignorar `.env`
3. Use `.env.example` para compartilhar o template

### Verificar se .env está no .gitignore:

```bash
cat .gitignore | grep .env
```

## 📈 Monitoramento

### Ver logs do proxy em tempo real:

```bash
# No terminal onde o bot está rodando
# Procure por estas mensagens:
🌐 [AdvancedPlay] Usando proxy Bright Data
✅ [AdvancedPlay] Download concluído!
```

### Estatísticas de uso:

Os logs mostram:
- ✅ Quantos downloads usaram proxy
- ✅ Quantos falharam e usaram fallback
- ✅ Tempo de download com/sem proxy

## 🎯 Próximos Passos

1. ✅ Arquivo `.env` já configurado
2. 🧪 Testar: `npx ts-node test-proxy.ts`
3. 🚀 Reiniciar bot: `npm start`
4. 🎵 Testar: `!play music name`

## 💡 Dicas

### Para melhorar performance:

1. **Aumentar timeout** (se downloads lentos):
   ```env
   DOWNLOAD_TIMEOUT=90000  # 90 segundos
   ```

2. **Múltiplos proxies** (adicionar mais proxies se tiver):
   ```typescript
   // Em ProxyConfig.ts - adicionar rotação de proxies
   ```

3. **Verificar créditos** da Bright Data regularmente

## 📞 Suporte

- **Bright Data**: https://brightdata.com/
- **Documentação**: https://docs.brightdata.com/
- **Status da Conta**: Dashboard Bright Data

---

**✅ Configuração Completa!** Agora o bot usará proxy automaticamente para evitar erro 403.
