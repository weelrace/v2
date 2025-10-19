import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { MongoDBInitializer } from '@/core/MongoDBInitializer';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { UserServiceV2 } from '@/services/v2/UserServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { ValidationPipeline } from '@/validators/ValidationPipeline';

/**
 * 🧪 COMANDO TESTAR BANCO - VERSÃO REFATORADA
 * 
 * Testa se o banco de dados está funcionando corretamente.
 * Verifica conexão, persistência e operações básicas.
 */
@injectable()
export class TestarBancoCommandV2 extends BaseCommandV2 {
  // Propriedades obrigatórias da BaseCommandV2
  protected readonly name = 'testarbanco';
  protected readonly description = 'Testa se o banco de dados está funcionando';
  protected readonly usage = '!testarbanco';
  protected readonly category = 'admin';
  protected readonly permissions = { 
    level: 'admin' as const, 
    requiresGroup: true, 
    requiresUserAdmin: true, 
    requiresBotAdmin: true, 
    cooldown: 0 
  };
  protected readonly aliases = ['testdb', 'testbanco', 'testardb'];

  private validationPipeline!: ValidationPipeline;

  constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
    @inject(TYPES.UserServiceV2) private userService: UserServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor,
    @inject(TYPES.ValidationPipeline) validationPipeline: ValidationPipeline
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
    this.validationPipeline = validationPipeline;
  }

  async execute(context: CommandContextV2): Promise<void> {
    try {
      console.log('[TestarBancoCommand] Iniciando teste de banco de dados');
      
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        command: 'testarbanco'
      });

      if (!validation.ok) {
        console.log(`❌ [TestarBancoCommand] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [TestarBancoCommand] Validação centralizada aprovada');
      
      // Enviar mensagem de início
      await this.sendMessage(context, 
        "🧪 *TESTE DE BANCO DE DADOS INICIADO*\n\n" +
        "🔍 Verificando conexão e persistência...\n" +
        "⏳ Aguarde alguns segundos..."
      );

      // Testar conexão MongoDB
      const connectionStatus = MongoDBInitializer.getConnectionStatus();
      
      if (!connectionStatus.isConnected) {
        await this.sendMessage(context, 
          "❌ *FALHA NA CONEXÃO MONGODB*\n\n" +
          "🔧 *Status da conexão:*\n" +
          `• Conectado: ${connectionStatus.isConnected}\n` +
          `• Ready State: ${connectionStatus.readyState}\n` +
          `• Host: ${connectionStatus.host}\n` +
          `• Nome: ${connectionStatus.name}\n` +
          `• Inicializado: ${connectionStatus.isInitialized}\n` +
          `• Testado: ${connectionStatus.connectionTested}\n\n` +
          "🚨 *Ação necessária:* Reiniciar o bot para reconectar ao MongoDB"
        );
        return;
      }

      // Testar operações de banco
      const operations = await MongoDBInitializer.testDatabaseOperations();
      
      if (!operations.insert || !operations.find || !operations.update || !operations.delete) {
        await this.sendMessage(context, 
          "❌ *FALHA NAS OPERAÇÕES DE BANCO*\n\n" +
          "🔧 *Resultados dos testes:*\n" +
          `• Inserção: ${operations.insert ? '✅' : '❌'}\n` +
          `• Busca: ${operations.find ? '✅' : '❌'}\n` +
          `• Atualização: ${operations.update ? '✅' : '❌'}\n` +
          `• Exclusão: ${operations.delete ? '✅' : '❌'}\n\n` +
          "🚨 *Problema crítico:* Banco de dados não está funcionando corretamente"
        );
        return;
      }

      // Testar serviços específicos
      const groupTest = await this.testGroupService(context);
      const userTest = await this.testUserService(context);
      const messageTest = await this.testMessageService(context);

      // Enviar relatório final
      await this.sendTestReport(context, {
        connection: connectionStatus,
        operations,
        services: {
          group: groupTest,
          user: userTest,
          message: messageTest
        }
      });

    } catch (error) {
      console.error('[TestarBancoCommand] Erro durante teste:', error);
      await this.handleError(context, error, 'Erro durante teste de banco de dados');
    }
  }

  /**
   * 🧪 Testa GroupService
   */
  private async testGroupService(context: CommandContextV2): Promise<{
    success: boolean;
    error?: string;
    details: string;
  }> {
    try {
      const groupJid = context.groupJid || context.chatId || '';
      const group = await this.groupService.getOrCreateGroup(groupJid);
      
      return {
        success: true,
        details: `Grupo encontrado/criado: ${group.name || 'N/A'}`
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        details: 'Falha ao acessar GroupService'
      };
    }
  }

  /**
   * 🧪 Testa UserService
   */
  private async testUserService(context: CommandContextV2): Promise<{
    success: boolean;
    error?: string;
    details: string;
  }> {
    try {
      const userId = context.userId || '';
      const user = await this.userService.getOrCreateUser(userId);
      
      return {
        success: true,
        details: `Usuário encontrado/criado: ${user.name || 'N/A'}`
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        details: 'Falha ao acessar UserService'
      };
    }
  }

  /**
   * 🧪 Testa MessageService
   */
  private async testMessageService(context: CommandContextV2): Promise<{
    success: boolean;
    error?: string;
    details: string;
  }> {
    try {
      const groupJid = context.groupJid || context.chatId || '';
      const stats = await this.messageService.getMessageStats(groupJid);
      
      return {
        success: true,
        details: `Estatísticas de mensagens: ${JSON.stringify(stats)}`
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        details: 'Falha ao acessar MessageService'
      };
    }
  }

  /**
   * 📊 Envia relatório de teste
   */
  private async sendTestReport(context: CommandContextV2, results: any): Promise<void> {
    const { connection, operations, services } = results;
    
    let report = "🧪 *RELATÓRIO DE TESTE DE BANCO DE DADOS*\n\n";
    
    // Status da conexão
    report += "🔗 *CONEXÃO MONGODB:*\n";
    report += `• Status: ${connection.isConnected ? '✅ Conectado' : '❌ Desconectado'}\n`;
    report += `• Host: ${connection.host}\n`;
    report += `• Nome: ${connection.name}\n`;
    report += `• Inicializado: ${connection.isInitialized ? '✅' : '❌'}\n`;
    report += `• Testado: ${connection.connectionTested ? '✅' : '❌'}\n\n`;
    
    // Operações de banco
    report += "🔧 *OPERАÇÕES DE BANCO:*\n";
    report += `• Inserção: ${operations.insert ? '✅' : '❌'}\n`;
    report += `• Busca: ${operations.find ? '✅' : '❌'}\n`;
    report += `• Atualização: ${operations.update ? '✅' : '❌'}\n`;
    report += `• Exclusão: ${operations.delete ? '✅' : '❌'}\n\n`;
    
    // Serviços
    report += "⚙️ *SERVIÇOS:*\n";
    report += `• GroupService: ${services.group.success ? '✅' : '❌'}\n`;
    report += `• UserService: ${services.user.success ? '✅' : '❌'}\n`;
    report += `• MessageService: ${services.message.success ? '✅' : '❌'}\n\n`;
    
    // Conclusão
    const allWorking = connection.isConnected && 
                     operations.insert && operations.find && 
                     operations.update && operations.delete &&
                     services.group.success && services.user.success && services.message.success;
    
    if (allWorking) {
      report += "🎉 *RESULTADO: BANCO DE DADOS FUNCIONANDO PERFEITAMENTE!*\n\n";
      report += "✅ Todos os testes passaram com sucesso!\n";
      report += "✅ Dados estão sendo persistidos corretamente!\n";
      report += "✅ Sistema está funcionando normalmente!";
    } else {
      report += "🚨 *RESULTADO: PROBLEMAS DETECTADOS!*\n\n";
      report += "❌ Alguns testes falharam!\n";
      report += "🔧 Verifique os logs para mais detalhes!\n";
      report += "🔄 Considere reiniciar o bot!";
    }
    
    await this.sendMessage(context, report);
  }
}
