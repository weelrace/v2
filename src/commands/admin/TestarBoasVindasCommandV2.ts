import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { UnifiedWelcomeServiceV2 } from '@/services/v2/UnifiedWelcomeServiceV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';

/**
 * 🧪 COMANDO TESTAR BOAS-VINDAS - VERSÃO REFATORADA
 * 
 * Testa o sistema de boas-vindas para identificar problemas.
 * Verifica configurações, simula entrada de membros e valida funcionamento.
 */
@injectable()
export class TestarBoasVindasCommandV2 extends BaseCommandV2 {
  // Propriedades obrigatórias da BaseCommandV2
  protected readonly name = 'testarboasvindas';
  protected readonly description = 'Testa o sistema de boas-vindas para identificar problemas';
  protected readonly usage = '!testarboasvindas';
  protected readonly category = 'admin';
  protected readonly permissions = { 
    level: 'admin' as const, 
    requiresGroup: true, 
    requiresUserAdmin: true, 
    requiresBotAdmin: true, 
    cooldown: 0 
  };
  protected readonly aliases = ['testwelcome', 'testarboasvindas', 'testwelcome'];

  private validationPipeline!: ValidationPipeline;

  constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor,
    @inject(TYPES.UnifiedWelcomeServiceV2) private welcomeService: UnifiedWelcomeServiceV2,
    @inject(TYPES.ValidationPipeline) validationPipeline: ValidationPipeline
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
    this.validationPipeline = validationPipeline;
  }

  async execute(context: CommandContextV2): Promise<void> {
    try {
      console.log('[TestarBoasVindasCommand] Iniciando teste do sistema de boas-vindas');
      
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        command: 'testarboasvindas'
      });

      if (!validation.ok) {
        console.log(`❌ [TestarBoasVindasCommand] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [TestarBoasVindasCommand] Validação centralizada aprovada');
      
      // Enviar mensagem de início
      await this.sendMessage(context, 
        "🧪 *TESTE DO SISTEMA DE BOAS-VINDAS INICIADO*\n\n" +
        "🔍 Verificando configurações e funcionamento...\n" +
        "⏳ Aguarde alguns segundos..."
      );

      // Testar configurações do grupo
      const groupTest = await this.testGroupSettings(context);
      
      // Testar sistema de boas-vindas
      const welcomeTest = await this.testWelcomeSystem(context);
      
      // Testar simulação de entrada
      const simulationTest = await this.testMemberSimulation(context);

      // Enviar relatório final
      await this.sendTestReport(context, {
        group: groupTest,
        welcome: welcomeTest,
        simulation: simulationTest
      });

    } catch (error) {
      console.error('[TestarBoasVindasCommand] Erro durante teste:', error);
      await this.handleError(context, error, 'Erro durante teste do sistema de boas-vindas');
    }
  }

  /**
   * 🧪 Testa configurações do grupo
   */
  private async testGroupSettings(context: CommandContextV2): Promise<{
    success: boolean;
    error?: string;
    details: string;
  }> {
    try {
      const groupJid = context.groupJid || context.chatId || '';
      const group = await this.groupService.getGroupByJid(groupJid);
      
      if (!group) {
        return {
          success: false,
          error: 'Grupo não encontrado',
          details: 'Grupo não encontrado no banco de dados'
        };
      }

      const settings = await this.welcomeService.getGroupSettings(groupJid);
      
      return {
        success: true,
        details: `Grupo: ${group.name || 'N/A'} - Boas-vindas: ${settings.welcomeEnabled ? 'Ativado' : 'Desativado'} - Mensagem: ${settings.welcomeMessage ? 'Configurada' : 'Não configurada'}`
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        details: 'Falha ao acessar configurações do grupo'
      };
    }
  }

  /**
   * 🧪 Testa sistema de boas-vindas
   */
  private async testWelcomeSystem(context: CommandContextV2): Promise<{
    success: boolean;
    error?: string;
    details: string;
  }> {
    try {
      const groupJid = context.groupJid || context.chatId || '';
      const settings = await this.welcomeService.getGroupSettings(groupJid);
      
      if (!settings.welcomeEnabled) {
        return {
          success: false,
          error: 'Boas-vindas desabilitadas',
          details: 'Sistema de boas-vindas está desabilitado para este grupo'
        };
      }

      if (!settings.welcomeMessage) {
        return {
          success: false,
          error: 'Mensagem não configurada',
          details: 'Mensagem de boas-vindas não está configurada'
        };
      }

      return {
        success: true,
        details: `Sistema ativo - Mensagem: ${settings.welcomeMessage.substring(0, 50)}...`
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        details: 'Falha ao testar sistema de boas-vindas'
      };
    }
  }

  /**
   * 🧪 Testa simulação de entrada de membro
   */
  private async testMemberSimulation(context: CommandContextV2): Promise<{
    success: boolean;
    error?: string;
    details: string;
  }> {
    try {
      const groupJid = context.groupJid || context.chatId || '';
      const testUserId = '5511999999999@s.whatsapp.net'; // Usuário de teste
      
      // Simular entrada de membro
      console.log(`🧪 [TestarBoasVindasCommand] Simulando entrada de ${testUserId} em ${groupJid}`);
      
      // Verificar se o sistema detectaria como novo membro
      // Nota: isNewMember é um método público, não privado
      const isNewMember = await this.welcomeService.isNewMember(groupJid, testUserId);
      
      return {
        success: true,
        details: `Simulação: ${isNewMember ? 'Novo membro detectado' : 'Membro existente'} - Sistema funcionando`
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        details: 'Falha na simulação de entrada de membro'
      };
    }
  }

  /**
   * 📊 Envia relatório de teste
   */
  private async sendTestReport(context: CommandContextV2, results: any): Promise<void> {
    let report = "🧪 *RELATÓRIO DE TESTE - SISTEMA DE BOAS-VINDAS*\n\n";
    
    // Teste de configurações do grupo
    report += "📊 *CONFIGURAÇÕES DO GRUPO:*\n";
    report += `• Status: ${results.group.success ? '✅ Funcionando' : '❌ Problema'}\n`;
    report += `• Detalhes: ${results.group.details}\n`;
    if (results.group.error) {
      report += `• Erro: ${results.group.error}\n`;
    }
    report += "\n";
    
    // Teste do sistema de boas-vindas
    report += "👋 *SISTEMA DE BOAS-VINDAS:*\n";
    report += `• Status: ${results.welcome.success ? '✅ Funcionando' : '❌ Problema'}\n`;
    report += `• Detalhes: ${results.welcome.details}\n`;
    if (results.welcome.error) {
      report += `• Erro: ${results.welcome.error}\n`;
    }
    report += "\n";
    
    // Teste de simulação
    report += "🧪 *SIMULAÇÃO DE ENTRADA:*\n";
    report += `• Status: ${results.simulation.success ? '✅ Funcionando' : '❌ Problema'}\n`;
    report += `• Detalhes: ${results.simulation.details}\n`;
    if (results.simulation.error) {
      report += `• Erro: ${results.simulation.error}\n`;
    }
    report += "\n";
    
    // Conclusão
    const allWorking = results.group.success && results.welcome.success && results.simulation.success;
    
    if (allWorking) {
      report += "🎉 *RESULTADO: SISTEMA FUNCIONANDO PERFEITAMENTE!*\n\n";
      report += "✅ Todas as verificações passaram com sucesso!\n";
      report += "✅ Sistema de boas-vindas está operacional!\n";
      report += "✅ Configurações estão corretas!\n";
    } else {
      report += "🚨 *RESULTADO: PROBLEMAS DETECTADOS!*\n\n";
      report += "❌ Algumas verificações falharam!\n";
      report += "🔧 Verifique as configurações do grupo!\n";
      report += "🔄 Considere reconfigurar o sistema!\n";
    }
    
    await this.sendMessage(context, report);
  }
}
