import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { UserServiceV2 } from '@/services/v2/UserServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';

/**
 * 🔐 PERMISSION MANAGER V2
 * 
 * Gerenciador centralizado de permissões para o sistema V2.
 * Controla acesso a comandos, funcionalidades e recursos.
 * 
 * @author Wellington
 * @version 2.0.0
 * @since 2024-01-15
 */

export interface PermissionResult {
  allowed: boolean;
  reason?: string;
  requiredLevel?: string;
  userLevel?: string;
  cooldownRemaining?: number;
}

export interface PermissionContext {
  userId: string;
  groupId?: string;
  commandName: string;
  isGroupMessage: boolean;
  isUserAdmin?: boolean;
  isBotAdmin?: boolean;
  userLevel?: string;
}

export interface CommandPermissions {
  level: 'member' | 'admin' | 'owner' | 'bot';
  requiresGroup: boolean;
  requiresUserAdmin: boolean;
  requiresBotAdmin: boolean;
  cooldown: number;
  maxUsagePerHour?: number;
  maxUsagePerDay?: number;
  blacklistedGroups?: string[];
  whitelistedGroups?: string[];
  customCheck?: (context: PermissionContext) => Promise<boolean>;
}

@injectable()
export class PermissionManagerV2 {
  private readonly cooldowns = new Map<string, number>();
  private readonly usageCounts = new Map<string, { hour: number; day: number; lastReset: Date }>();

  constructor(
    @inject(TYPES.GroupServiceV2) private groupService: GroupServiceV2,
    @inject(TYPES.UserServiceV2) private userService: UserServiceV2,
    @inject(TYPES.PerformanceMonitor) private performanceMonitor: PerformanceMonitor
  ) {}

  /**
   * 🔍 Verifica se o usuário tem permissão para executar um comando
   */
  public async checkPermission(
    context: PermissionContext,
    permissions: CommandPermissions
  ): Promise<PermissionResult> {
    const startTime = process.hrtime.bigint();

    try {
      // 1. Verificar nível básico
      const levelCheck = await this.checkLevel(context, permissions);
      if (!levelCheck.allowed) {
        return levelCheck;
      }

      // 2. Verificar se é grupo quando necessário
      if (permissions.requiresGroup && !context.isGroupMessage) {
        return {
          allowed: false,
          reason: 'Este comando só pode ser usado em grupos',
          requiredLevel: permissions.level
        };
      }

      // 3. Verificar permissões de administrador
      const adminCheck = await this.checkAdminPermissions(context, permissions);
      if (!adminCheck.allowed) {
        return adminCheck;
      }

      // 4. Verificar cooldown
      const cooldownCheck = this.checkCooldown(context, permissions);
      if (!cooldownCheck.allowed) {
        return cooldownCheck;
      }

      // 5. Verificar limites de uso
      const usageCheck = await this.checkUsageLimits(context, permissions);
      if (!usageCheck.allowed) {
        return usageCheck;
      }

      // 6. Verificar grupos blacklist/whitelist
      const groupCheck = await this.checkGroupRestrictions(context, permissions);
      if (!groupCheck.allowed) {
        return groupCheck;
      }

      // 7. Verificação customizada
      if (permissions.customCheck) {
        const customCheck = await permissions.customCheck(context);
        if (!customCheck) {
          return {
            allowed: false,
            reason: 'Falha na verificação customizada de permissão',
            requiredLevel: permissions.level
          };
        }
      }

      return {
        allowed: true,
        userLevel: context.userLevel || 'member'
      };

    } finally {
      this.performanceMonitor.recordExecutionTime('PermissionManagerV2.checkPermission', startTime);
    }
  }

  /**
   * 🎯 Verifica o nível de permissão do usuário
   */
  private async checkLevel(
    context: PermissionContext,
    permissions: CommandPermissions
  ): Promise<PermissionResult> {
    const userLevel = await this.getUserLevel(context);
    const requiredLevel = permissions.level;

    const levelHierarchy = {
      'member': 1,
      'admin': 2,
      'owner': 3,
      'bot': 4
    };

    const userLevelValue = levelHierarchy[userLevel as keyof typeof levelHierarchy] || 0;
    const requiredLevelValue = levelHierarchy[requiredLevel as keyof typeof levelHierarchy] || 0;

    if (userLevelValue < requiredLevelValue) {
      return {
        allowed: false,
        reason: `Nível de permissão insuficiente. Necessário: ${requiredLevel}, Atual: ${userLevel}`,
        requiredLevel,
        userLevel
      };
    }

    return { allowed: true, userLevel };
  }

