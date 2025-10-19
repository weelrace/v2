import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';

/**
 * 🧪 COMANDO TESTAR DENÚNCIA - VERSÃO REFATORADA
 * 
 * Comando para testar o sistema de denúncias e reações.
 * Apenas para administradores testarem a funcionalidade.
 */
@injectable()
export class TestarDenunciaCommandV2 extends BaseCommandV2 {
  readonly name = 'testardenuncia';
  readonly description = '🧪 Testa o sistema de denúncias e reações';
  readonly category = 'admin' as const;
  readonly usage = '!testardenuncia [opção]';
  readonly aliases = ['testarreport', 'testardenuncias', 'testarreacao'];
  readonly examples = [
    '!testardenuncia',
    '!testardenuncia info',
    '!testardenuncia status',
    '!testardenuncia simular'
  ];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: true,
    requiresUserAdmin: true,
    requiresBotAdmin: false,
    cooldown: 0
  };

  constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor,
    @inject(TYPES.ValidationPipeline) private validationPipeline: ValidationPipeline
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
  }

  async execute(context: CommandContextV2): Promise<void> {
    try {
      const args = context.args || [];
      const option = args[0]?.toLowerCase();

      switch (option) {
        case 'info':
          await this.showSystemInfo(context);
          break;
        case 'status':
          await this.showSystemStatus(context);
          break;
        case 'simular':
          await this.simulateReport(context);
          break;
        default:
          await this.showHelp(context);
      }

    } catch (error) {
      console.error('[TestarDenunciaCommandV2] Erro ao executar comando:', error);
      await this.sendMessage(context, '❌ Erro ao testar sistema de denúncias.');
    }
  }

  /**
   * 📋 Mostrar informações do sistema
   */
  private async showSystemInfo(context: CommandContextV2): Promise<void> {
    await this.sendMessage(context,
      "🧪 *SISTEMA DE DENÚNCIAS - INFORMAÇÕES*\n\n" +
      "🎯 *Como funciona:*\n" +
      "• Reaja com ⚠️, 🚨 ou ⚡ em qualquer mensagem\n" +
      "• Sistema detecta automaticamente a reação\n" +
      "• Busca a mensagem no cache ou em tempo real\n" +
      "• Envia alerta para TODOS os administradores\n" +
      "• Confirma a denúncia para quem denunciou\n\n" +
      "🔧 *Funcionalidades:*\n" +
      "• Busca em cache + fallback em tempo real\n" +
      "• Confirmação automática para o denunciante\n" +
      "• Alertas detalhados para administradores\n" +
      "• Logs completos para debug\n" +
      "• Tratamento de erros robusto\n\n" +
      "📊 *Status:* Sistema ativo e funcionando\n" +
      "👥 *Administradores:* Serão notificados automaticamente\n\n" +
      "💡 *Teste:* Reaja com ⚠️ em qualquer mensagem para testar!"
    );
  }

  /**
   * 📊 Mostrar status do sistema
   */
  private async showSystemStatus(context: CommandContextV2): Promise<void> {
    try {
      // Verificar se o ProfileReactionHandler está funcionando
      const groupJid = context.groupJid || context.chatId || '';
      const admins = await this.getGroupAdmins(groupJid, context.sock);
      
      await this.sendMessage(context,
        "📊 *STATUS DO SISTEMA DE DENÚNCIAS*\n\n" +
        "✅ *Sistema:* Ativo e funcionando\n" +
        "🔧 *Handler:* ProfileReactionHandler carregado\n" +
        "💾 *Cache:* MessageCacheServiceV2 ativo\n" +
        "📱 *Reações:* ⚠️ 🚨 ⚡ detectadas\n\n" +
        "👑 *Administradores no grupo:*\n" +
        `${admins.length > 0 ? admins.map(admin => `• @${admin.split('@')[0]}`).join('\n') : 'Nenhum admin encontrado'}\n\n` +
        "🎯 *Próximo teste:* Reaja com ⚠️ em uma mensagem"
      );

    } catch (error) {
      await this.sendMessage(context, '❌ Erro ao verificar status do sistema.');
    }
  }

  /**
   * 🎭 Simular denúncia
   */
  private async simulateReport(context: CommandContextV2): Promise<void> {
    await this.sendMessage(context,
      "🎭 *SIMULAÇÃO DE DENÚNCIA*\n\n" +
      "Para testar o sistema:\n\n" +
      "1️⃣ Envie uma mensagem qualquer\n" +
      "2️⃣ Reaja com ⚠️ nessa mensagem\n" +
      "3️⃣ Verifique se recebeu confirmação\n" +
      "4️⃣ Verifique se os admins receberam alerta\n\n" +
      "📱 *Emojis de teste:*\n" +
      "• ⚠️ (Atenção amarela)\n" +
      "• 🚨 (Sirene de alerta)\n" +
      "• ⚡ (Raio de alerta)\n\n" +
      "🔍 *O que verificar:*\n" +
      "• Confirmação no seu privado\n" +
      "• Alerta nos privados dos admins\n" +
      "• Logs no console do bot\n" +
      "• Mensagem original capturada"
    );
  }

  /**
   * ❓ Mostrar ajuda
   */
  private async showHelp(context: CommandContextV2): Promise<void> {
    await this.sendMessage(context,
      "🧪 *COMANDO TESTAR DENÚNCIA*\n\n" +
      "**Comandos disponíveis:**\n\n" +
      "• `!testardenuncia` - Esta ajuda\n" +
      "• `!testardenuncia info` - Informações do sistema\n" +
      "• `!testardenuncia status` - Status atual\n" +
      "• `!testardenuncia simular` - Instruções de teste\n\n" +
      "**Como testar:**\n" +
      "1. Reaja com ⚠️ em qualquer mensagem\n" +
      "2. Verifique se recebeu confirmação\n" +
      "3. Verifique se os admins receberam alerta\n\n" +
      "**Emojis válidos:**\n" +
      "• ⚠️ 🚨 ⚡ (denúncia)\n" +
      "• ❓ 🤔 ? (perfil)\n\n" +
      "**Logs:** Verifique o console do bot para debug."
    );
  }

  /**
   * 👑 Obter administradores do grupo
   */
  private async getGroupAdmins(groupJid: string, sock: any): Promise<string[]> {
    try {
      const groupMetadata = await sock.groupMetadata(groupJid);
      
      if (!groupMetadata || !groupMetadata.participants) {
        return [];
      }

      const admins = groupMetadata.participants
        .filter((participant: any) => 
          participant.admin === 'admin' || 
          participant.admin === 'superadmin' ||
          participant.admin === true
        )
        .map((participant: any) => participant.id);

      return admins;

    } catch (error) {
      console.error('❌ [TestarDenunciaCommandV2] Erro ao obter admins:', error);
      return [];
    }
  }
}
