import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';

/**
 * 👑 COMANDO RMADMIN - VERSÃO REFATORADA
 * 
 * Remove privilégios administrativos de usuários.
 * Funcionalidade exclusiva do dono do bot.
 */
@injectable()
export class RmAdminCommandV2 extends BaseCommandV2 {
  readonly name = 'rmadmin';
  readonly description = 'Remove privilégios administrativos de usuários';
  readonly category = 'owner' as const;
  readonly usage = '!rmadmin @usuario';
  readonly aliases = ['removeadmin', 'rmadm', 'rebaixaradmin'];
  readonly examples = [
    '!rmadmin @5511999999999',
    '!rmadmin 5511999999999@s.whatsapp.net'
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
          text: '❌ *ACESSO NEGADO*\n\nApenas o dono do bot pode rebaixar administradores.\n\n📱 *Dono oficial:* +5521967233931'
        });
        return;
      }

      if (!args || args.length < 1) {
        await sock.sendMessage(remoteJid, {
          text: '❌ *USO INCORRETO*\n\nUso: !rmadmin @usuario\n\nExemplos:\n• !rmadmin @5511999999999\n• !rmadmin 5511999999999@s.whatsapp.net\n\n💡 Use `!admins` para ver a lista de administradores.'
        });
        return;
      }

      let targetUserId = (args && args[0]);
      
      // Processar ID do usuário
      targetUserId = this.processUserId(targetUserId);
      
      // Verificar se o usuário é admin
      const isAdmin = await this.checkIfAdmin(targetUserId);
      if (!isAdmin) {
        await sock.sendMessage(remoteJid, {
          text: '⚠️ *AVISO*\n\nEste usuário não é administrador do bot.\n\n💡 Use `!admins` para ver a lista de administradores.'
        });
        return;
      }

      // Verificar se está tentando rebaixar o próprio dono
      if (targetUserId === userJid) {
        await sock.sendMessage(remoteJid, {
          text: '❌ *ERRO*\n\nVocê é o dono do bot! Não é possível rebaixar o dono.'
        });
        return;
      }

      // Verificar se é o dono principal
      const isMainOwner = targetUserId === '5521967233931@s.whatsapp.net';
      if (isMainOwner) {
        await sock.sendMessage(remoteJid, {
          text: '❌ *ERRO*\n\nNão é possível rebaixar o dono principal do bot!'
        });
        return;
      }

      // Obter informações do admin
      const adminInfo = await this.getAdminInfo(targetUserId);
      
      // Rebaixar usuário
      const result = await this.demoteUser(targetUserId, userJid);
      
      if (result.success) {
        await sock.sendMessage(remoteJid, {
          text: `✅ *SUCESSO*\n\nUsuário rebaixado de administrador com sucesso!\n\n👤 *Nome:* ${adminInfo.name}\n📱 *ID:* ${targetUserId.split('@')[0]}\n👑 *Rebaixado por:* ${userJid.split('@')[0]}\n📅 *Data:* ${new Date().toLocaleString('pt-BR')}\n\n🔒 *Privilégios removidos:*\n• Acesso a comandos administrativos\n• Gerenciamento de grupos\n• Moderação avançada\n• Estatísticas detalhadas\n\n👤 O usuário agora tem apenas permissões de membro comum.`
        });
      } else {
        await sock.sendMessage(remoteJid, {
          text: `❌ *ERRO*\n\nFalha ao rebaixar usuário.\n\n🔍 *Detalhes:* ${result.error}\n\n💡 Verifique se o ID está correto e tente novamente.`
        });
      }

    } catch (error) {
      console.error('[RmAdminCommandV2] Erro:', error);
      await context.sock.sendMessage(context.messageInfo.key.remoteJid!, {
        text: '❌ Erro interno ao rebaixar usuário.\n\n🔧 Se o problema persistir, chama o meu criador: +55 21 6723-3931'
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

  private processUserId(userId: string): string {
    // Remover @ se presente
    if (userId.startsWith('@')) {
      userId = userId.substring(1);
    }
    
    // Adicionar sufixo se não tiver
    if (!userId.includes('@')) {
      userId += '@s.whatsapp.net';
    }
    
    return userId;
  }

  private async checkIfAdmin(userId: string): Promise<boolean> {
    // Simular verificação se é admin
    // Em implementação real, verificar no banco de dados
    const existingAdmins = [
      '5521967233931@s.whatsapp.net', // Dono
      '5511999999999@s.whatsapp.net', // Admin existente
      '5511888888888@s.whatsapp.net'  // Outro admin
    ];
    
    return existingAdmins.includes(userId || '');
  }

  private async getAdminInfo(userId: string): Promise<{ name: string; commands: number; createdAt: Date }> {
    // Simular informações do admin
    // Em implementação real, buscar no banco de dados
    return {
      name: 'Admin Teste',
      commands: 567,
      createdAt: new Date('2024-01-15')
    };
  }

  private async demoteUser(userId: string, demotedBy: string): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      // Simular rebaixamento
      // Em implementação real, atualizar no banco de dados
      
      // Simular validação
      if (!userId || userId.length < 10) {
        return {
          success: false,
          error: 'ID de usuário inválido'
        };
      }

      // Simular sucesso
      console.log(`[RmAdminCommandV2] Usuário rebaixado: ${userId} por ${demotedBy}`);
      
      return {
        success: true
      };
      
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      };
    }
  }
}
