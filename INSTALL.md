# 📦 Guia de Instalação Completo - Amanda Bot V3.2

Este guia fornece instruções detalhadas para instalar e configurar o Amanda Bot em diferentes ambientes.

## 📋 Índice

- [Requisitos do Sistema](#requisitos-do-sistema)
- [Instalação no Windows](#instalação-no-windows)
- [Instalação no Linux](#instalação-no-linux)
- [Instalação no macOS](#instalação-no-macos)
- [Instalação com Docker](#instalação-com-docker)
- [Instalação em VPS](#instalação-em-vps)
- [Configuração Pós-Instalação](#configuração-pós-instalação)
- [Troubleshooting](#troubleshooting)

---

## 💻 Requisitos do Sistema

### Hardware Mínimo
- **CPU:** 2 cores
- **RAM:** 2 GB
- **Disco:** 10 GB livres
- **Internet:** 10 Mbps

### Hardware Recomendado
- **CPU:** 4+ cores
- **RAM:** 4+ GB
- **Disco:** 20+ GB SSD
- **Internet:** 50+ Mbps

### Software Necessário
- Node.js >= 18.0.0
- npm >= 9.0.0
- MongoDB >= 6.0.0
- Redis >= 7.0.0 (opcional)
- FFmpeg (para áudio/vídeo)
- Git >= 2.40.0

---

## 🪟 Instalação no Windows

### Passo 1: Instalar Node.js

1. Baixe o instalador do Node.js:
   - Acesse: https://nodejs.org/
   - Baixe a versão LTS (Long Term Support)

2. Execute o instalador:
   - Aceite os termos
   - Mantenha as opções padrão
   - ✅ Marque "Automatically install necessary tools"

3. Verifique a instalação:
```powershell
node --version
# Deve mostrar v18.x.x ou superior

npm --version
# Deve mostrar v9.x.x ou superior
```

### Passo 2: Instalar MongoDB

**Opção A: MongoDB Community Edition**

1. Baixe o instalador:
   - Acesse: https://www.mongodb.com/try/download/community
   - Escolha Windows, MSI

2. Execute o instalador:
   - Complete
   - Install MongoDB as a Service: ✅
   - Run service as Network Service user: ✅
   - Install MongoDB Compass: ✅

3. Verifique a instalação:
```powershell
# MongoDB deve estar rodando automaticamente
# Teste com:
mongosh
# Deve conectar ao MongoDB
```

**Opção B: Docker (mais fácil)**

```powershell
# Instale Docker Desktop
# Depois execute:
docker run -d -p 27017:27017 --name mongodb mongo:latest
```

### Passo 3: Instalar Redis (Opcional)

**Opção A: Windows Subsystem for Linux (WSL)**

```powershell
# Instale WSL
wsl --install

# No WSL, instale Redis
sudo apt-get update
sudo apt-get install redis-server
sudo service redis-server start
```

**Opção B: Docker**

```powershell
docker run -d -p 6379:6379 --name redis redis:latest
```

### Passo 4: Instalar FFmpeg

1. Baixe FFmpeg:
   - Acesse: https://ffmpeg.org/download.html
   - Baixe a versão "Windows builds"

2. Extraia para `C:\ffmpeg`

3. Adicione ao PATH:
   - Pressione `Win + X` → Sistema
   - Configurações avançadas do sistema
   - Variáveis de Ambiente
   - PATH → Editar
   - Novo → `C:\ffmpeg\bin`

4. Verifique:
```powershell
ffmpeg -version
```

### Passo 5: Instalar Git

1. Baixe Git:
   - Acesse: https://git-scm.com/download/win

2. Execute o instalador:
   - Use configurações padrão

3. Verifique:
```powershell
git --version
```

### Passo 6: Clonar e Configurar o Bot

```powershell
# Criar pasta para o projeto
mkdir C:\bots
cd C:\bots

# Clonar repositório
git clone https://github.com/seu-usuario/AmandaV32.git
cd AmandaV32

# Instalar dependências
npm install

# Criar arquivo de configuração
copy .env.example .env

# Editar arquivo .env
notepad .env
# Configure suas variáveis de ambiente

# Compilar TypeScript
npm run build

# Iniciar o bot
npm start
```

---

## 🐧 Instalação no Linux

### Ubuntu/Debian

```bash
# Atualizar sistema
sudo apt-get update
sudo apt-get upgrade -y

# Instalar Node.js 18.x
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Instalar build-essential (necessário)
sudo apt-get install -y build-essential

# Instalar MongoDB
wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | sudo apt-key add -
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/6.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-6.0.list
sudo apt-get update
sudo apt-get install -y mongodb-org

# Iniciar MongoDB
sudo systemctl start mongod
sudo systemctl enable mongod

# Instalar Redis
sudo apt-get install -y redis-server

# Iniciar Redis
sudo systemctl start redis-server
sudo systemctl enable redis-server

# Instalar FFmpeg
sudo apt-get install -y ffmpeg

# Instalar Git
sudo apt-get install -y git

# Clonar e configurar bot
cd /opt
sudo git clone https://github.com/seu-usuario/AmandaV32.git
cd AmandaV32

# Instalar dependências
sudo npm install

# Configurar
sudo cp .env.example .env
sudo nano .env
# Configure as variáveis

# Compilar
sudo npm run build

# Criar serviço systemd
sudo nano /etc/systemd/system/amandabot.service
```

Conteúdo do arquivo `amandabot.service`:

```ini
[Unit]
Description=Amanda Bot WhatsApp
After=network.target mongodb.service redis.service

[Service]
Type=simple
User=root
WorkingDirectory=/opt/AmandaV32
ExecStart=/usr/bin/npm start
Restart=always
RestartSec=10
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```

```bash
# Iniciar serviço
sudo systemctl daemon-reload
sudo systemctl start amandabot
sudo systemctl enable amandabot

# Ver logs
sudo journalctl -u amandabot -f
```

### CentOS/RHEL

```bash
# Instalar Node.js
curl -fsSL https://rpm.nodesource.com/setup_18.x | sudo bash -
sudo yum install -y nodejs

# Instalar MongoDB
sudo nano /etc/yum.repos.d/mongodb-org-6.0.repo
```

Conteúdo:
```ini
[mongodb-org-6.0]
name=MongoDB Repository
baseurl=https://repo.mongodb.org/yum/redhat/$releasever/mongodb-org/6.0/x86_64/
gpgcheck=1
enabled=1
gpgkey=https://www.mongodb.org/static/pgp/server-6.0.asc
```

```bash
# Continuar instalação
sudo yum install -y mongodb-org redis git ffmpeg
sudo systemctl start mongod redis
sudo systemctl enable mongod redis

# Seguir mesmos passos do Ubuntu para o bot
```

---

## 🍎 Instalação no macOS

```bash
# Instalar Homebrew (se não tiver)
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Instalar dependências
brew install node@18
brew install mongodb-community@6.0
brew install redis
brew install ffmpeg
brew install git

# Iniciar serviços
brew services start mongodb-community
brew services start redis

# Clonar e configurar bot
cd ~/Projects
git clone https://github.com/seu-usuario/AmandaV32.git
cd AmandaV32

npm install
cp .env.example .env
nano .env
# Configure as variáveis

npm run build
npm start
```

---

## 🐳 Instalação com Docker

### Método 1: Docker Compose (Recomendado)

```bash
# Clonar repositório
git clone https://github.com/seu-usuario/AmandaV32.git
cd AmandaV32

# Configurar variáveis
cp .env.example .env
nano .env
# Configure as variáveis

# Iniciar com Docker Compose
docker-compose up -d

# Ver logs
docker-compose logs -f bot

# Parar
docker-compose down

# Reiniciar
docker-compose restart
```

### Método 2: Docker Manual

```bash
# Build da imagem
docker build -t amandabot:latest .

# Criar network
docker network create amandabot-network

# MongoDB
docker run -d \
  --name mongodb \
  --network amandabot-network \
  -v mongodb_data:/data/db \
  -p 27017:27017 \
  mongo:latest

# Redis
docker run -d \
  --name redis \
  --network amandabot-network \
  -p 6379:6379 \
  redis:latest

# Bot
docker run -d \
  --name amandabot \
  --network amandabot-network \
  -v $(pwd)/auth_info_baileys:/app/auth_info_baileys \
  -v $(pwd)/logs:/app/logs \
  -p 3000:3000 \
  --env-file .env \
  amandabot:latest

# Ver logs
docker logs -f amandabot
```

---

## ☁️ Instalação em VPS

### Passo 1: Conectar ao VPS

```bash
ssh usuario@seu-ip-vps
```

### Passo 2: Configurar Firewall

```bash
# Ubuntu/Debian
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 3000/tcp
sudo ufw enable

# CentOS/RHEL
sudo firewall-cmd --permanent --add-service=ssh
sudo firewall-cmd --permanent --add-service=http
sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --permanent --add-port=3000/tcp
sudo firewall-cmd --reload
```

### Passo 3: Instalar Dependências

Siga os passos da seção [Linux](#instalação-no-linux)

### Passo 4: Configurar PM2

```bash
# Instalar PM2
sudo npm install -g pm2

# Iniciar bot com PM2
cd /opt/AmandaV32
pm2 start ecosystem.config.js

# Salvar configuração
pm2 save

# Iniciar automaticamente no boot
pm2 startup
# Execute o comando que o PM2 mostrar

# Ver status
pm2 status

# Ver logs
pm2 logs amandabot

# Monitorar
pm2 monit
```

### Passo 5: Configurar Nginx (Opcional)

```bash
sudo apt-get install -y nginx

sudo nano /etc/nginx/sites-available/amandabot
```

Conteúdo:
```nginx
server {
    listen 80;
    server_name seu-dominio.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/amandabot /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### Passo 6: Configurar SSL com Let's Encrypt

```bash
sudo apt-get install -y certbot python3-certbot-nginx
sudo certbot --nginx -d seu-dominio.com
```

---

## ⚙️ Configuração Pós-Instalação

### 1. Configurar Variáveis de Ambiente

```bash
nano .env
```

Preencha pelo menos:
```env
MONGODB_URI=mongodb://localhost:27017/amandav2
GEMINI_API_KEY_1=sua_chave_aqui
OWNER_NUMBER=5511999999999
```

### 2. Testar Conexões

```bash
# Testar MongoDB
npm run test:db

# Testar Redis
redis-cli ping
# Deve retornar: PONG

# Testar FFmpeg
ffmpeg -version
```

### 3. Primeiro Uso

```bash
# Iniciar bot
npm start

# Aguarde o QR Code aparecer
# Escaneie com WhatsApp

# Envie mensagens de teste
!ping
!menu
!help
```

### 4. Configurar Backup

```bash
# Criar script de backup
nano /opt/scripts/backup-amandabot.sh
```

Conteúdo:
```bash
#!/bin/bash
BACKUP_DIR="/backup/amandabot"
DATE=$(date +%Y%m%d_%H%M%S)

# Backup MongoDB
mongodump --db amandav2 --out $BACKUP_DIR/mongo_$DATE

# Backup arquivos
tar -czf $BACKUP_DIR/files_$DATE.tar.gz /opt/AmandaV32/auth_info_baileys /opt/AmandaV32/store_data

# Manter apenas últimos 7 backups
find $BACKUP_DIR -name "*.tar.gz" -mtime +7 -delete
```

```bash
chmod +x /opt/scripts/backup-amandabot.sh

# Agendar com cron
crontab -e

# Adicionar linha:
0 3 * * * /opt/scripts/backup-amandabot.sh
```

---

## 🔧 Troubleshooting

### Bot não inicia

```bash
# Verificar logs
tail -f logs/error.log

# Verificar se MongoDB está rodando
sudo systemctl status mongod

# Verificar se porta 3000 está livre
netstat -tulpn | grep 3000

# Verificar variáveis de ambiente
cat .env
```

### Erro de Memória

```bash
# Aumentar limite de memória
export NODE_OPTIONS="--max-old-space-size=8192"
npm start

# Ou em .env
MAX_OLD_SPACE_SIZE=8192
```

### Erro de Permissão

```bash
# Dar permissões corretas
sudo chown -R $USER:$USER /opt/AmandaV32
chmod -R 755 /opt/AmandaV32
```

---

## ✅ Verificação Final

Execute esta checklist para garantir que tudo está funcionando:

```bash
# ✅ Node.js instalado
node --version

# ✅ MongoDB rodando
mongosh --eval "db.adminCommand('ping')"

# ✅ Redis rodando (se instalado)
redis-cli ping

# ✅ FFmpeg instalado
ffmpeg -version

# ✅ Bot compilado
ls dist/index.js

# ✅ Variáveis configuradas
cat .env | grep GEMINI_API_KEY

# ✅ Bot iniciando
npm start
# Aguarde QR Code aparecer
```

---

## 📞 Suporte

Se encontrar problemas:

1. Consulte a seção [Troubleshooting](#troubleshooting)
2. Verifique as [Issues](https://github.com/seu-usuario/AmandaV32/issues)
3. Entre em contato:
   - Discord: [discord.gg/amandabot](https://discord.gg)
   - Email: support@amandabot.com

---

**[⬆ Voltar ao topo](#-guia-de-instalação-completo---amanda-bot-v32)**

