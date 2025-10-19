# Sistema de Análise de Dados - Grupos e Usuários
## Bot WhatsApp - Relatórios e Estatísticas Avançadas

---

## 📋 Índice
1. [Visão Geral](#visão-geral)
2. [Dados Disponíveis](#dados-disponíveis)
3. [Relatórios de Grupos](#relatórios-de-grupos)
4. [Relatórios de Usuários](#relatórios-de-usuários)
5. [Rankings e Classificações](#rankings-e-classificações)
6. [Análise de Atividade](#análise-de-atividade)
7. [Comandos de Relatórios](#comandos-de-relatórios)
8. [Dashboard em Tempo Real](#dashboard-em-tempo-real)
9. [Exemplos Práticos](#exemplos-práticos)

---

## 🔍 Visão Geral

Com o novo sistema de banco de dados PostgreSQL + Redis, você terá acesso a **dados extremamente detalhados** sobre:

- ✅ **Atividade de grupos** em tempo real
- ✅ **Rankings** de usuários mais ativos
- ✅ **Estatísticas** de comandos e mensagens
- ✅ **Análise de comportamento** dos membros
- ✅ **Relatórios** de performance do bot
- ✅ **Métricas** de engajamento
- ✅ **Histórico completo** de ações
- ✅ **Tendências** e padrões de uso

---

## 📊 Dados Disponíveis

### **1. Dados de Grupos**
```typescript
interface GroupAnalytics {
    // Informações básicas
    id: string
    name: string
    totalParticipants: number
    totalCommands: number
    totalMessages: number
    createdAt: Date
    lastActivity: Date
    
    // Estatísticas de atividade
    commands24h: number
    commands7d: number
    commands30d: number
    messages24h: number
    messages7d: number
    messages30d: number
    
    // Distribuição de usuários
    admins: number
    members: number
    newMembers24h: number
    leftMembers24h: number
    
    // Performance
    successRate: number
    avgResponseTime: number
    mostUsedCommands: CommandStats[]
    topUsers: UserStats[]
}
```

### **2. Dados de Usuários**
```typescript
interface UserAnalytics {
    // Informações básicas
    id: string
    name: string
    totalCommands: number
    totalMessages: number
    joinedAt: Date
    lastActivity: Date
    
    // Atividade por período
    commands24h: number
    commands7d: number
    commands30d: number
    messages24h: number
    messages7d: number
    messages30d: number
    
    // Comportamento
    favoriteCommands: string[]
    avgCommandsPerDay: number
    activityPattern: ActivityPattern
    warnings: number
    isAdmin: boolean
    
    // Engajamento
    responseRate: number
    commandSuccessRate: number
    participationScore: number
}
```

### **3. Dados de Comandos**
```typescript
interface CommandAnalytics {
    commandName: string
    totalExecutions: number
    successRate: number
    avgExecutionTime: number
    totalExecutionTime: number
    uniqueUsers: number
    mostActiveUsers: UserStats[]
    executionTrend: TrendData[]
    errorRate: number
    commonErrors: string[]
}
```

---

## 📈 Relatórios de Grupos

### **1. Relatório de Atividade do Grupo**
```typescript
// src/services/analytics.service.ts
export class AnalyticsService {
    private prisma: PrismaClient

    async getGroupActivityReport(groupId: string, days: number = 30): Promise<GroupActivityReport> {
        const since = new Date()
        since.setDate(since.getDate() - days)

        // Dados básicos do grupo
        const group = await this.prisma.group.findUnique({
            where: { id: groupId },
            include: {
                participants: {
                    where: { isActive: true },
                    include: { user: true }
                }
            }
        })

        // Comandos executados no período
        const commands = await this.prisma.groupCommandLog.findMany({
            where: {
                groupId,
                executedAt: { gte: since }
            },
            include: { user: true }
        })

        // Eventos do grupo no período
        const events = await this.prisma.groupEventLog.findMany({
            where: {
                groupId,
                createdAt: { gte: since }
            }
        })

        // Estatísticas de comandos
        const commandStats = await this.prisma.groupCommandLog.groupBy({
            by: ['commandName'],
            where: { groupId, executedAt: { gte: since } },
            _count: { commandName: true },
            _avg: { executionTimeMs: true },
            _sum: { executionTimeMs: true }
        })

        // Top usuários por comandos
        const topUsers = await this.prisma.groupCommandLog.groupBy({
            by: ['userId'],
            where: { groupId, executedAt: { gte: since }, success: true },
            _count: { userId: true },
            orderBy: { _count: { userId: 'desc' } },
            take: 10
        })

        // Calcular métricas
        const totalCommands = commands.length
        const successfulCommands = commands.filter(c => c.success).length
        const successRate = totalCommands > 0 ? (successfulCommands / totalCommands) * 100 : 0
        const avgExecutionTime = commands.length > 0 
            ? commands.reduce((sum, c) => sum + (c.executionTimeMs || 0), 0) / commands.length 
            : 0

        // Eventos por tipo
        const eventsByType = events.reduce((acc, event) => {
            acc[event.eventType] = (acc[event.eventType] || 0) + 1
            return acc
        }, {} as Record<string, number>)

        return {
            group: {
                id: group.id,
                name: group.name,
                totalParticipants: group.totalParticipants,
                admins: group.participants.filter(p => p.isAdmin).length,
                members: group.participants.filter(p => !p.isAdmin).length
            },
            period: {
                days,
                startDate: since,
                endDate: new Date()
            },
            activity: {
                totalCommands,
                successfulCommands,
                successRate,
                avgExecutionTime,
                commandsPerDay: totalCommands / days,
                mostActiveDay: this.getMostActiveDay(commands)
            },
            commands: commandStats.map(stat => ({
                name: stat.commandName,
                count: stat._count.commandName,
                avgTime: stat._avg.executionTimeMs,
                totalTime: stat._sum.executionTimeMs
            })),
            events: eventsByType,
            topUsers: await this.getTopUsersDetails(topUsers)
        }
    }
}
```

### **2. Relatório de Crescimento do Grupo**
```typescript
async getGroupGrowthReport(groupId: string, days: number = 30): Promise<GroupGrowthReport> {
    const since = new Date()
    since.setDate(since.getDate() - days)

    // Eventos de entrada e saída
    const joinEvents = await this.prisma.groupEventLog.findMany({
        where: {
            groupId,
            eventType: 'user_joined',
            createdAt: { gte: since }
        },
        orderBy: { createdAt: 'asc' }
    })

    const leaveEvents = await this.prisma.groupEventLog.findMany({
        where: {
            groupId,
            eventType: 'user_left',
            createdAt: { gte: since }
        },
        orderBy: { createdAt: 'asc' }
    })

    // Crescimento diário
    const dailyGrowth = this.calculateDailyGrowth(joinEvents, leaveEvents, days)

    // Tendências
    const growthTrend = this.calculateGrowthTrend(dailyGrowth)
    const retentionRate = this.calculateRetentionRate(joinEvents, leaveEvents)

    return {
        groupId,
        period: { days, startDate: since, endDate: new Date() },
        growth: {
            totalJoins: joinEvents.length,
            totalLeaves: leaveEvents.length,
            netGrowth: joinEvents.length - leaveEvents.length,
            retentionRate,
            dailyGrowth,
            growthTrend
        },
        insights: this.generateGrowthInsights(dailyGrowth, growthTrend, retentionRate)
    }
}
```

---

## 👥 Relatórios de Usuários

### **1. Perfil Completo do Usuário**
```typescript
async getUserProfile(userId: string, groupId?: string): Promise<UserProfile> {
    // Dados básicos do usuário
    const user = await this.prisma.user.findUnique({
        where: { id: userId }
    })

    // Participações em grupos
    const groupParticipations = await this.prisma.groupParticipant.findMany({
        where: { userId, isActive: true },
        include: {
            group: { select: { id: true, name: true } }
        }
    })

    // Estatísticas de comandos (todos os grupos ou grupo específico)
    const commandStats = await this.prisma.groupCommandLog.groupBy({
        by: ['commandName'],
        where: {
            userId,
            ...(groupId && { groupId }),
            executedAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } // 30 dias
        },
        _count: { commandName: true },
        _avg: { executionTimeMs: true },
        orderBy: { _count: { commandName: 'desc' } }
    })

    // Atividade por dia da semana
    const activityByDay = await this.getActivityByDayOfWeek(userId, groupId)

    // Horários mais ativos
    const activityByHour = await this.getActivityByHour(userId, groupId)

    // Comandos favoritos
    const favoriteCommands = commandStats.slice(0, 5).map(stat => ({
        command: stat.commandName,
        count: stat._count.commandName,
        avgTime: stat._avg.executionTimeMs
    }))

    // Score de participação
    const participationScore = this.calculateParticipationScore(userId, groupId)

    return {
        user: {
            id: user.id,
            name: user.name,
            totalCommands: user.commands,
            isOwner: user.owner,
            isAdmin: user.admin
        },
        groups: groupParticipations.map(p => ({
            id: p.group.id,
            name: p.group.name,
            isAdmin: p.isAdmin,
            totalCommands: p.totalCommands,
            totalMessages: p.totalMessages,
            joinedAt: p.joinedAt
        })),
        activity: {
            favoriteCommands,
            activityByDay,
            activityByHour,
            participationScore,
            avgCommandsPerDay: this.calculateAvgCommandsPerDay(userId, groupId),
            mostActiveGroup: this.getMostActiveGroup(userId)
        }
    }
}
```

### **2. Ranking de Usuários**
```typescript
async getUserRankings(groupId: string, period: '24h' | '7d' | '30d' = '30d'): Promise<UserRanking[]> {
    const days = period === '24h' ? 1 : period === '7d' ? 7 : 30
    const since = new Date()
    since.setDate(since.getDate() - days)

    // Ranking por comandos
    const commandRanking = await this.prisma.groupCommandLog.groupBy({
        by: ['userId'],
        where: {
            groupId,
            executedAt: { gte: since },
            success: true
        },
        _count: { userId: true },
        _avg: { executionTimeMs: true },
        orderBy: { _count: { userId: 'desc' } }
    })

    // Ranking por mensagens
    const messageRanking = await this.prisma.groupParticipant.findMany({
        where: { groupId, isActive: true },
        select: {
            userId: true,
            totalMessages: true,
            lastActivity: true
        },
        orderBy: { totalMessages: 'desc' }
    })

    // Combinar rankings
    const rankings = commandRanking.map((cmd, index) => {
        const user = messageRanking.find(m => m.userId === cmd.userId)
        return {
            position: index + 1,
            userId: cmd.userId,
            commandCount: cmd._count.userId,
            messageCount: user?.totalMessages || 0,
            avgExecutionTime: cmd._avg.executionTimeMs,
            lastActivity: user?.lastActivity,
            score: this.calculateUserScore(cmd._count.userId, user?.totalMessages || 0)
        }
    })

    // Buscar nomes dos usuários
    const userIds = rankings.map(r => r.userId)
    const users = await this.prisma.user.findMany({
        where: { id: { in: userIds } },
        select: { id: true, name: true }
    })

    return rankings.map(ranking => ({
        ...ranking,
        userName: users.find(u => u.id === ranking.userId)?.name || 'Desconhecido'
    }))
}
```

---

## 🏆 Rankings e Classificações

### **1. Top Grupos Mais Ativos**
```typescript
async getTopActiveGroups(limit: number = 10, period: '24h' | '7d' | '30d' = '7d'): Promise<TopGroup[]> {
    const days = period === '24h' ? 1 : period === '7d' ? 7 : 30
    const since = new Date()
    since.setDate(since.getDate() - days)

    const groups = await this.prisma.group.findMany({
        where: { isActive: true },
        include: {
            commandsLog: {
                where: { executedAt: { gte: since } },
                select: { success: true, executionTimeMs: true }
            },
            participants: {
                where: { isActive: true },
                select: { isAdmin: true }
            }
        },
        orderBy: [
            { totalCommands: 'desc' },
            { lastActivity: 'desc' }
        ],
        take: limit
    })

    return groups.map((group, index) => {
        const commands = group.commandsLog
        const successRate = commands.length > 0 
            ? (commands.filter(c => c.success).length / commands.length) * 100 
            : 0
        const avgExecutionTime = commands.length > 0
            ? commands.reduce((sum, c) => sum + (c.executionTimeMs || 0), 0) / commands.length
            : 0

        return {
            position: index + 1,
            id: group.id,
            name: group.name,
            totalCommands: group.totalCommands,
            commandsInPeriod: commands.length,
            successRate,
            avgExecutionTime,
            totalParticipants: group.totalParticipants,
            admins: group.participants.filter(p => p.isAdmin).length,
            lastActivity: group.lastActivity,
            activityScore: this.calculateGroupActivityScore(commands.length, successRate, group.totalParticipants)
        }
    })
}
```

### **2. Comandos Mais Populares**
```typescript
async getMostPopularCommands(limit: number = 10, period: '24h' | '7d' | '30d' = '7d'): Promise<PopularCommand[]> {
    const days = period === '24h' ? 1 : period === '7d' ? 7 : 30
    const since = new Date()
    since.setDate(since.getDate() - days)

    const commands = await this.prisma.groupCommandLog.groupBy({
        by: ['commandName'],
        where: { executedAt: { gte: since } },
        _count: { commandName: true },
        _avg: { executionTimeMs: true },
        _sum: { executionTimeMs: true },
        orderBy: { _count: { commandName: 'desc' } },
        take: limit
    })

    // Calcular estatísticas adicionais
    const commandStats = await Promise.all(commands.map(async (cmd) => {
        const uniqueUsers = await this.prisma.groupCommandLog.groupBy({
            by: ['userId'],
            where: {
                commandName: cmd.commandName,
                executedAt: { gte: since }
            },
            _count: { userId: true }
        })

        const successRate = await this.prisma.groupCommandLog.groupBy({
            by: ['success'],
            where: {
                commandName: cmd.commandName,
                executedAt: { gte: since }
            },
            _count: { success: true }
        })

        const totalExecutions = successRate.reduce((sum, s) => sum + s._count.success, 0)
        const successfulExecutions = successRate.find(s => s.success)?._count.success || 0
        const successRatePercent = totalExecutions > 0 ? (successfulExecutions / totalExecutions) * 100 : 0

        return {
            command: cmd.commandName,
            totalExecutions: cmd._count.commandName,
            uniqueUsers: uniqueUsers.length,
            avgExecutionTime: cmd._avg.executionTimeMs,
            totalExecutionTime: cmd._sum.executionTimeMs,
            successRate: successRatePercent,
            popularityScore: this.calculatePopularityScore(cmd._count.commandName, uniqueUsers.length, successRatePercent)
        }
    }))

    return commandStats
}
```

---

## 📊 Análise de Atividade

### **1. Padrões de Atividade por Horário**
```typescript
async getActivityPatterns(groupId: string, days: number = 30): Promise<ActivityPatterns> {
    const since = new Date()
    since.setDate(since.getDate() - days)

    // Atividade por hora do dia
    const hourlyActivity = await this.prisma.$queryRaw`
        SELECT 
            EXTRACT(HOUR FROM executed_at) as hour,
            COUNT(*) as command_count
        FROM group_commands_log 
        WHERE group_id = ${groupId} 
        AND executed_at >= ${since}
        GROUP BY EXTRACT(HOUR FROM executed_at)
        ORDER BY hour
    `

    // Atividade por dia da semana
    const dailyActivity = await this.prisma.$queryRaw`
        SELECT 
            EXTRACT(DOW FROM executed_at) as day_of_week,
            COUNT(*) as command_count
        FROM group_commands_log 
        WHERE group_id = ${groupId} 
        AND executed_at >= ${since}
        GROUP BY EXTRACT(DOW FROM executed_at)
        ORDER BY day_of_week
    `

    // Tendência de crescimento
    const growthTrend = await this.prisma.$queryRaw`
        SELECT 
            DATE(executed_at) as date,
            COUNT(*) as command_count
        FROM group_commands_log 
        WHERE group_id = ${groupId} 
        AND executed_at >= ${since}
        GROUP BY DATE(executed_at)
        ORDER BY date
    `

    return {
        hourly: hourlyActivity,
        daily: dailyActivity,
        trend: growthTrend,
        insights: this.generateActivityInsights(hourlyActivity, dailyActivity, growthTrend)
    }
}
```

### **2. Análise de Usuários Inativos**
```typescript
async getInactiveUsers(groupId: string, daysInactive: number = 7): Promise<InactiveUser[]> {
    const threshold = new Date()
    threshold.setDate(threshold.getDate() - daysInactive)

    const inactiveUsers = await this.prisma.groupParticipant.findMany({
        where: {
            groupId,
            isActive: true,
            lastActivity: { lt: threshold }
        },
        include: {
            user: { select: { id: true, name: true } }
        },
        orderBy: { lastActivity: 'asc' }
    })

    return inactiveUsers.map(participant => ({
        userId: participant.userId,
        userName: participant.user.name || 'Desconhecido',
        lastActivity: participant.lastActivity,
        daysInactive: Math.floor((Date.now() - participant.lastActivity.getTime()) / (1000 * 60 * 60 * 24)),
        totalCommands: participant.totalCommands,
        totalMessages: participant.totalMessages,
        isAdmin: participant.isAdmin
    }))
}
```

---

## 🎮 Comandos de Relatórios

### **1. Comando de Estatísticas do Grupo**
```typescript
// src/commands/analytics.functions.commands.ts
export async function statsCommand(client: WASocket, botInfo: Bot, message: Message, group: Group) {
    const analyticsService = new AnalyticsService()
    
    // Gerar relatório de 7 dias
    const report = await analyticsService.getGroupActivityReport(group.id, 7)
    
    const statsText = `
📊 *ESTATÍSTICAS DO GRUPO - 7 DIAS*

👥 *Participantes:*
• Total: ${report.group.totalParticipants}
• Admins: ${report.group.admins}
• Membros: ${report.group.members}

⚡ *Atividade:*
• Comandos: ${report.activity.totalCommands}
• Taxa de sucesso: ${report.activity.successRate.toFixed(1)}%
• Tempo médio: ${report.activity.avgExecutionTime.toFixed(0)}ms
• Comandos/dia: ${report.activity.commandsPerDay.toFixed(1)}

🏆 *Top Comandos:*
${report.commands.slice(0, 5).map((cmd, i) => 
    `${i + 1}. *${cmd.name}* - ${cmd.count}x`
).join('\n')}

👑 *Top Usuários:*
${report.topUsers.slice(0, 5).map((user, i) => 
    `${i + 1}. ${user.userName} - ${user.commandCount} comandos`
).join('\n')}
    `

    await waUtil.replyText(client, group.id, statsText, message.wa_message)
}
```

### **2. Comando de Ranking de Usuários**
```typescript
export async function rankingCommand(client: WASocket, botInfo: Bot, message: Message, group: Group) {
    const analyticsService = new AnalyticsService()
    
    // Obter ranking de 30 dias
    const ranking = await analyticsService.getUserRankings(group.id, '30d')
    
    const rankingText = `
🏆 *RANKING DE USUÁRIOS - 30 DIAS*

${ranking.slice(0, 10).map((user, i) => {
    const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '🏅'
    return `${medal} *${i + 1}º* ${user.userName}
   📊 ${user.commandCount} comandos | 💬 ${user.messageCount} mensagens
   ⭐ Score: ${user.score.toFixed(1)}`
}).join('\n\n')}

📈 *Período:* Últimos 30 dias
⏰ *Atualizado:* ${new Date().toLocaleString('pt-BR')}
    `

    await waUtil.replyText(client, group.id, rankingText, message.wa_message)
}
```

### **3. Comando de Usuários Inativos**
```typescript
export async function inativosCommand(client: WASocket, botInfo: Bot, message: Message, group: Group) {
    if (!message.isGroupAdmin) {
        throw new Error(botTexts.permission.admin_group_only)
    }

    const analyticsService = new AnalyticsService()
    const inactiveUsers = await analyticsService.getInactiveUsers(group.id, 7)
    
    if (inactiveUsers.length === 0) {
        await waUtil.replyText(client, group.id, 
            "✅ Todos os membros estão ativos! Nenhum usuário inativo nos últimos 7 dias.", 
            message.wa_message
        )
        return
    }

    const inactiveText = `
😴 *USUÁRIOS INATIVOS - 7 DIAS*

${inactiveUsers.slice(0, 10).map(user => {
    const days = user.daysInactive
    const status = days > 30 ? '🔴' : days > 14 ? '🟡' : '🟢'
    return `${status} *${user.userName}*
   📅 ${days} dias inativo
   📊 ${user.totalCommands} comandos | 💬 ${user.totalMessages} mensagens`
}).join('\n\n')}

${inactiveUsers.length > 10 ? `\n... e mais ${inactiveUsers.length - 10} usuários` : ''}
    `

    await waUtil.replyText(client, group.id, inactiveText, message.wa_message)
}
```

---

## 📱 Dashboard em Tempo Real

### **1. Métricas em Tempo Real**
```typescript
// src/services/realtime-dashboard.service.ts
export class RealtimeDashboardService {
    private redis: Redis
    private analyticsService: AnalyticsService

    constructor() {
        this.redis = new Redis(process.env.REDIS_URL!)
        this.analyticsService = new AnalyticsService()
    }

    async getRealtimeMetrics(groupId: string): Promise<RealtimeMetrics> {
        // Comandos nas últimas 24h
        const commands24h = await this.analyticsService.getCommandCount(groupId, 1)
        
        // Usuários ativos nas últimas 24h
        const activeUsers24h = await this.analyticsService.getActiveUsersCount(groupId, 1)
        
        // Comandos por hora (últimas 24h)
        const hourlyCommands = await this.analyticsService.getHourlyCommands(groupId, 1)
        
        // Top comandos hoje
        const topCommandsToday = await this.analyticsService.getTopCommands(groupId, 1, 5)
        
        // Status do bot
        const botStatus = await this.getBotStatus()

        return {
            groupId,
            timestamp: new Date(),
            metrics: {
                commands24h,
                activeUsers24h,
                hourlyCommands,
                topCommandsToday,
                botStatus
            },
            trends: await this.calculateTrends(groupId)
        }
    }

    // WebSocket para atualizações em tempo real
    async subscribeToGroupUpdates(groupId: string, callback: (metrics: RealtimeMetrics) => void) {
        const channel = `group:${groupId}:updates`
        
        this.redis.subscribe(channel)
        this.redis.on('message', (channel, message) => {
            if (channel === `group:${groupId}:updates`) {
                const metrics = JSON.parse(message)
                callback(metrics)
            }
        })
    }
}
```

### **2. Relatório de Performance do Bot**
```typescript
async getBotPerformanceReport(days: number = 7): Promise<BotPerformanceReport> {
    const since = new Date()
    since.setDate(since.getDate() - days)

    // Estatísticas globais
    const globalStats = await this.prisma.groupCommandLog.groupBy({
        by: ['success'],
        where: { executedAt: { gte: since } },
        _count: { success: true },
        _avg: { executionTimeMs: true }
    })

    // Comandos mais usados globalmente
    const topGlobalCommands = await this.prisma.groupCommandLog.groupBy({
        by: ['commandName'],
        where: { executedAt: { gte: since } },
        _count: { commandName: true },
        orderBy: { _count: { commandName: 'desc' } },
        take: 10
    })

    // Grupos mais ativos
    const topGroups = await this.prisma.group.findMany({
        where: { isActive: true },
        include: {
            commandsLog: {
                where: { executedAt: { gte: since } },
                select: { success: true }
            }
        },
        orderBy: { totalCommands: 'desc' },
        take: 10
    })

    // Calcular métricas
    const totalCommands = globalStats.reduce((sum, stat) => sum + stat._count.success, 0)
    const successfulCommands = globalStats.find(s => s.success)?._count.success || 0
    const successRate = totalCommands > 0 ? (successfulCommands / totalCommands) * 100 : 0
    const avgExecutionTime = globalStats.length > 0 
        ? globalStats.reduce((sum, stat) => sum + (stat._avg.executionTimeMs || 0), 0) / globalStats.length 
        : 0

    return {
        period: { days, startDate: since, endDate: new Date() },
        global: {
            totalCommands,
            successfulCommands,
            successRate,
            avgExecutionTime,
            totalGroups: await this.prisma.group.count({ where: { isActive: true } }),
            totalUsers: await this.prisma.user.count()
        },
        topCommands: topGlobalCommands.map(cmd => ({
            command: cmd.commandName,
            count: cmd._count.commandName
        })),
        topGroups: topGroups.map(group => ({
            id: group.id,
            name: group.name,
            commands: group.commandsLog.length,
            successRate: group.commandsLog.length > 0 
                ? (group.commandsLog.filter(c => c.success).length / group.commandsLog.length) * 100 
                : 0
        }))
    }
}
```

---

## 🎯 Exemplos Práticos

### **Exemplo 1: Relatório Completo de Grupo**
```
📊 ESTATÍSTICAS DO GRUPO - 7 DIAS

👥 Participantes:
• Total: 45
• Admins: 3
• Membros: 42

⚡ Atividade:
• Comandos: 1,247
• Taxa de sucesso: 98.2%
• Tempo médio: 156ms
• Comandos/dia: 178.1

🏆 Top Comandos:
1. *menu* - 234x
2. *sticker* - 189x
3. *ping* - 156x
4. *info* - 98x
5. *help* - 87x

👑 Top Usuários:
1. João Silva - 89 comandos
2. Maria Santos - 76 comandos
3. Pedro Costa - 65 comandos
4. Ana Oliveira - 54 comandos
5. Carlos Lima - 43 comandos
```

### **Exemplo 2: Ranking de Usuários**
```
🏆 RANKING DE USUÁRIOS - 30 DIAS

🥇 1º João Silva
   📊 89 comandos | 💬 234 mensagens
   ⭐ Score: 95.2

🥈 2º Maria Santos
   📊 76 comandos | 💬 198 mensagens
   ⭐ Score: 87.4

🥉 3º Pedro Costa
   📊 65 comandos | 💬 156 mensagens
   ⭐ Score: 82.1

🏅 4º Ana Oliveira
   📊 54 comandos | 💬 143 mensagens
   ⭐ Score: 78.9

🏅 5º Carlos Lima
   📊 43 comandos | 💬 127 mensagens
   ⭐ Score: 74.6
```

### **Exemplo 3: Usuários Inativos**
```
😴 USUÁRIOS INATIVOS - 7 DIAS

🔴 João Silva
   📅 45 dias inativo
   📊 12 comandos | 💬 34 mensagens

🟡 Maria Santos
   📅 18 dias inativo
   📊 8 comandos | 💬 23 mensagens

🟢 Pedro Costa
   📅 5 dias inativo
   📊 15 comandos | 💬 41 mensagens
```

---

## 🚀 Conclusão

Com o novo sistema de banco de dados, você terá acesso a **dados extremamente detalhados** e **relatórios avançados** sobre:

- ✅ **Atividade de grupos** em tempo real
- ✅ **Rankings** e classificações de usuários
- ✅ **Estatísticas** de comandos e performance
- ✅ **Análise de comportamento** e padrões
- ✅ **Relatórios** personalizáveis por período
- ✅ **Dashboard** em tempo real
- ✅ **Métricas** de engajamento e retenção
- ✅ **Insights** automáticos e tendências

O sistema oferece **visibilidade completa** sobre o uso do bot, permitindo **tomada de decisões** baseada em dados reais e **otimização contínua** da experiência dos usuários.
