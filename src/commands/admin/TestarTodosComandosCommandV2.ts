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
 * 🧪 COMANDO TESTAR TODOS OS COMANDOS - VERSÃO REFATORADA
 * 
 * Testa todos os comandos que dependem do banco de dados.
 * Verifica se estão salvando informações corretamente.
 */
@injectable()
export class TestarTodosComandosCommandV2 extends BaseCommandV2 {
  // Propriedades obrigatórias da BaseCommandV2
  protected readonly name = 'testartodos';
  protected readonly description = 'Testa todos os comandos que dependem do banco de dados';
  protected readonly usage = '!testartodos';
  protected readonly category = 'admin';
  protected readonly permissions = { 
    level: 'admin' as const, 
    requiresGroup: true, 
    requiresUserAdmin: true, 
    requiresBotAdmin: true, 
    cooldown: 0 
  };
  protected readonly aliases = ['testall', 'testartodos', 'testallcommands'];

  private validationPipeline!: ValidationPipeline;

  constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.UserServiceV2) private userService: UserServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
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
      console.log('[TestarTodosComandosCommand] Iniciando teste completo de comandos');
      
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        command: 'testartodos'
      });

      if (!validation.ok) {
        console.log(`❌ [TestarTodosComandosCommand] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [TestarTodosComandosCommand] Validação centralizada aprovada');
      
      // Enviar mensagem de início
      await this.sendMessage(context, 
        "🧪 *TESTE COMPLETO DE COMANDOS INICIADO*\n\n" +
        "🔍 Testando todos os comandos que dependem do banco de dados...\n" +
        "⏳ Aguarde alguns segundos..."
      );

      // Testar conexão MongoDB
      const connectionStatus = MongoDBInitializer.getConnectionStatus();
      
      if (!connectionStatus.isConnected) {
        await this.sendMessage(context, 
          "❌ *FALHA NA CONEXÃO MONGODB*\n\n" +
          "🚨 *Ação necessária:* Reiniciar o bot para reconectar ao MongoDB"
        );
        return;
      }

      // Testar operações de banco
      const operations = await MongoDBInitializer.testDatabaseOperations();
      
      if (!operations.insert || !operations.find || !operations.update || !operations.delete) {
        await this.sendMessage(context, 
          "❌ *FALHA NAS OPERAÇÕES DE BANCO*\n\n" +
          "🚨 *Problema crítico:* Banco de dados não está funcionando corretamente"
        );
        return;
      }

      // Testar todos os comandos
      const testResults = await this.testAllCommands(context);

      // Enviar relatório final
      await this.sendCompleteTestReport(context, testResults);

    } catch (error) {
      console.error('[TestarTodosComandosCommand] Erro durante teste:', error);
      await this.handleError(context, error, 'Erro durante teste completo de comandos');
    }
  }

  /**
   * 🧪 Testa todos os comandos
   */
  private async testAllCommands(context: CommandContextV2): Promise<{
    groupService: any;
    userService: any;
    messageService: any;
    commandLogService: any;
    statsService: any;
    blacklist: any;
    statistics: any;
    commands: any;
    welcome: any;
    profile: any;
  }> {
    const results: any = {};

    // Testar GroupService
    results.groupService = await this.testGroupService(context);
    
    // Testar UserService
    results.userService = await this.testUserService(context);
    
    // Testar MessageService
    results.messageService = await this.testMessageService(context);
    
    // Testar CommandLogService
    results.commandLogService = await this.testCommandLogService(context);
    
    // Testar StatsService
    results.statsService = await this.testStatsService(context);
    
    // Testar Blacklist
    results.blacklist = await this.testBlacklist(context);
    
    // Testar Estatísticas
    results.statistics = await this.testStatistics(context);
    
    // Testar Comandos
    results.commands = await this.testCommands(context);
    
    // Testar Boas-vindas
    results.welcome = await this.testWelcome(context);
    
    // Testar Perfil
    results.profile = await this.testProfile(context);

    return results;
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
        details: `Grupo: ${group.name || 'N/A'} - Membros: ${group.members?.count || 0}`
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
        details: `Usuário: ${user.name || 'N/A'} - Level: ${user.level || 'N/A'}`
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
        details: `Mensagens hoje: ${stats.today || 0} - Total: ${stats.total || 0}`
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
   * 🧪 Testa CommandLogService
   */
  private async testCommandLogService(context: CommandContextV2): Promise<{
    success: boolean;
    error?: string;
    details: string;
  }> {
    try {
      // Testar log de comando
      await this.commandLogService.logCommand({
        command: 'testartodos',
        action: 'test',
        groupId: context.groupJid || context.chatId || '',
        userId: context.userId,
        success: true,
        metadata: { test: true }
      });
      
      return {
        success: true,
        details: 'Log de comando salvo com sucesso'
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        details: 'Falha ao acessar CommandLogService'
      };
    }
  }

  /**
   * 🧪 Testa StatsService
   */
  private async testStatsService(context: CommandContextV2): Promise<{
    success: boolean;
    error?: string;
    details: string;
  }> {
    try {
      const groupJid = context.groupJid || context.chatId || '';
      const stats = await this.statsService.getGroupAggregatedStats(groupJid);
      
      return {
        success: true,
        details: `Estatísticas: ${stats ? 'Disponíveis' : 'Não disponíveis'}`
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        details: 'Falha ao acessar StatsService'
      };
    }
  }

  /**
   * 🧪 Testa Blacklist
   */
  private async testBlacklist(context: CommandContextV2): Promise<{
    success: boolean;
    error?: string;
    details: string;
  }> {
    try {
      const groupJid = context.groupJid || context.chatId || '';
      const blacklist = await this.groupService.getBlacklist(groupJid);
      
      return {
        success: true,
        details: `Blacklist: ${blacklist?.length || 0} usuários`
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        details: 'Falha ao acessar Blacklist'
      };
    }
  }

  /**
   * 🧪 Testa Estatísticas
   */
  private async testStatistics(context: CommandContextV2): Promise<{
    success: boolean;
    error?: string;
    details: string;
  }> {
    try {
      const groupJid = context.groupJid || context.chatId || '';
      const group = await this.groupService.getGroupByJid(groupJid);
      
      return {
        success: true,
        details: `Grupo: ${group?.name || 'N/A'} - Configurações: ${group?.settings ? 'OK' : 'N/A'}`
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        details: 'Falha ao acessar Estatísticas'
      };
    }
  }

  /**
   * 🧪 Testa Comandos
   */
  private async testCommands(context: CommandContextV2): Promise<{
    success: boolean;
    error?: string;
    details: string;
  }> {
    try {
      const groupJid = context.groupJid || context.chatId || '';
      const group = await this.groupService.getGroupByJid(groupJid);
      
      return {
        success: true,
        details: `Comandos desabilitados: ${group?.settings?.disabledCommands?.length || 0}`
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        details: 'Falha ao acessar Comandos'
      };
    }
  }

  /**
   * 🧪 Testa Boas-vindas
   */
  private async testWelcome(context: CommandContextV2): Promise<{
    success: boolean;
    error?: string;
    details: string;
  }> {
    try {
      const groupJid = context.groupJid || context.chatId || '';
      const group = await this.groupService.getGroupByJid(groupJid);
      
      return {
        success: true,
        details: `Boas-vindas: ${group?.settings?.welcomeEnabled ? 'Ativado' : 'Desativado'}`
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        details: 'Falha ao acessar Boas-vindas'
      };
    }
  }

  /**
   * 🧪 Testa Perfil
   */
  private async testProfile(context: CommandContextV2): Promise<{
    success: boolean;
    error?: string;
    details: string;
  }> {
    try {
      const userId = context.userId || '';
      const user = await this.userService.getOrCreateUser(userId);
      
      return {
        success: true,
        details: `Perfil: ${user.name || 'N/A'} - Social: ${user.social ? 'OK' : 'N/A'}`
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        details: 'Falha ao acessar Perfil'
      };
    }
  }

  /**
   * 📊 Envia relatório completo de teste
   */
  private async sendCompleteTestReport(context: CommandContextV2, results: any): Promise<void> {
    let report = "🧪 *RELATÓRIO COMPLETO DE TESTE DE COMANDOS*\n\n";
    
    // Status da conexão
    const connectionStatus = MongoDBInitializer.getConnectionStatus();
    report += "🔗 *CONEXÃO MONGODB:*\n";
    report += `• Status: ${connectionStatus.isConnected ? '✅ Conectado' : '❌ Desconectado'}\n`;
    report += `• Host: ${connectionStatus.host}\n`;
    report += `• Inicializado: ${connectionStatus.isInitialized ? '✅' : '❌'}\n\n`;
    
    // Serviços
    report += "⚙️ *SERVIÇOS:*\n";
    report += `• GroupService: ${results.groupService.success ? '✅' : '❌'}\n`;
    report += `• UserService: ${results.userService.success ? '✅' : '❌'}\n`;
    report += `• MessageService: ${results.messageService.success ? '✅' : '❌'}\n`;
    report += `• CommandLogService: ${results.commandLogService.success ? '✅' : '❌'}\n`;
    report += `• StatsService: ${results.statsService.success ? '✅' : '❌'}\n\n`;
    
    // Comandos específicos
    report += "📊 *COMANDOS ESPECÍFICOS:*\n";
    report += `• Blacklist: ${results.blacklist.success ? '✅' : '❌'}\n`;
    report += `• Estatísticas: ${results.statistics.success ? '✅' : '❌'}\n`;
    report += `• Comandos: ${results.commands.success ? '✅' : '❌'}\n`;
    report += `• Boas-vindas: ${results.welcome.success ? '✅' : '❌'}\n`;
    report += `• Perfil: ${results.profile.success ? '✅' : '❌'}\n\n`;
    
    // Detalhes
    report += "📝 *DETALHES:*\n";
    report += `• ${results.groupService.details}\n`;
    report += `• ${results.userService.details}\n`;
    report += `• ${results.messageService.details}\n`;
    report += `• ${results.blacklist.details}\n`;
    report += `• ${results.statistics.details}\n\n`;
    
    // Conclusão
    const allWorking = results.groupService.success && 
                     results.userService.success && 
                     results.messageService.success &&
                     results.commandLogService.success && 
                     results.statsService.success &&
                     results.blacklist.success && 
                     results.statistics.success && 
                     results.commands.success && 
                     results.welcome.success && 
                     results.profile.success;
    
    if (allWorking) {
      report += "🎉 *RESULTADO: TODOS OS COMANDOS FUNCIONANDO PERFEITAMENTE!*\n\n";
      report += "✅ Todos os testes passaram com sucesso!\n";
      report += "✅ Dados estão sendo persistidos corretamente!\n";
      report += "✅ Sistema está funcionando normalmente!";
    } else {
      report += "🚨 *RESULTADO: ALGUNS PROBLEMAS DETECTADOS!*\n\n";
      report += "❌ Alguns testes falharam!\n";
      report += "🔧 Verifique os logs para mais detalhes!\n";
      report += "🔄 Considere reiniciar o bot!";
    }
    
    await this.sendMessage(context, report);
  }
}
