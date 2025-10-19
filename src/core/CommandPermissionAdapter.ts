/**
 * 🔄 COMMAND PERMISSION ADAPTER
 * 
 * Adaptador para converter permissões antigas para o formato V2.
 */

import { CommandPermissions } from './BaseCommandV2';

/**
 * 📋 Interface para permissões antigas
 */
interface OldPermissions {
  level: 'member' | 'admin' | 'owner';
  requiresGroup: boolean;
  requiresUserAdmin: boolean;
  requiresBotAdmin: boolean;
  cooldown: number;
}

/**
 * 🔄 Converte permissões antigas para novas
 */
export function convertOldPermissions(oldPerms: OldPermissions): CommandPermissions {
  return {
    level: oldPerms.level,
    requiresGroup: oldPerms.requiresGroup,
    requiresUserAdmin: oldPerms.requiresUserAdmin,
    requiresBotAdmin: oldPerms.requiresBotAdmin,
    cooldown: oldPerms.cooldown
  };
}
