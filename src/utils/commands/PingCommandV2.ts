import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';

/**
 * 🏓 COMANDO PING - VERSÃO SIMPLIFICADA
 * 
 * Comando simples que responde apenas com PONG e raquete.
 * Removidas todas as informações de latência, memória e status.
 */
export class PingCommandV2 extends BaseCommandV2 {
  readonly name = 'ping';
  readonly description = 'Responde com PONG e raquete';
  readonly category = 'utils' as const;
  readonly usage = '!ping';
  readonly aliases = ['pong', 'latencia', 'latency'];
  readonly examples = ['!ping', '!pong'];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: false,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 5 segundos de cooldown
  };

  async execute(context: CommandContextV2): Promise<void> {
    try {
      // Resposta simples apenas com PONG e raquete
      const responseText = '🏓 PONG!';

      await this.sendMessage(context, responseText);

      console.log(`🏓 [PingCommand] PONG enviado | Usuário: ${context.senderJid}`);

    } catch (error) {
      console.error('❌ [PingCommand] Erro ao executar ping:', error);
      await this.sendError(context, 'Erro ao executar ping. Tente novamente.');
    }
  }
}
