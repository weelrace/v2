import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';

/**
 * 👑 COMANDO ADDADMIN - VERSÃO REFATORADA
 * 
 * Promove usuários a administradores do bot.
 * Funcionalidade exclusiva do dono do bot.
 */
@injectable()
export class AddAdminCommandV2 extends BaseCommandV2 {
  readonly name = 'addadmin';
  readonly description = 'Promove usuários a administradores do bot';
  readonly category = 'owner' as const;
  readonly usage = '!addadmin @usuario [nome]';
  readonly aliases = ['promoveradmin', 'addadm', 'promover'];
  readonly examples = [
    '!addadmin @5511999999999',
    '!addadmin @5511999999999 João Silva',
    '!addadmin 5511999999999@s.whatsapp.net'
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
          text: '❌ *ACESSO NEGADO*\n\nApenas o dono do bot pode promover usuários a administradores.\n\n📱 *Dono oficial:* +5521967233931'
        });
        return;
      }

      if (!args || args.length < 1) {
        await sock.sendMessage(remoteJid, {
          text: '❌ *USO INCORRETO*\n\nUso: !addadmin @usuario [nome]\n\nExemplos:\n• !addadmin @5511999999999\n• !addadmin @5511999999999 João Silva\n• !addadmin 5511999999999@s.whatsapp.net'
        });
        return;
      }

      let targetUserId = (args && args[0]);
      const adminName = (args || []).slice(1).join(' ') || 'Nome não informado';
      
      // Processar ID do usuário
      targetUserId = this.processUserId(targetUserId);
      
      // Verificar se o usuário já é admin
      const isAlreadyAdmin = await this.checkIfAlreadyAdmin(targetUserId);
      if (isAlreadyAdmin) {
        await sock.sendMessage(remoteJid, {
          text: '⚠️ *AVISO*\n\nEste usuário já é administrador do bot.\n\n💡 Use `!admins` para ver a lista de administradores.'
        });
        return;
      }

      // Verificar se está tentando promover o próprio dono
      if (targetUserId === userJid) {
        await sock.sendMessage(remoteJid, {
          text: '❌ *ERRO*\n\nVocê já é o dono do bot! Não precisa se promover a administrador.'
        });
        return;
      }

      // Promover usuário
      const result = await this.promoteUser(targetUserId, adminName, userJid);
      
      if (result.success) {
        await sock.sendMessage(remoteJid, {
          text: `✅ *SUCESSO*\n\nUsuário promovido a administrador com sucesso!\n\n👤 *Nome:* ${adminName}\n📱 *ID:* ${targetUserId.split('@')[0]}\n👑 *Promovido por:* ${userJid.split('@')[0]}\n📅 *Data:* ${new Date().toLocaleString('pt-BR')}\n\n🎉 *Privilégios concedidos:*\n• Acesso a comandos administrativos\n• Gerenciamento de grupos\n• Moderação avançada\n• Estatísticas detalhadas`
        });
      } else {
        await sock.sendMessage(remoteJid, {
          text: `❌ *ERRO*\n\nFalha ao promover usuário.\n\n🔍 *Detalhes:* ${result.error}\n\n💡 Verifique se o ID está correto e tente novamente.`
        });
      }

    } catch (error) {
      console.error('[AddAdminCommandV2] Erro:', error);
      await context.sock.sendMessage(context.messageInfo.key.remoteJid!, {
        text: '❌ Erro interno ao promover usuário.\n\n🔧 Se o problema persistir, chama o meu criador: +55 21 6723-3931'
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

  private async checkIfAlreadyAdmin(userId: string): Promise<boolean> {
    // Simular verificação se já é admin
    // Em implementação real, verificar no banco de dados
    const existingAdmins = [
      '5521967233931@s.whatsapp.net', // Dono
      '5511999999999@s.whatsapp.net'  // Admin existente
    ];
    
    return existingAdmins.includes(userId || '');
  }

  private async promoteUser(userId: string, name: string, promotedBy: string): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      // Simular promoção
      // Em implementação real, salvar no banco de dados
      
      // Simular validação
      if (!userId || userId.length < 10) {
        return {
          success: false,
          error: 'ID de usuário inválido'
        };
      }

      // Simular sucesso
      console.log(`[AddAdminCommandV2] Usuário promovido: ${userId} (${name}) por ${promotedBy}`);
      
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