  /**
   * 👑 Verifica permissões de administrador
   */
  private async checkAdminPermissions(
    context: PermissionContext,
    permissions: CommandPermissions
  ): Promise<PermissionResult> {
    // Verificar se precisa ser admin do usuário
    if (permissions.requiresUserAdmin && context.isGroupMessage) {
      if (!context.isUserAdmin) {
        return {
          allowed: false,
          reason: 'Você precisa ser administrador do grupo para usar este comando',
          requiredLevel: permissions.level
        };
      }
    }

    // Verificar se precisa ser admin do bot
    if (permissions.requiresBotAdmin && context.isGroupMessage) {
      if (!context.isBotAdmin) {
        return {
          allowed: false,
          reason: 'O bot precisa ser administrador do grupo para usar este comando',
          requiredLevel: permissions.level
        };
      }
    }

    return { allowed: true };
  }

  /**
   * ⏱️ Verifica cooldown do comando - DESABILITADO PARA EXECUÇÃO LIVRE
   */
  private checkCooldown(
    context: PermissionContext,
    permissions: CommandPermissions
  ): PermissionResult {
    // 🚀 COOLDOWN COMPLETAMENTE DESABILITADO - SEMPRE PERMITIR
    console.log('🚀 [PermissionManagerV2] ⚡ EXECUÇÃO LIVRE ATIVADA - SEM COOLDOWN');
    return { allowed: true };
  }

  /**
   * 📊 Verifica limites de uso por hora/dia
   */
  private async checkUsageLimits(
    context: PermissionContext,
    permissions: CommandPermissions
  ): Promise<PermissionResult> {
    if (!permissions.maxUsagePerHour && !permissions.maxUsagePerDay) {
      return { allowed: true };
    }

    const usageKey = `${context.userId}:${context.commandName}`;
    const now = new Date();
    const usage = this.usageCounts.get(usageKey) || { hour: 0, day: 0, lastReset: now };

    // Reset contadores se necessário
    if (now.getTime() - usage.lastReset.getTime() > 24 * 60 * 60 * 1000) {
      usage.day = 0;
      usage.hour = 0;
      usage.lastReset = now;
    } else if (now.getTime() - usage.lastReset.getTime() > 60 * 60 * 1000) {
      usage.hour = 0;
    }

    // Verificar limite por hora
    if (permissions.maxUsagePerHour && usage.hour >= permissions.maxUsagePerHour) {
      return {
        allowed: false,
        reason: `Limite de uso por hora atingido (${permissions.maxUsagePerHour} usos)`
      };
    }

    // Verificar limite por dia
    if (permissions.maxUsagePerDay && usage.day >= permissions.maxUsagePerDay) {
      return {
        allowed: false,
        reason: `Limite de uso por dia atingido (${permissions.maxUsagePerDay} usos)`
      };
    }

    // Incrementar contadores
    usage.hour++;
    usage.day++;
    this.usageCounts.set(usageKey, usage);

    return { allowed: true };
  }

  /**
   * 🚫 Verifica restrições de grupo
   */
  private async checkGroupRestrictions(
    context: PermissionContext,
    permissions: CommandPermissions
  ): Promise<PermissionResult> {
    if (!context.isGroupMessage || !context.groupId) {
      return { allowed: true };
    }

    // Verificar blacklist
    if (permissions.blacklistedGroups?.includes(context.groupId)) {
      return {
        allowed: false,
        reason: 'Este comando está desabilitado neste grupo'
      };
    }

    // Verificar whitelist
    if (permissions.whitelistedGroups && !permissions.whitelistedGroups.includes(context.groupId)) {
      return {
        allowed: false,
        reason: 'Este comando só pode ser usado em grupos específicos'
      };
    }

    return { allowed: true };
  }

  /**
   * 👤 Obtém o nível do usuário
   */
  private async getUserLevel(context: PermissionContext): Promise<string> {
    if (context.userLevel) {
      return context.userLevel;
    }

    try {
      const user = await this.userService.getUserByJid(context.userId);
      return user?.level || 'member';
    } catch (error) {
      console.warn(`⚠️ [PermissionManagerV2] Erro ao obter nível do usuário:`, error);
      return 'member';
    }
  }

  /**
   * 🧹 Limpa cooldowns expirados
   */
  public cleanExpiredCooldowns(): void {
    const now = Date.now();
    const expiredKeys: string[] = [];

    for (const [key, lastUsed] of this.cooldowns.entries()) {
      if (now - lastUsed > 24 * 60 * 60 * 1000) { // 24 horas
        expiredKeys.push(key);
      }
    }

    expiredKeys.forEach(key => this.cooldowns.delete(key));
  }

  /**
   * 📊 Obtém estatísticas de permissões
   */
  public getStats(): any {
    return {
      activeCooldowns: this.cooldowns.size,
      activeUsageCounts: this.usageCounts.size,
      memoryUsage: process.memoryUsage().heapUsed
    };
  }

  /**
   * 🔄 Reseta cooldown de um usuário/comando
   */
  public resetCooldown(userId: string, commandName: string): void {
    const cooldownKey = `${userId}:${commandName}`;
    this.cooldowns.delete(cooldownKey);
  }

  /**
   * 🔄 Reseta todos os cooldowns
   */
  public resetAllCooldowns(): void {
    this.cooldowns.clear();
    this.usageCounts.clear();
  }
}
