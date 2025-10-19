# ⚠️ COMO USAR O SISTEMA DE ADVERTÊNCIAS

## 🎯 **FUNCIONALIDADE IMPLEMENTADA COM SUCESSO!**

O sistema de advertências agora aceita **advertências sem motivo obrigatório**! 🎉

## 📋 **Formas de Usar o Comando**

### 1. **Advertir com motivo personalizado**
```bash
!adv @usuario motivo específico
```
**Exemplo:**
```
!adv @João Spam no grupo
!adv @Maria Linguagem inadequada
!adv @Pedro Desrespeito às regras
```

### 2. **Advertir sem motivo (NOVO!)** ⭐
```bash
!adv @usuario
```
**Exemplo:**
```
!adv @João
!adv @Maria
!adv @Pedro
```
*Usa automaticamente o motivo: "Advertência aplicada pelo administrador"*

### 3. **Advertir por citação**
```bash
!adv (citando mensagem)
```
**Exemplo:**
- Citar uma mensagem e usar `!adv` sem mencionar usuário

### 4. **Ver advertências de um usuário**
```bash
!avisos @usuario
```
**Exemplo:**
```
!avisos @João
!avisos @Maria
```

## 🔄 **Fluxo de Funcionamento**

### **Advertência 1/3:**
```
⚠️ ADVERTÊNCIA REGISTRADA

👤 @usuario
📊 Advertências: 1/3
📝 Motivo: [motivo especificado ou padrão]

⚠️ Atenção: Faltam 2 advertência(s) para banimento automático.

⏰ Expiração: 2 meses
👑 Admin: Admin

💬 [nome], você recebeu uma advertência!
```

### **Advertência 2/3:**
```
⚠️ ADVERTÊNCIA REGISTRADA

👤 @usuario
📊 Advertências: 2/3
📝 Motivo: [motivo especificado ou padrão]

⚠️ Atenção: Faltam 1 advertência(s) para banimento automático.

⏰ Expiração: 2 meses
👑 Admin: Admin

💬 [nome], você recebeu uma advertência!
```

### **Advertência 3/3 (BANIMENTO AUTOMÁTICO):**
```
🚨 BANIMENTO AUTOMÁTICO!

👤 @usuario
⚠️ Advertências: 3/3
📝 Motivo: [motivo especificado ou padrão]

🔴 STATUS: Usuário banido automaticamente por atingir o limite de advertências!

⏰ Expiração: 2 meses
👑 Admin: Admin

💬 [nome], você foi banido automaticamente!
```

## 📊 **Consultar Advertências**

### **Usuário sem advertências:**
```
✅ USUÁRIO SEM ADVERTÊNCIAS

👤 Usuário: @usuario
📊 Advertências: 0/3

🎉 Este usuário não possui advertências registradas.
⏰ Expiração: N/A
👑 Status: Limpo
```

### **Usuário com advertências:**
```
⚠️ AVISOS DO USUÁRIO

👤 Usuário: @usuario
📊 Total: 2/3 advertências
🚨 Nível de Risco: MÉDIO

📋 HISTÓRICO DE ADVERTÊNCIAS:

1. Advertência aplicada pelo administrador
   📅 01/10/2025 às 18:42:51
   👑 Admin: Admin

2. Spam no grupo - motivo personalizado
   📅 01/10/2025 às 18:42:51
   👑 Admin: Admin

📊 RESUMO:
• Advertências ativas: 2
• Advertências expiradas: 0
• Faltam: 1 para banimento

⚠️ STATUS: Usuário com advertências ativas
```

## 🎯 **Exemplos Práticos**

### **Cenário 1: Advertência rápida**
```
Admin: !adv @João
Bot: ⚠️ ADVERTÊNCIA REGISTRADA
     👤 @João
     📊 Advertências: 1/3
     📝 Motivo: Advertência aplicada pelo administrador
     ⚠️ Atenção: Faltam 2 advertência(s) para banimento automático.
```

### **Cenário 2: Advertência com motivo**
```
Admin: !adv @Maria Linguagem inadequada
Bot: ⚠️ ADVERTÊNCIA REGISTRADA
     👤 @Maria
     📊 Advertências: 1/3
     📝 Motivo: Linguagem inadequada
     ⚠️ Atenção: Faltam 2 advertência(s) para banimento automático.
```

### **Cenário 3: Consultar advertências**
```
Admin: !avisos @Pedro
Bot: ⚠️ AVISOS DO USUÁRIO
     👤 Usuário: @Pedro
     📊 Total: 2/3 advertências
     🚨 Nível de Risco: MÉDIO
     [histórico completo...]
```

## 🔧 **Comandos Disponíveis**

| Comando | Descrição | Exemplo |
|---------|-----------|---------|
| `!adv @usuario` | Advertir sem motivo | `!adv @João` |
| `!adv @usuario motivo` | Advertir com motivo | `!adv @João Spam` |
| `!adv` (citando) | Advertir por citação | Citar + `!adv` |
| `!avisos @usuario` | Ver advertências | `!avisos @João` |
| `!advertir @usuario` | Alias para !adv | `!advertir @João` |
| `!warn @usuario` | Alias para !adv | `!warn @João` |

## ⚙️ **Configurações do Sistema**

- **Limite:** 3 advertências
- **Expiração:** 2 meses
- **Banimento:** Automático na 3ª advertência
- **Permissões:** Apenas administradores
- **Grupos:** Funciona apenas em grupos

## 🎉 **Status Final**

**✅ SISTEMA 100% FUNCIONAL!**

- ✅ Advertências com motivo personalizado
- ✅ Advertências sem motivo obrigatório ⭐
- ✅ Consulta de advertências
- ✅ Sistema de banimento automático
- ✅ Mensagens personalizadas
- ✅ Validações de permissão
- ✅ Compilação TypeScript sem erros

**Agora você pode usar `!adv @usuario` sem precisar especificar motivo!** 🎯

---

*Implementação concluída em: 2025-10-01*  
*Status: ✅ FUNCIONALIDADE IMPLEMENTADA COM SUCESSO*
