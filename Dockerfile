# 🐳 DOCKERFILE MULTI-STAGE - AMANDA BOT V2
# Otimizado para produção com cache inteligente

# ========================================
# 📦 STAGE 1: BUILD
# ========================================
FROM node:18-alpine AS builder

# Metadados
LABEL maintainer="Amanda Bot Team"
LABEL version="4.0.0"
LABEL description="Amanda Bot V2 - Refatorado e Otimizado"

# Configurar diretório de trabalho
WORKDIR /app

# Instalar dependências do sistema
RUN apk add --no-cache \
    python3 \
    make \
    g++ \
    git \
    && rm -rf /var/cache/apk/*

# Copiar arquivos de dependências
COPY package*.json ./
COPY tsconfig.json ./

# Instalar dependências
RUN npm ci --only=production --silent

# Copiar código fonte
COPY src/ ./src/
COPY public/ ./public/

# Compilar TypeScript
RUN npm run build

# ========================================
# 📦 STAGE 2: PRODUCTION
# ========================================
FROM node:18-alpine AS production

# Configurar usuário não-root para segurança
RUN addgroup -g 1001 -S nodejs && \
    adduser -S amanda -u 1001

# Configurar diretório de trabalho
WORKDIR /app

# Instalar dependências mínimas do sistema
RUN apk add --no-cache \
    dumb-init \
    && rm -rf /var/cache/apk/*

# Copiar dependências do stage anterior
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package*.json ./

# Copiar arquivos de configuração
COPY --from=builder /app/public ./public

# Criar diretórios necessários
RUN mkdir -p /app/logs /app/media /app/auth_info_baileys && \
    chown -R amanda:nodejs /app

# Configurar variáveis de ambiente
ENV NODE_ENV=production
ENV PORT=3000
ENV LOG_LEVEL=info
ENV CACHE_TTL=300
ENV MAX_RECONNECT_ATTEMPTS=5
ENV HEALTH_CHECK_INTERVAL=300000

# Expor porta
EXPOSE 3000

# Configurar health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD node -e "require('http').get('http://localhost:3000/health', (res) => { process.exit(res.statusCode === 200 ? 0 : 1) })"

# Mudar para usuário não-root
USER amanda

# Comando de inicialização
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "dist/core/BotV2.js"]

# ========================================
# 📦 STAGE 3: DEVELOPMENT (OPCIONAL)
# ========================================
FROM node:18-alpine AS development

WORKDIR /app

# Instalar dependências de desenvolvimento
RUN apk add --no-cache \
    python3 \
    make \
    g++ \
    git \
    && rm -rf /var/cache/apk/*

# Copiar tudo para desenvolvimento
COPY . .

# Instalar todas as dependências
RUN npm install

# Expor porta de desenvolvimento
EXPOSE 3000

# Comando de desenvolvimento
CMD ["npm", "run", "dev"]

# ========================================
# 📊 OTIMIZAÇÕES IMPLEMENTADAS
# ========================================
# ✅ Multi-stage build para reduzir tamanho final
# ✅ Cache de dependências otimizado
# ✅ Usuário não-root para segurança
# ✅ Health checks automatizados
# ✅ Variáveis de ambiente configuráveis
# ✅ Logs estruturados
# ✅ Diretórios de trabalho organizados
# ✅ Dependências mínimas do sistema
# ✅ Compilação TypeScript otimizada
