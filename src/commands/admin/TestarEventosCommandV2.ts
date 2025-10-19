/**
 * 🧪 COMANDO TESTE EVENTOS V2 - Amanda Bot V3.2
 * 
 * Comando para testar o sistema de eventos completo e verificar
 * se está salvando corretamente no banco de dados MongoDB.
 */

import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { EventServiceV2 } from '@/services/v2/EventServiceV2';
import { EventV2 } from '@/database/models/v2/EventV2Schema';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { MongoDBInitializer } from '@/core/MongoDBInitializer';

@injectable()
export class TestarEventosCommandV2 extends BaseCommandV2 {
  readonly name = 'testareventos';
  readonly description = '🧪 Testa o sistema de eventos completo e verifica persistência no MongoDB';
  readonly category = 'admin' as const;
  readonly usage = '!testareventos';
  readonly aliases = ['testeventos', 'testevent', 'testeeventos'];
  readonly examples = ['!testareventos'];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: true,
    requiresUserAdmin: true,
    requiresBotAdmin: false,
    cooldown: 0
  };

  private validationPipeline!: ValidationPipeline;

  constructor(
    @inject(TYPES.EventServiceV2) private eventService: EventServiceV2,
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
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
      console.log('🧪 [TestarEventosCommandV2] Iniciando teste completo do sistema de eventos');
      
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'testareventos'
      });

      if (!validation.ok) {
        console.log(`❌ [TestarEventosCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [TestarEventosCommandV2] Validação centralizada aprovada');
      
      await this.reactMessage(context, '🧪');

      // Enviar mensagem de início
      await this.sendMessage(context, 
        "🧪 *TESTE COMPLETO DO SISTEMA DE EVENTOS*\n\n" +
        "🔍 Verificando conexão MongoDB e persistência...\n" +
        "⏳ Aguarde alguns segundos..."
      );

      // Teste 1: Verificar conexão MongoDB
      const connectionTest = await this.testMongoDBConnection();
      
      // Teste 2: Testar criação de evento
      const createTest = await this.testEventCreation(context);
      
      // Teste 3: Testar operações CRUD
      const crudTest = await this.testCRUDOperations(context, createTest.eventId);
      
      // Teste 4: Testar sistema de reações
      const reactionTest = await this.testReactionSystem(context, createTest.eventId);
      
      // Teste 5: Testar isolamento por grupo
      const isolationTest = await this.testGroupIsolation(context, createTest.eventId);
      
      // Teste 6: Verificar persistência no banco
      const persistenceTest = await this.testDataPersistence(context, createTest.eventId);

      // Enviar relatório final
      await this.sendCompleteTestReport(context, {
        connection: connectionTest,
        creation: createTest,
        crud: crudTest,
        reactions: reactionTest,
        isolation: isolationTest,
        persistence: persistenceTest
      });

    } catch (error) {
      console.error('❌ [TestarEventosCommandV2] Erro durante teste:', error);
      await this.handleError(context, error, 'Erro durante teste do sistema de eventos');
    }
  }

  /**
   * 🗄️ Teste 1: Verificar conexão MongoDB
   */
  private async testMongoDBConnection(): Promise<{
    success: boolean;
    error?: string;
    details: string;
  }> {
    try {
      console.log('🗄️ [TestarEventosCommandV2] Testando conexão MongoDB...');
      
      const connectionStatus = MongoDBInitializer.getConnectionStatus();
      
      if (!connectionStatus.isConnected) {
        return {
          success: false,
          error: 'MongoDB não conectado',
          details: 'Conexão com MongoDB falhou'
        };
      }

      // Testar operações básicas
      const operations = await MongoDBInitializer.testDatabaseOperations();
      
      if (!operations.insert || !operations.find || !operations.update || !operations.delete) {
        return {
          success: false,
          error: 'Operações de banco falharam',
          details: `Insert: ${operations.insert}, Find: ${operations.find}, Update: ${operations.update}, Delete: ${operations.delete}`
        };
      }

      return {
        success: true,
        details: `MongoDB conectado e operacional. Host: ${connectionStatus.host}, DB: ${connectionStatus.name}`
      };

    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Erro desconhecido',
        details: 'Falha na conexão MongoDB'
      };
    }
  }

  /**
   * 🎊 Teste 2: Testar criação de evento
   */
  private async testEventCreation(context: CommandContextV2): Promise<{
    success: boolean;
    error?: string;
    eventId?: string;
    details: string;
  }> {
    try {
      console.log('🎊 [TestarEventosCommandV2] Testando criação de evento...');
      
      const testEventData = {
        texto: '🧪 EVENTO DE TESTE - Amanda Bot V3.2\n\n📅 Data: ' + new Date().toLocaleString('pt-BR') + '\n🎯 Sistema de eventos funcionando perfeitamente!',
        grupoId: context.groupJid || context.chatId || '',
        criador: {
          nome: context.userName || context.senderJid?.split('@')[0] || 'Teste',
          numero: context.senderJid?.split('@')[0] || '000000000',
          jid: context.senderJid || ''
        }
      };

      const evento = await this.eventService.createEvent(testEventData);
      
      if (!evento) {
        return {
          success: false,
          error: 'Falha na criação do evento',
          details: 'EventServiceV2.createEvent retornou null'
        };
      }

      return {
        success: true,
        eventId: evento.eventId,
        details: `Evento ${evento.eventId} criado com sucesso. Texto: ${evento.texto.substring(0, 50)}...`
      };

    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Erro desconhecido',
        details: 'Falha na criação do evento'
      };
    }
  }

  /**
   * 🔄 Teste 3: Testar operações CRUD
   */
  private async testCRUDOperations(context: CommandContextV2, eventId: string): Promise<{
    success: boolean;
    error?: string;
    details: string;
  }> {
    try {
      console.log('🔄 [TestarEventosCommandV2] Testando operações CRUD...');
      
      const grupoId = context.groupJid || context.chatId || '';
      
      // Teste READ
      const evento = await this.eventService.getEventById(eventId, grupoId);
      if (!evento) {
        return {
          success: false,
          error: 'Falha no READ',
          details: 'Não foi possível buscar evento criado'
        };
      }

      // Teste UPDATE (confirmar presença)
      const confirmSuccess = await this.eventService.confirmPresence(eventId, grupoId, {
        nome: 'Usuário Teste',
        numero: '111111111',
        jid: '111111111@s.whatsapp.net'
      });

      if (!confirmSuccess) {
        return {
          success: false,
          error: 'Falha no UPDATE',
          details: 'Não foi possível confirmar presença'
        };
      }

      // Teste UPDATE (cancelar presença)
      const cancelSuccess = await this.eventService.cancelPresence(eventId, grupoId, {
        nome: 'Usuário Teste',
        numero: '111111111',
        jid: '111111111@s.whatsapp.net'
      });

      if (!cancelSuccess) {
        return {
          success: false,
          error: 'Falha no UPDATE',
          details: 'Não foi possível cancelar presença'
        };
      }

      // Teste LIST
      const eventos = await this.eventService.getActiveEventsByGroup(grupoId);
      const eventoEncontrado = eventos.find(e => e.eventId === eventId);

      if (!eventoEncontrado) {
        return {
          success: false,
          error: 'Falha no LIST',
          details: 'Evento não encontrado na lista de eventos ativos'
        };
      }

      return {
        success: true,
        details: `CRUD completo: READ ✅, UPDATE ✅, LIST ✅. Evento ${eventId} funcionando perfeitamente`
      };

    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Erro desconhecido',
        details: 'Falha nas operações CRUD'
      };
    }
  }

  /**
   * 🎭 Teste 4: Testar sistema de reações
   */
  private async testReactionSystem(context: CommandContextV2, eventId: string): Promise<{
    success: boolean;
    error?: string;
    details: string;
  }> {
    try {
      console.log('🎭 [TestarEventosCommandV2] Testando sistema de reações...');
      
      const grupoId = context.groupJid || context.chatId || '';
      
      // Simular confirmação via comando
      const confirmSuccess = await this.eventService.confirmPresence(eventId, grupoId, {
        nome: 'Reação Teste',
        numero: '222222222',
        jid: '222222222@s.whatsapp.net'
      });

      if (!confirmSuccess) {
        return {
          success: false,
          error: 'Falha na confirmação',
          details: 'Sistema de reações não funcionou'
        };
      }

      // Verificar se foi salvo
      const evento = await this.eventService.getEventById(eventId, grupoId);
      if (!evento) {
        return {
          success: false,
          error: 'Evento não encontrado',
          details: 'Falha ao verificar evento após reação'
        };
      }

      const confirmado = evento.confirmados.find(c => c.jid === '222222222@s.whatsapp.net');
      if (!confirmado) {
        return {
          success: false,
          error: 'Confirmação não salva',
          details: 'Reação não foi persistida no banco'
        };
      }

      return {
        success: true,
        details: `Sistema de reações funcionando. Usuário ${confirmado.nome} confirmado com sucesso`
      };

    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Erro desconhecido',
        details: 'Falha no sistema de reações'
      };
    }
  }

  /**
   * 🔒 Teste 5: Testar isolamento por grupo
   */
  private async testGroupIsolation(context: CommandContextV2, eventId: string): Promise<{
    success: boolean;
    error?: string;
    details: string;
  }> {
    try {
      console.log('🔒 [TestarEventosCommandV2] Testando isolamento por grupo...');
      
      const grupoId = context.groupJid || context.chatId || '';
      const grupoIdFalso = '999999999999999@g.us'; // Grupo que não existe
      
      // Tentar buscar evento em grupo diferente
      const eventoGrupoFalso = await this.eventService.getEventById(eventId, grupoIdFalso);
      
      if (eventoGrupoFalso) {
        return {
          success: false,
          error: 'Falha no isolamento',
          details: 'Evento foi encontrado em grupo diferente - ISOLAMENTO QUEBRADO!'
        };
      }

      // Verificar se evento existe no grupo correto
      const eventoGrupoCorreto = await this.eventService.getEventById(eventId, grupoId);
      
      if (!eventoGrupoCorreto) {
        return {
          success: false,
          error: 'Evento não encontrado',
          details: 'Evento não foi encontrado no grupo correto'
        };
      }

      return {
        success: true,
        details: `Isolamento por grupo funcionando perfeitamente. Evento ${eventId} só acessível no grupo ${grupoId}`
      };

    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Erro desconhecido',
        details: 'Falha no teste de isolamento'
      };
    }
  }

  /**
   * 💾 Teste 6: Verificar persistência no banco
   */
  private async testDataPersistence(context: CommandContextV2, eventId: string): Promise<{
    success: boolean;
    error?: string;
    details: string;
  }> {
    try {
      console.log('💾 [TestarEventosCommandV2] Verificando persistência no banco...');
      
      const grupoId = context.groupJid || context.chatId || '';
      
      // Buscar diretamente no MongoDB
      const eventoMongoDB = await EventV2.findOne({ 
        eventId, 
        grupoId, 
        isActive: true 
      });
      
      if (!eventoMongoDB) {
        return {
          success: false,
          error: 'Evento não encontrado no MongoDB',
          details: 'Falha na persistência - evento não salvo no banco'
        };
      }

      // Verificar campos obrigatórios
      const camposObrigatorios = [
        'eventId', 'texto', 'grupoId', 'criador', 'confirmados', 
        'desistentes', 'criadoEm', 'isActive', 'metadata'
      ];

      const camposFaltando = camposObrigatorios.filter(campo => !eventoMongoDB[campo as keyof typeof eventoMongoDB]);
      
      if (camposFaltando.length > 0) {
        return {
          success: false,
          error: 'Campos obrigatórios faltando',
          details: `Campos faltando: ${camposFaltando.join(', ')}`
        };
      }

      // Verificar estatísticas
      const stats = await this.eventService.getEventStats(grupoId);
      
      return {
        success: true,
        details: `Persistência perfeita! Evento ${eventId} salvo com todos os campos. Stats: ${stats.ativos} ativos, ${stats.totalConfirmados} confirmados`
      };

    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Erro desconhecido',
        details: 'Falha na verificação de persistência'
      };
    }
  }

  /**
   * 📊 Enviar relatório completo de testes
   */
  private async sendCompleteTestReport(context: CommandContextV2, results: any): Promise<void> {
    try {
      let report = "📊 *RELATÓRIO COMPLETO - SISTEMA DE EVENTOS*\n\n";
      
      // Resumo geral
      const totalTests = Object.keys(results).length;
      const passedTests = Object.values(results).filter((r: any) => r.success).length;
      const failedTests = totalTests - passedTests;
      
      report += `🎯 *RESUMO GERAL:*\n`;
      report += `✅ Testes aprovados: ${passedTests}/${totalTests}\n`;
      report += `❌ Testes falharam: ${failedTests}/${totalTests}\n\n`;
      
      // Detalhes de cada teste
      report += `📋 *DETALHES DOS TESTES:*\n\n`;
      
      // Teste 1: MongoDB
      report += `1️⃣ *MongoDB Connection:*\n`;
      report += `   ${results.connection.success ? '✅' : '❌'} ${results.connection.success ? 'Sucesso' : 'Falha'}\n`;
      report += `   📝 ${results.connection.details}\n`;
      if (results.connection.error) {
        report += `   🚨 Erro: ${results.connection.error}\n`;
      }
      report += `\n`;
      
      // Teste 2: Criação
      report += `2️⃣ *Event Creation:*\n`;
      report += `   ${results.creation.success ? '✅' : '❌'} ${results.creation.success ? 'Sucesso' : 'Falha'}\n`;
      report += `   📝 ${results.creation.details}\n`;
      if (results.creation.error) {
        report += `   🚨 Erro: ${results.creation.error}\n`;
      }
      report += `\n`;
      
      // Teste 3: CRUD
      report += `3️⃣ *CRUD Operations:*\n`;
      report += `   ${results.crud.success ? '✅' : '❌'} ${results.crud.success ? 'Sucesso' : 'Falha'}\n`;
      report += `   📝 ${results.crud.details}\n`;
      if (results.crud.error) {
        report += `   🚨 Erro: ${results.crud.error}\n`;
      }
      report += `\n`;
      
      // Teste 4: Reações
      report += `4️⃣ *Reaction System:*\n`;
      report += `   ${results.reactions.success ? '✅' : '❌'} ${results.reactions.success ? 'Sucesso' : 'Falha'}\n`;
      report += `   📝 ${results.reactions.details}\n`;
      if (results.reactions.error) {
        report += `   🚨 Erro: ${results.reactions.error}\n`;
      }
      report += `\n`;
      
      // Teste 5: Isolamento
      report += `5️⃣ *Group Isolation:*\n`;
      report += `   ${results.isolation.success ? '✅' : '❌'} ${results.isolation.success ? 'Sucesso' : 'Falha'}\n`;
      report += `   📝 ${results.isolation.details}\n`;
      if (results.isolation.error) {
        report += `   🚨 Erro: ${results.isolation.error}\n`;
      }
      report += `\n`;
      
      // Teste 6: Persistência
      report += `6️⃣ *Data Persistence:*\n`;
      report += `   ${results.persistence.success ? '✅' : '❌'} ${results.persistence.success ? 'Sucesso' : 'Falha'}\n`;
      report += `   📝 ${results.persistence.details}\n`;
      if (results.persistence.error) {
        report += `   🚨 Erro: ${results.persistence.error}\n`;
      }
      report += `\n`;
      
      // Conclusão
      if (failedTests === 0) {
        report += `🎉 *CONCLUSÃO:* Sistema de eventos funcionando perfeitamente!\n`;
        report += `✅ Todos os testes passaram com sucesso\n`;
        report += `💾 Dados sendo salvos corretamente no MongoDB\n`;
        report += `🎭 Sistema de reações operacional\n`;
        report += `🔒 Isolamento por grupo funcionando\n`;
      } else {
        report += `⚠️ *CONCLUSÃO:* Sistema precisa de correções\n`;
        report += `❌ ${failedTests} teste(s) falharam\n`;
        report += `🔧 Verifique os erros acima\n`;
      }
      
      report += `\n🕒 Teste realizado em: ${new Date().toLocaleString('pt-BR')}`;

      await this.sendMessage(context, report);
      await this.reactMessage(context, failedTests === 0 ? '✅' : '⚠️');

    } catch (error) {
      console.error('❌ [TestarEventosCommandV2] Erro ao enviar relatório:', error);
      await this.sendMessage(context, '❌ *Erro ao gerar relatório de testes*');
    }
  }
}
