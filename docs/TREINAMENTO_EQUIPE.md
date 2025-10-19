# 📚 GUIA DE TREINAMENTO - SISTEMA AMANDA BOT

## 🎯 **VISÃO GERAL**

Este guia fornece treinamento completo para a equipe sobre o sistema Amanda Bot refatorado, incluindo validações, monitoramento e backup.

---

## 📋 **ÍNDICE**

1. [Sistema de Validação](#sistema-de-validação)
2. [Monitoramento em Tempo Real](#monitoramento-em-tempo-real)
3. [Sistema de Backup](#sistema-de-backup)
4. [Comandos Administrativos](#comandos-administrativos)
5. [Troubleshooting](#troubleshooting)
6. [Boas Práticas](#boas-práticas)

---

## 🔧 **SISTEMA DE VALIDAÇÃO**

### **O que é o ValidationPipeline?**

O ValidationPipeline é um sistema centralizado que valida todos os comandos antes da execução, garantindo:
- ✅ Integridade dos dados
- ✅ Permissões corretas
- ✅ Recuperação automática
- ✅ Logs detalhados

### **Como funciona?**

```typescript
// Em cada comando administrativo
const validation = await this.validationPipeline.validate(context, {
  group: true,        // Valida se é grupo
  member: true,      // Valida se membro existe
  admin: true,       // Valida se é admin
  blacklist: true,   // Valida se não está na blacklist
  command: 'banir'   // Valida se comando está habilitado
});

if (!validation.ok) {
  await this.handleError(context, null, validation.reason!);
  return;
}
```

### **Tipos de Validação:**

1. **Validação de Grupo** - Verifica se o grupo existe e tem dados completos
2. **Validação de Membro** - Verifica se o usuário existe no grupo
3. **Validação de Admin** - Verifica se o usuário é administrador
4. **Validação de Blacklist** - Verifica se o usuário não está bloqueado
5. **Validação de Comando** - Verifica se o comando está habilitado

---

## 📊 **MONITORAMENTO EM TEMPO REAL**

### **Comando !systemstatus**

Use o comando `!systemstatus` para visualizar:
- 📈 Status do sistema
- 📊 Métricas de performance
- 🚨 Alertas ativos
- 📋 Estatísticas de uso

### **Tipos de Alertas:**

1. **🟡 LOW** - Avisos informativos
2. **🟠 MEDIUM** - Problemas que precisam atenção
3. **🔴 HIGH** - Problemas críticos
4. **🚨 CRITICAL** - Falhas que param o sistema

### **Métricas Monitoradas:**

- **Taxa de sucesso** de comandos
- **Tempo de resposta** médio
- **Falhas de validação** por grupo
- **Uso de recursos** (memória, CPU)
- **Grupos e usuários** ativos

---

## 💾 **SISTEMA DE BACKUP**

### **Comando !backup**

#### **Criar Backup:**
```
!backup criar
```
- Cria backup completo do sistema
- Comprime dados para economizar espaço
- Salva em diretório local

#### **Listar Backups:**
```
!backup listar
```
- Mostra todos os backups disponíveis
- Exibe data, tamanho e coleções
- Ordena por data (mais recente primeiro)

#### **Restaurar Backup:**
```
!backup restaurar <backup_id>
```
- Restaura dados de um backup específico
- ⚠️ **ATENÇÃO:** Sobrescreve dados atuais
- Use com cuidado em produção

#### **Status do Backup:**
```
!backup status
```
- Mostra status do serviço de backup
- Próximo backup agendado
- Total de backups criados

### **Backup Automático:**

- **Frequência:** A cada 24 horas
- **Retenção:** 10 backups mais recentes
- **Compressão:** Gzip nível 6
- **Coleções:** Todas as coleções do sistema

---

## 🛠️ **COMANDOS ADMINISTRATIVOS**

### **Comandos Atualizados (79 comandos):**

Todos os comandos administrativos agora usam o ValidationPipeline:

#### **Comandos de Moderação:**
- `!banir` - Banir usuários
- `!desbanir` - Desbanir usuários
- `!remover` - Remover do grupo
- `!blacklist` - Gerenciar blacklist

#### **Comandos de Configuração:**
- `!autosticker` - Toggle auto-sticker
- `!antilink` - Configurar anti-link
- `!bemvindo` - Configurar boas-vindas
- `!despedida` - Configurar despedidas

#### **Comandos de Estatísticas:**
- `!dados` - Dados do grupo
- `!stats` - Estatísticas gerais
- `!ranking` - Ranking de usuários
- `!topativos` - Usuários mais ativos

### **Validações Automáticas:**

Todos os comandos agora validam automaticamente:
- ✅ Se o usuário é admin
- ✅ Se o grupo existe
- ✅ Se o comando está habilitado
- ✅ Se o usuário não está na blacklist

---

## 🔍 **TROUBLESHOOTING**

### **Problemas Comuns:**

#### **1. Comando não funciona:**
- Verifique se o usuário é admin
- Verifique se o comando está habilitado no grupo
- Use `!systemstatus` para verificar alertas

#### **2. Dados incorretos:**
- O sistema tem recuperação automática
- Use `!backup status` para verificar backups
- Dados são sincronizados automaticamente

#### **3. Performance lenta:**
- Use `!systemstatus` para verificar métricas
- Verifique alertas de uso de recursos
- Sistema tem cache inteligente

### **Logs e Debugging:**

#### **Logs de Validação:**
- Todos os comandos geram logs
- Logs são salvos em `validation_logs`
- TTL de 30 dias para limpeza automática

#### **Logs de Sistema:**
- Métricas salvas em `system_metrics`
- Alertas salvos em `system_alerts`
- Logs de comandos em `commandlogs_v2`

---

## ✅ **BOAS PRÁTICAS**

### **Para Administradores:**

1. **Use o comando `!systemstatus` regularmente**
   - Verifique métricas de performance
   - Monitore alertas ativos
   - Acompanhe uso de recursos

2. **Faça backups regulares**
   - Use `!backup criar` antes de mudanças importantes
   - Mantenha backups em local seguro
   - Teste restauração periodicamente

3. **Monitore alertas**
   - Resolva alertas HIGH e CRITICAL imediatamente
   - Investigue alertas MEDIUM
   - Use alertas LOW para monitoramento

### **Para Desenvolvedores:**

1. **Sempre use ValidationPipeline**
   ```typescript
   const validation = await this.validationPipeline.validate(context, {
     group: true,
     member: true,
     admin: true,
     blacklist: true,
     command: 'nome_do_comando'
   });
   ```

2. **Trate erros adequadamente**
   ```typescript
   if (!validation.ok) {
     await this.handleError(context, null, validation.reason!);
     return;
   }
   ```

3. **Use logs para debugging**
   - Logs são automáticos
   - Use níveis apropriados
   - Inclua contexto relevante

### **Para Operações:**

1. **Monitore métricas diariamente**
   - Taxa de sucesso > 95%
   - Tempo de resposta < 2s
   - Uso de memória < 80%

2. **Configure alertas adequadamente**
   - Email para alertas críticos
   - WhatsApp para emergências
   - Webhook para integração

3. **Mantenha backups atualizados**
   - Backup diário automático
   - Teste restauração mensal
   - Mantenha 10 backups recentes

---

## 🚀 **PRÓXIMOS PASSOS**

### **Fase 5 - Produção:**
1. ✅ Sistema de backup implementado
2. ✅ Sistema de notificações implementado
3. ✅ Comandos de gerenciamento criados
4. ✅ Guias de treinamento criados
5. ⏳ Deploy em produção

### **Monitoramento Contínuo:**
- Use `!systemstatus` diariamente
- Monitore alertas em tempo real
- Faça backups antes de mudanças
- Mantenha documentação atualizada

---

## 📞 **SUPORTE**

### **Em caso de problemas:**

1. **Verifique logs** com `!systemstatus`
2. **Consulte este guia** para soluções
3. **Use comandos de backup** se necessário
4. **Contate a equipe técnica** para problemas críticos

### **Comandos de Emergência:**

- `!systemstatus` - Status completo do sistema
- `!backup status` - Status dos backups
- `!backup listar` - Listar backups disponíveis
- `!backup restaurar <id>` - Restaurar backup (emergência)

---

**📅 Última atualização:** 2024-12-19  
**👨‍💻 Desenvolvido por:** Amanda Bot Team  
**🔗 Versão:** 2.0 - Sistema Refatorado
