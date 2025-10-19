import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';

/**
 * 👑 COMANDO ADMINS - VERSÃO REFATORADA
 * 
 * Lista todos os administradores do bot com informações detalhadas.
 * Funcionalidade exclusiva do dono do bot.
 */
@injectable()
export class AdminsListCommandV2 extends BaseCommandV2 {
  readonly name = 'admins';
  readonly description = 'Lista todos os administradores do bot com informações detalhadas';
  readonly category = 'owner' as const;
  readonly usage = '!admins [detalhes]';
  readonly aliases = ['listadmins', 'administradores', 'listadm'];
  readonly examples = [
    '!admins',
    '!admins detalhes',
    '!admins stats'
  ];

  readonly permissions = {
    level: 'owner' as const,
    requiresGroup: false, // Funciona em privado
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 30 segundos de cooldown
  };

  async execute(context: CommandContextV2): Promise<void> {
    try {
      const { sock, messageInfo, args } = context;
      const remoteJid = messageInfo.key.remoteJid!;
      const userJid = messageInfo.key.participant || messageInfo.key.remoteJid!;

      // Verificar se é conversa privada
      const isPrivate = !remoteJid.endsWith('@g.us');
      if (!isPrivate) {
        await sock.sendMessage(remoteJid, {
          text: '🔒 *Comando Privado*\n\nEste comando só pode ser usado em conversa privada com o bot!'
        });
        return;
      }

      // Verificar se o usuário é o dono
      const isOwner = await this.checkOwnerPermission(userJid);
      if (!isOwner) {
        await sock.sendMessage(remoteJid, {
          text: '❌ *ACESSO NEGADO*\n\nApenas o dono do bot pode ver a lista de administradores.\n\n📱 *Dono oficial:* +5521967233931'
        });
        return;
      }

      const showDetails = (args && args[0])?.toLowerCase() === 'detalhes' || (args && args[0])?.toLowerCase() === 'stats';
      
      // Obter lista de administradores
      const admins = await this.getAdminsList();
      
      if (admins.length === 0) {
        await sock.sendMessage(remoteJid, {
          text: '📋 *LISTA DE ADMINISTRADORES*\n\nNenhum administrador encontrado.\n\n💡 Use `!addadmin @usuario` para promover usuários a administradores.'
        });
        return;
      }

      // Gerar mensagem da lista
      const message = this.generateAdminsMessage(admins, showDetails);
      
      // Se a mensagem for muito longa, dividir em partes
      if (message.length > 4000) {
        const parts = this.splitMessage(message);
        for (let i = 0; i < parts.length; i++) {
          const part = parts[i];
          const header = i === 0 ? '📋 *LISTA DE ADMINISTRADORES*\n\n' : `📋 *LISTA DE ADMINISTRADORES* (Parte ${i + 1}/${parts.length})\n\n`;
          
          await sock.sendMessage(remoteJid, { text: header + part });
          
          // Pequeno delay entre mensagens
          if (i < parts.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 1000));
          }
        }
      } else {
        await sock.sendMessage(remoteJid, { text: message });
      }

    } catch (error) {
      console.error('[AdminsListCommandV2] Erro:', error);
      await context.sock.sendMessage(context.messageInfo.key.remoteJid!, {
        text: '❌ Erro interno ao listar administradores.\n\n🔧 Se o problema persistir, chama o meu criador: +55 21 6723-3931'
      });
    }
  }

  private async checkOwnerPermission(userJid: string): Promise<boolean> {
    // Verificar se é o dono oficial
    const ownerNumbers = [
      '5521967233931@s.whatsapp.net',
      '109311313363133@s.whatsapp.net'
    ];
    
    return ownerNumbers.includes(userJid);
  }

  private async getAdminsList(): Promise<Array<{
    id: string;
    name: string;
    owner: boolean;
    commands: number;
    createdAt: Date;
    lastActive: Date;
    groups: number;
    permissions: string[];
  }>> {
    // Simular lista de administradores
    // Em implementação real, buscar no banco de dados
    return [
      {
        id: '5521967233931@s.whatsapp.net',
        name: 'Dono Principal',
        owner: true,
        commands: 1234,
        createdAt: new Date('2024-01-01'),
        lastActive: new Date(),
        groups: 45,
        permissions: ['owner', 'admin', 'moderator', 'user']
      },
      {
        id: '5511999999999@s.whatsapp.net',
        name: 'Admin Teste 1',
        owner: false,
        commands: 567,
        createdAt: new Date('2024-01-15'),
        lastActive: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 horas atrás
        groups: 12,
        permissions: ['admin', 'moderator', 'user']
      },
      {
        id: '5511888888888@s.whatsapp.net',
        name: 'Admin Teste 2',
        owner: false,
        commands: 234,
        createdAt: new Date('2024-02-01'),
        lastActive: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 dia atrás
        groups: 8,
        permissions: ['admin', 'moderator', 'user']
      }
    ];
  }

  private generateAdminsMessage(admins: any[], showDetails: boolean): string {
    let message = '📋 *LISTA DE ADMINISTRADORES*\n\n';
    
    // Estatísticas gerais
    const totalAdmins = admins.length;
    const totalCommands = admins.reduce((sum: any, admin: any) => sum + admin.commands, 0);
    const totalGroups = admins.reduce((sum: any, admin: any) => sum + admin.groups, 0);
    const activeAdmins = admins.filter(admin => 
      Date.now() - admin.lastActive.getTime() < 24 * 60 * 60 * 1000
    ).length;
    
    message += `📊 *Estatísticas Gerais:*\n`;
    message += `👥 Total de administradores: ${totalAdmins}\n`;
    message += `🟢 Ativos (24h): ${activeAdmins}\n`;
    message += `⚡ Total de comandos: ${totalCommands.toLocaleString()}\n`;
    message += `🌐 Total de grupos: ${totalGroups}\n\n`;
    
    // Lista de administradores
    message += `👑 *Administradores:*\n\n`;
    
    admins.forEach((admin: any, index: any) => {
      const level = admin.owner ? '👑 DONO' : '⭐ ADMIN';
      const name = admin.name || 'Nome não disponível';
      const userId = admin.id.split('@')[0];
      const timeSinceActive = this.getTimeSince(admin.lastActive);
      
      message += `*${index + 1}. ${level}*\n`;
      message += `   👤 *Nome:* ${name}\n`;
      message += `   📱 *ID:* ${userId}\n`;
      message += `   📊 *Comandos:* ${admin.commands.toLocaleString()}\n`;
      message += `   📅 *Desde:* ${admin.createdAt.toLocaleDateString('pt-BR')}\n`;
      message += `   🕐 *Última atividade:* ${timeSinceActive}\n`;
      
      if (showDetails) {
        message += `   🌐 *Grupos:* ${admin.groups}\n`;
        message += `   🔑 *Permissões:* ${admin.permissions.join(', ')}\n`;
      }
      
      message += `\n`;
    });
    
    // Comandos disponíveis
    message += `💡 *Comandos disponíveis:*\n`;
    message += `• \`!addadmin @usuario\` - Promover a admin\n`;
    message += `• \`!rmadmin @usuario\` - Rebaixar de admin\n`;
    message += `• \`!admins detalhes\` - Ver informações detalhadas\n`;
    
    return message;
  }

  private getTimeSince(date: Date): string {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    
    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (minutes < 60) {
      return `${minutes} min atrás`;
    } else if (hours < 24) {
      return `${hours}h atrás`;
    } else {
      return `${days} dias atrás`;
    }
  }

  private splitMessage(message: string): string[] {
    const maxLength = 3500; // Deixar espaço para header
    const parts: string[] = [];
    
    let currentPart = '';
    const lines = message.split('\n');
    
    for (const line of lines) {
      if (currentPart.length + line.length + 1 > maxLength) {
        if (currentPart.length > 0) {
          parts.push(currentPart.trim());
          currentPart = '';
        }
      }
      currentPart += line + '\n';
    }
    
    if (currentPart.length > 0) {
      parts.push(currentPart.trim());
    }
    
    return parts;
  }
}
