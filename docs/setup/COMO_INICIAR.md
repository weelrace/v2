# 🚀 COMO INICIAR O SISTEMA AmandaV32

## 📋 OPÇÕES DE INICIALIZAÇÃO

---

## 🎯 **MÉTODO RECOMENDADO** (Modo Normal)

```bash
npm start
```

**O que faz:**
- ✅ Compila o TypeScript (`npm run build`)
- ✅ Inicia com 8GB de memória RAM
- ✅ Configuração otimizada
- ✅ Melhor performance

---

## ⚡ **MODOS OTIMIZADOS**

### 1. **Modo Otimizado V2**
```bash
npm run start:v2
```
- Sistema com todas otimizações V2
- Workers otimizados
- Cache inteligente

### 2. **Modo High Performance**
```bash
npm run start:high
```
- 8GB de memória RAM
- Performance máxima

### 3. **Modo MAX Performance**
```bash
npm run start:max
```
- 10GB de memória RAM
- Performance extrema

### 4. **Modo Flexível**
```bash
npm run start:flexible
```
- Configuração adaptável
- Opções personalizáveis

---

## 🐳 **INICIAR COM DOCKER**

### Iniciar todos os serviços:
```bash
docker-compose up -d
```

### Iniciar com logs em tempo real:
```bash
docker-compose up
```

### Iniciar com produção:
```bash
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

### Iniciar com monitoring:
```bash
docker-compose --profile monitoring up -d
```

---

## 🛠️ **COMANDOS ÚTEIS**

### Ver logs do bot:
```bash
# Com Docker
docker-compose logs -f amanda-bot

# Sem Docker
tail -f logs/bot.log
```

### Parar o bot:
```bash
# Com Docker
docker-compose down

# Sem Docker
Ctrl + C (no terminal)
```

### Reiniciar o bot:
```bash
# Com Docker
docker-compose restart amanda-bot

# Sem Docker
npm start
```

### Ver status:
```bash
# Com Docker
docker-compose ps
```

---

## 🔧 **ANTES DE INICIAR**

### 1. **Configurar variáveis de ambiente**
Certifique-se de ter o arquivo `.env` configurado com:
```env
# MongoDB
MONGODB_URI=mongodb://localhost:27017/amanda_bot

# Redis (opcional)
REDIS_URL=redis://localhost:6379

# Gemini API Keys
GEMINI_API_KEY_1=sua_chave_aqui
GEMINI_API_KEY_2=sua_chave_aqui

# Bot Owner
BOT_OWNER=seu_numero_aqui

# Ambiente
NODE_ENV=production
```

### 2. **Instalar dependências** (primeira vez)
```bash
npm install
```

### 3. **Compilar TypeScript** (primeira vez)
```bash
npm run build
```

---

## 📊 **OPÇÕES DISPONÍVEIS**

| Comando | Memória | Performance | Uso |
|---------|---------|-------------|-----|
| `npm start` | 8GB | Alta | ⭐⭐⭐⭐⭐ Recomendado |
| `npm run start:max` | 10GB | Máxima | ⭐⭐⭐⭐⭐ Produção |
| `npm run start:high` | 8GB | Alta | ⭐⭐⭐⭐ Produção |
| `npm run start:v2` | 8GB | Otimizada | ⭐⭐⭐⭐ Desenvolvimento |
| `npm run dev` | 6GB | Normal | ⭐⭐⭐ Desenvolvimento |
| `docker-compose up` | 4GB* | Normal | ⭐⭐⭐⭐ Produção |

*Configurável no docker-compose.yml

---

## 🎯 **RECOMENDAÇÕES**

### Para Desenvolvimento:
```bash
npm run dev
```
- Recompila automaticamente
- Logs detalhados
- 6GB de memória

### Para Produção:
```bash
npm start
# ou
docker-compose up -d
```
- Estável e robusto
- 8GB de memória
- Logs otimizados

### Para Performance Máxima:
```bash
npm run start:max
```
- 10GB de memória
- Todos os recursos

---

## ❓ **TROUBLESHOOTING**

### Problema: Bot não conecta
```bash
# Limpar cache e reiniciar
rm -rf auth_info_baileys
npm start
```

### Problema: Erro de memória
```bash
# Usar modo com mais memória
npm run start:max
```

### Problema: Porta em uso
```bash
# Mudar porta no .env
PORT=3001
```

### Problema: MongoDB não conecta
```bash
# Iniciar MongoDB
# Windows:
net start MongoDB

# Linux:
sudo systemctl start mongodb

# Docker:
docker-compose up -d mongo
```

---

## 🚀 **INÍCIO RÁPIDO**

```bash
# 1. Instalar dependências
npm install

# 2. Configurar .env
cp .env.example .env
# Editar .env com suas configurações

# 3. Iniciar
npm start

# 4. Escanear QR Code
# O QR Code aparecerá no terminal
```

---

## ✅ **APÓS INICIAR**

Você verá algo assim:

```
🤖 Amanda Bot V2
📱 Conectando ao WhatsApp...
📷 QR Code:
[QR CODE AQUI]

✅ Conectado com sucesso!
🚀 Bot funcionando!
⚡ Rate limits: DESABILITADOS
💾 Cache: Ativo
🔥 Sistema: FULL OPERACIONAL
```

---

## 🎉 **PRONTO!**

Seu bot está rodando! Agora você pode:
- ✅ Enviar comandos no WhatsApp
- ✅ Usar todos os recursos sem limites
- ✅ Sistema funcionando FULL

**O bot responderá a comandos como:**
- `!menu`
- `!help`
- `!ia sua pergunta`
- E muito mais!

---

**Data:** 30/09/2025  
**Status:** ✅ RATE LIMITS REMOVIDOS - EXECUÇÃO LIVRE

