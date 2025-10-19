# 🚀 Atendechat - Plataforma Multi-atendimento WhatsApp

<div align="center">

![Versão](https://img.shields.io/badge/versão-6.0.0-blue.svg)
![Node](https://img.shields.io/badge/node-v20.x-green.svg)
![React](https://img.shields.io/badge/react-17.0.2-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)

**Sistema completo de atendimento via WhatsApp com gestão multi-tenant, bots inteligentes e automações avançadas**

[Demonstração](#-demonstração) • [Funcionalidades](#-funcionalidades-principais) • [Instalação](#-instalação) • [Documentação](#-documentação)

</div>

---

## 📋 Sobre o Projeto

O **Atendechat** é uma plataforma White Label completa para gestão de atendimentos via WhatsApp, projetada para aumentar a produtividade e organização de equipes de atendimento. O sistema oferece uma solução centralizada para gerenciar múltiplas conexões WhatsApp, criar bots inteligentes, automatizar fluxos de atendimento e muito mais.

### 🎯 Diferenciais

- ✅ **Multi-tenant**: Suporte para múltiplas empresas em uma única instalação
- ✅ **Múltiplas conexões WhatsApp** por empresa
- ✅ **Bots inteligentes** com integração IA (OpenAI/Gemini)
- ✅ **Flow Builder** visual para criar automações sem código
- ✅ **Sistema de filas** e distribuição automática
- ✅ **Dashboard analítico** com relatórios em tempo real
- ✅ **Campanhas automatizadas** com agendamento
- ✅ **Chat interno** para equipes
- ✅ **Sistema de tags** e notas
- ✅ **Integração com APIs** externas
- ✅ **Webhook** para integrações personalizadas

---

## 🏗️ Arquitetura

```
┌─────────────────────────────────────────────────────────────────┐
│                        ATENDECHAT PLATFORM                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐     │
│  │   FRONTEND   │◄───┤   BACKEND    │◄───┤   DATABASE   │     │
│  │   React.js   │    │  Express.js  │    │  PostgreSQL  │     │
│  │  Material-UI │    │  TypeScript  │    │              │     │
│  └──────┬───────┘    └──────┬───────┘    └──────────────┘     │
│         │                    │                                  │
│         │                    ├───────┐                          │
│         │                    │       │                          │
│  ┌──────▼────────┐    ┌─────▼───┐  ┌▼─────────────┐          │
│  │   Socket.IO   │◄───┤  Redis  │  │   Bull       │          │
│  │  (Real-time)  │    │ (Cache) │  │   (Queues)   │          │
│  └───────────────┘    └─────────┘  └──────────────┘          │
│                                                                  │
│  ┌───────────────────────────────────────────────────────┐     │
│  │           BAILEYS - WhatsApp Web API                   │     │
│  │  (Múltiplas sessões simultâneas)                      │     │
│  └───────────────────────────────────────────────────────┘     │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 📁 Estrutura de Pastas

```
codatendechat-main/
├── backend/                    # API Backend
│   ├── src/                   # Código fonte TypeScript
│   │   ├── controllers/       # Controladores da API
│   │   ├── models/           # Modelos do banco de dados
│   │   ├── services/         # Lógica de negócios
│   │   ├── routes/           # Rotas da API
│   │   ├── middleware/       # Middlewares de autenticação
│   │   ├── helpers/          # Funções auxiliares
│   │   ├── libs/             # Bibliotecas (Socket, Cache, etc)
│   │   └── database/         # Migrations e Seeds
│   └── dist/                 # Código compilado JavaScript
│
├── frontend/                  # Interface React
│   ├── src/
│   │   ├── components/       # Componentes reutilizáveis
│   │   ├── pages/            # Páginas da aplicação
│   │   ├── hooks/            # Custom hooks
│   │   ├── context/          # Contextos globais
│   │   ├── services/         # Serviços de API
│   │   └── translate/        # Internacionalização
│   └── public/               # Arquivos estáticos
│
└── instalador/               # Scripts de instalação automatizada
```

---

## 🎨 Funcionalidades Principais

### 📱 Gestão de Conexões WhatsApp

- Múltiplas conexões WhatsApp por empresa
- QR Code automático para pareamento
- Status em tempo real (conectado/desconectado)
- Reconexão automática
- Gerenciamento de sessões persistentes

### 💬 Sistema de Atendimento

- **Chat em tempo real** com interface intuitiva
- **Sistema de filas** com distribuição automática
- **Transferência de tickets** entre atendentes
- **Mensagens rápidas** configuráveis
- **Envio de mídias** (imagens, vídeos, áudios, documentos)
- **Áudios gravados** diretamente no navegador
- **Histórico completo** de conversas
- **Busca avançada** de mensagens

### 🤖 Bots e Automações

- **Flow Builder visual** para criar fluxos sem código
- **Integração com IA** (OpenAI/Gemini) para respostas inteligentes
- **Chatbot configurável** com mensagens personalizadas
- **Auto-resposta** fora do horário de atendimento
- **Menus interativos** com botões
- **Validação de dados** em fluxos
- **Webhooks** para integração externa

### 📊 Dashboards e Relatórios

- Dashboard principal com métricas em tempo real
- Relatórios de atendimento por período
- Estatísticas por atendente
- Tempo médio de atendimento
- Taxa de satisfação
- Gráficos interativos (Chart.js)
- Exportação de dados (CSV)

### 📢 Campanhas de Mensagens

- Envio em massa de mensagens
- Importação de contatos (Excel/CSV)
- Agendamento de campanhas
- Variáveis personalizadas
- Controle de envio (velocidade/intervalos)
- Relatórios de campanhas
- Lista de contatos reutilizáveis

### 👥 Gestão de Usuários e Permissões

- Sistema multi-tenant (múltiplas empresas)
- Perfis de usuário (Admin, Atendente, Supervisor)
- Permissões granulares por funcionalidade
- Limite de usuários por plano
- Autenticação JWT com refresh token
- Logs de atividades

### 🏷️ Organização

- **Tags coloridas** para categorizar tickets
- **Notas internas** em atendimentos
- **Contatos personalizados** com campos extras
- **Filas de atendimento** com ordem de prioridade
- **Setores** e departamentos

### 💳 Gestão Financeira

- Sistema de planos e assinaturas
- Integração com Gerencianet (PIX)
- Controle de vencimentos
- Limite de conexões por plano
- Faturas e histórico de pagamentos

### 🔧 Integrações

- **APIs REST** completas
- **Webhooks** configuráveis
- **Integração com CRMs** via API
- **N8N/Make** compatível
- **Zapier** compatível

---

## 🛠️ Tecnologias Utilizadas

### Backend

| Tecnologia | Versão | Descrição |
|------------|--------|-----------|
| **Node.js** | 20.x | Runtime JavaScript |
| **Express** | 4.17.3 | Framework web |
| **TypeScript** | 4.6.3 | Superset JavaScript |
| **Sequelize** | 5.22.3 | ORM para banco de dados |
| **PostgreSQL** | Latest | Banco de dados relacional |
| **Redis** | Latest | Cache e filas |
| **Bull** | 4.8.2 | Gerenciamento de filas |
| **Socket.IO** | 4.7.4 | Comunicação em tempo real |
| **Baileys** | 6.7.16 | WhatsApp Web API |
| **JWT** | 8.5.1 | Autenticação |
| **Yup** | 0.32.11 | Validação de dados |
| **Multer** | 1.4.4 | Upload de arquivos |
| **OpenAI** | 3.3.0 | Integração IA |

### Frontend

| Tecnologia | Versão | Descrição |
|------------|--------|-----------|
| **React** | 17.0.2 | Biblioteca UI |
| **Material-UI** | 4.12.3 | Componentes UI |
| **React Router** | 5.2.0 | Roteamento |
| **Axios** | 0.21.1 | Cliente HTTP |
| **Socket.IO Client** | 4.7.5 | WebSocket |
| **Formik** | 2.2.0 | Formulários |
| **Chart.js** | 3.9.1 | Gráficos |
| **React Flow** | 10.3.17 | Flow Builder |
| **i18next** | 19.8.2 | Internacionalização |
| **Zustand** | 3.7.2 | Gerenciamento de estado |

---

## 📋 Pré-requisitos

Antes de iniciar, certifique-se de ter instalado:

```bash
✅ Node.js v20.x ou superior
✅ PostgreSQL (qualquer versão recente)
✅ Redis (para cache e filas)
✅ Docker (opcional, para Redis)
✅ NPM ou Yarn
✅ Git
```

### Requisitos de Sistema

- **RAM**: Mínimo 2GB (recomendado 4GB+)
- **Armazenamento**: Mínimo 10GB livres
- **SO**: Linux (Ubuntu 20.04+), Windows 10+, macOS
- **Processador**: Dual-core ou superior

---

## 🔧 Instalação

### 1️⃣ Clone o Repositório

```bash
git clone https://github.com/seu-usuario/atendechat.git
cd atendechat
```

### 2️⃣ Configuração do Banco de Dados

#### PostgreSQL

```bash
# Acessar PostgreSQL
sudo su - postgres
psql

# Criar banco de dados e usuário
CREATE DATABASE atendechat;
CREATE USER atendechat WITH SUPERUSER INHERIT CREATEDB CREATEROLE PASSWORD 'sua_senha_segura';

# Sair do PostgreSQL
\q
exit
```

#### Redis (via Docker)

```bash
docker run --name redis-atendechat \
  -p 6379:6379 \
  --restart always \
  --detach \
  redis redis-server --requirepass sua_senha_redis
```

### 3️⃣ Configuração do Backend

```bash
cd backend
npm install --force

# Copiar arquivo de ambiente
cp .env.example .env
```

#### Editar arquivo `.env`:

```env
# Ambiente
NODE_ENV=development

# URLs
BACKEND_URL=http://localhost:8080
FRONTEND_URL=http://localhost:3000
PORT=8080
PROXY_PORT=443

# Banco de Dados
DB_DIALECT=postgres
DB_HOST=localhost
DB_PORT=5432
DB_USER=atendechat
DB_PASS=sua_senha_segura
DB_NAME=atendechat

# JWT
JWT_SECRET=chave_secreta_jwt_muito_segura_aqui
JWT_REFRESH_SECRET=chave_secreta_refresh_muito_segura_aqui

# Redis
REDIS_URI=redis://:sua_senha_redis@127.0.0.1:6379
REDIS_OPT_LIMITER_MAX=1
REGIS_OPT_LIMITER_DURATION=3000

# Limites
USER_LIMIT=10
CONNECTIONS_LIMIT=5
CLOSED_SEND_BY_ME=true

# Gerencianet (Pagamentos PIX)
GERENCIANET_SANDBOX=false
GERENCIANET_CLIENT_ID=seu_client_id
GERENCIANET_CLIENT_SECRET=seu_client_secret
GERENCIANET_PIX_CERT=certificado.p12
GERENCIANET_PIX_KEY=sua_chave_pix

# Email (SMTP)
MAIL_HOST=smtp.gmail.com
MAIL_USER=seu@email.com
MAIL_PASS=sua_senha_app
MAIL_FROM=seu@email.com
MAIL_PORT=465
```

#### Executar migrations e seeds:

```bash
npx sequelize db:migrate
npx sequelize db:seed:all
```

#### Compilar TypeScript:

```bash
npm run build
```

### 4️⃣ Configuração do Frontend

```bash
cd ../frontend
npm install --force

# Copiar arquivo de ambiente
cp .env.example .env
```

#### Editar arquivo `.env`:

```env
REACT_APP_BACKEND_URL=http://localhost:8080
REACT_APP_HOURS_CLOSE_TICKETS_AUTO=24
```

---

## 🚀 Executando o Projeto

### Modo Desenvolvimento

#### Terminal 1 - Backend:
```bash
cd backend
npm run dev:server
# ou
npm run watch  # (watch para recompilar TypeScript)
# Em outro terminal:
npm start
```

#### Terminal 2 - Frontend:
```bash
cd frontend
npm start
```

**Acessar aplicação:**
- Frontend: http://localhost:3000
- Backend: http://localhost:8080

**Credenciais padrão:**
- Email: `admin@atendechat.com`
- Senha: `admin123`

### Modo Produção

Consulte a seção [Implantação em Produção](#-implantação-em-produção).

---

## 📱 Como Usar

### 1. Primeiro Acesso

1. Acesse `http://localhost:3000`
2. Faça login com as credenciais padrão
3. **Altere a senha** imediatamente
4. Configure os dados da empresa

### 2. Conectar WhatsApp

1. Acesse **Conexões** no menu lateral
2. Clique em **Adicionar WhatsApp**
3. Preencha o nome da conexão
4. Escaneie o **QR Code** com seu WhatsApp
5. Aguarde a confirmação de conexão

### 3. Configurar Atendimento

1. Acesse **Filas** e crie suas filas de atendimento
2. Acesse **Usuários** e adicione atendentes
3. Vincule atendentes às filas
4. Configure mensagens rápidas em **Respostas Rápidas**

### 4. Criar Bot (Flow Builder)

1. Acesse **Flows**
2. Clique em **Novo Flow**
3. Arraste e conecte os nós visualmente
4. Configure as ações de cada nó
5. Ative o flow na conexão desejada

### 5. Criar Campanha

1. Acesse **Campanhas**
2. Clique em **Nova Campanha**
3. Importe contatos (Excel/CSV)
4. Configure a mensagem
5. Agende ou envie imediatamente

---

## 📦 Implantação em Produção

### Usando PM2 (Recomendado)

#### 1. Instalar PM2

```bash
npm install -g pm2
```

#### 2. Build das aplicações

```bash
# Backend
cd backend
npm install --force
npm run build
npx sequelize db:migrate

# Frontend
cd ../frontend
npm install --force
npm run build
```

#### 3. Configurar PM2

**Backend (ecosystem.config.js):**
```javascript
module.exports = {
  apps: [{
    name: 'atendechat-backend',
    script: 'dist/server.js',
    cwd: '/home/deploy/atendechat/backend',
    instances: 2,
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production'
    }
  }]
};
```

**Frontend:**
```bash
pm2 serve frontend/build 3000 --name atendechat-frontend --spa
```

#### 4. Iniciar serviços

```bash
# Backend
cd backend
pm2 start ecosystem.config.js

# Frontend  
cd ../frontend
pm2 serve build 3000 --name atendechat-frontend --spa

# Salvar configuração
pm2 save
pm2 startup
```

### Usando Nginx (Proxy Reverso)

```nginx
# /etc/nginx/sites-available/atendechat

# Frontend
server {
    listen 80;
    server_name seu-dominio.com;

    root /home/deploy/atendechat/frontend/build;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://localhost:8080;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}

# Backend
server {
    listen 8080;
    server_name api.seu-dominio.com;

    location / {
        proxy_pass http://localhost:8080;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

#### Ativar configuração:
```bash
sudo ln -s /etc/nginx/sites-available/atendechat /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### SSL com Let's Encrypt

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d seu-dominio.com -d api.seu-dominio.com
```

---

## 🔄 Atualização do Sistema

### Produção com PM2

```bash
cd /home/deploy/atendechat

# Parar serviços
pm2 stop atendechat-backend atendechat-frontend

# Atualizar código
git pull origin main

# Backend
cd backend
npm install --force
npm run build
npx sequelize db:migrate

# Frontend
cd ../frontend
npm install --force
npm run build

# Reiniciar serviços
pm2 restart atendechat-backend atendechat-frontend
pm2 save
```

---

## 🔐 Segurança

### Recomendações

- ✅ Altere **todas as senhas padrão**
- ✅ Use **senhas fortes** (mínimo 16 caracteres)
- ✅ Mantenha `JWT_SECRET` e `JWT_REFRESH_SECRET` **seguros**
- ✅ Use **HTTPS** em produção (SSL/TLS)
- ✅ Configure **firewall** (UFW/iptables)
- ✅ Mantenha sistema **atualizado**
- ✅ Faça **backups regulares**
- ✅ Restrinja acesso ao **banco de dados**
- ✅ Use variáveis de ambiente para **senhas**

### Firewall (UFW)

```bash
sudo ufw allow 22/tcp      # SSH
sudo ufw allow 80/tcp      # HTTP
sudo ufw allow 443/tcp     # HTTPS
sudo ufw enable
```

---

## 🗄️ Backup e Restauração

### Backup do PostgreSQL

```bash
# Backup
pg_dump -U atendechat -d atendechat -F c -b -v -f backup_$(date +%Y%m%d).dump

# Restauração
pg_restore -U atendechat -d atendechat -v backup_20241001.dump
```

### Backup de Arquivos

```bash
# Criar backup completo
tar -czf atendechat_backup_$(date +%Y%m%d).tar.gz \
  /home/deploy/atendechat \
  --exclude='node_modules' \
  --exclude='dist'
```

---

## 🐛 Troubleshooting

### Problemas Comuns

#### 1. Erro de conexão com banco de dados

```bash
# Verificar se PostgreSQL está rodando
sudo systemctl status postgresql

# Reiniciar PostgreSQL
sudo systemctl restart postgresql
```

#### 2. Erro de conexão com Redis

```bash
# Verificar container Redis
docker ps | grep redis

# Reiniciar Redis
docker restart redis-atendechat
```

#### 3. WhatsApp não conecta

- Verifique se o QR Code foi escaneado corretamente
- Limpe o cache do navegador
- Verifique logs do backend: `pm2 logs atendechat-backend`
- Reinicie o serviço: `pm2 restart atendechat-backend`

#### 4. Erro de compilação TypeScript

```bash
cd backend
rm -rf dist node_modules
npm install --force
npm run build
```

#### 5. Frontend não carrega

```bash
cd frontend
rm -rf build node_modules
npm install --force
npm run build
```

---

## 📚 Documentação Adicional

### Arquivos de Documentação

- [README.md](README.md) - Este arquivo
- [PLATAFORMA_BOTS_WHATSAPP_CENTRALIZADA.md](PLATAFORMA_BOTS_WHATSAPP_CENTRALIZADA.md) - Guia de implementação de bots
- [MANUTENCAO_CONEXAO_WHATSAPP.md](MANUTENCAO_CONEXAO_WHATSAPP.md) - Manutenção de conexões

### API Documentation

A documentação completa da API REST está disponível em:
- Desenvolvimento: `http://localhost:8080/api-docs`
- Produção: `https://api.seu-dominio.com/api-docs`

### Principais Endpoints

```
POST   /auth/signup          - Criar conta
POST   /auth/login           - Login
POST   /whatsapp             - Criar conexão WhatsApp
GET    /tickets              - Listar tickets
POST   /messages             - Enviar mensagem
GET    /contacts             - Listar contatos
POST   /campaigns            - Criar campanha
GET    /dashboard            - Dados do dashboard
```

---

## 🤝 Contribuindo

Contribuições são sempre bem-vindas! Para contribuir:

1. Faça um Fork do projeto
2. Crie uma branch para sua feature (`git checkout -b feature/MinhaFeature`)
3. Commit suas mudanças (`git commit -m 'Adiciona MinhaFeature'`)
4. Push para a branch (`git push origin feature/MinhaFeature`)
5. Abra um Pull Request

---

## 📝 Roadmap

- [ ] Suporte a WhatsApp Business API oficial
- [ ] Integração com Instagram Direct
- [ ] Integração com Facebook Messenger
- [ ] Integração com Telegram
- [ ] App mobile (React Native)
- [ ] Reconhecimento de voz (Speech-to-Text)
- [ ] Análise de sentimentos com IA
- [ ] CRM integrado
- [ ] Módulo de vendas
- [ ] Assinatura de documentos
- [ ] Videochamadas

---

## 📄 Licença

Este projeto está sob a licença **MIT**. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

---

## 👥 Suporte

### Canais de Suporte

- 📧 **Email**: suporte@atendechat.com
- 💬 **WhatsApp**: (00) 00000-0000
- 🌐 **Site**: https://atendechat.com
- 📖 **Wiki**: https://wiki.atendechat.com
- 💬 **Discord**: https://discord.gg/atendechat

### Reportar Problemas

Encontrou um bug? [Abra uma issue](https://github.com/seu-usuario/atendechat/issues/new)

---

## 🌟 Agradecimentos

Agradecimentos especiais a todos que contribuíram para este projeto:

- Equipe de desenvolvimento Atendechat
- Comunidade open source
- Todos os contribuidores

---

<div align="center">

**Desenvolvido com ❤️ pela equipe [Atendechat](https://atendechat.com)**

⭐ Se este projeto foi útil, considere dar uma estrela no repositório!

</div>

---

## 📊 Estatísticas do Projeto

```
📁 Total de arquivos: 500+
💻 Linhas de código: 50.000+
🔧 Commits: 1.000+
👥 Contribuidores: 10+
⭐ Stars: XXX
🍴 Forks: XXX
```

---

## 🔗 Links Úteis

- [Instalador Automático](https://github.com/atendechat-org/instalador)
- [Documentação da API](https://docs.atendechat.com)
- [Vídeos Tutoriais](https://youtube.com/@atendechat)
- [Blog](https://blog.atendechat.com)
- [Status do Sistema](https://status.atendechat.com)

---

**Versão:** 6.0.0 | **Última atualização:** Outubro 2024
