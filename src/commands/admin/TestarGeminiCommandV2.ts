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
 * 🤖 COMANDO TESTAR GEMINI - VERSÃO REFATORADA
 * 
 * Testa a integração com o Gemini AI.
 * Verifica chaves, modelo e respostas.
 */
@injectable()
export class TestarGeminiCommandV2 extends BaseCommandV2 {
  readonly name = 'testar_gemini';
  readonly description = '🤖 Testa a integração com o Gemini AI';
  readonly category = 'admin' as const;
  readonly usage = '!testar_gemini [mensagem]';
  readonly aliases = ['testgemini', 'testai', 'geminitest'];
  readonly examples = [
    '!testar_gemini',
    '!testar_gemini Oi amanda, tudo bem?',
    '!testar_gemini Como você está hoje?'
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

  /**
   * 🔑 Conta chaves Gemini disponíveis
   */
  private getAvailableGeminiKeys(): { count: number; keys: string[] } {
    const keys: string[] = [];
    let count = 0;
    
    for (let i = 1; i <= 50; i++) {
      const key = process.env[`GEMINI_API_KEY_${i}`];
      if (key) {
        keys.push(`GEMINI_API_KEY_${i}`);
        count++;
      }
    }
    
    return { count, keys };
  }

  /**
   * 🧪 Testa uma chave específica
   */
  private async testGeminiKey(apiKey: string, message: string): Promise<{ success: boolean; response?: string; error?: string; time?: number }> {
    const startTime = Date.now();
    
    try {
      const model = process.env.GEMINI_MODELS || 'gemini-pro';
      const modelName = model.split(',').map(m => m.trim())[0];
      
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `Você é Amanda, uma carioca de 24 anos, dominadora e provocativa. Respostas curtas e diretas.\n\nUsuário: ${message}\nAmanda:`
            }]
          }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 200,
            topP: 0.8,
            topK: 10
          }
        })
      });

      const time = Date.now() - startTime;

      if (!response.ok) {
        return {
          success: false,
          error: `Erro ${response.status}: ${response.statusText}`,
          time
        };
      }

      const data = await response.json();
      
      if (data.candidates && data.candidates[0] && data.candidates[0].content) {
        return {
          success: true,
          response: data.candidates[0].content.parts[0].text,
          time
        };
      } else {
        return {
          success: false,
          error: 'Resposta inválida da API',
          time
        };
      }

    } catch (error) {
      const time = Date.now() - startTime;
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Erro desconhecido',
        time
      };
    }
  }

  async execute(context: CommandContextV2): Promise<void> {
    try {
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'testargemini'
      });

      if (!validation.ok) {
        console.log(`❌ [TestarGeminiCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [TestarGeminiCommandV2] Validação centralizada aprovada');
      
      const { args, isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, '❌ *Este comando só funciona em grupos!*');
        return;
      }

      await this.reactMessage(context, '🧪');

      // Verificar chaves disponíveis
      const { count, keys } = this.getAvailableGeminiKeys();
      
      if (count === 0) {
        await this.sendMessage(context, 
          "❌ *ERRO: NENHUMA CHAVE GEMINI ENCONTRADA*\n\n" +
          "🔧 *Verificações necessárias:*\n" +
          "• Arquivo .env com GEMINI_API_KEY_1, GEMINI_API_KEY_2, etc.\n" +
          "• Variáveis de ambiente carregadas\n" +
          "• Chaves válidas e ativas\n\n" +
          "💡 *Para corrigir:*\n" +
          "• Verifique o arquivo .env\n" +
          "• Reinicie o bot após adicionar chaves"
        );
        return;
      }

      // Mensagem de teste
      const testMessage = args && args.length > 0 ? args.join(' ') : "Oi amanda, tudo bem?";
      
      await this.sendMessage(context, 
        `🧪 *TESTANDO GEMINI AI*\n\n` +
        `📊 *Status das chaves:*\n` +
        `• Total de chaves: ${count}\n` +
        `• Modelo configurado: ${process.env.GEMINI_MODELS || 'gemini-pro'}\n` +
        `• Mensagem de teste: "${testMessage}"\n\n` +
        `⏳ Testando primeira chave disponível...`
      );

      // Testar primeira chave
      const firstKey = process.env[keys[0]] || '';
      const result = await this.testGeminiKey(firstKey, testMessage);

      if (result.success) {
        await this.sendMessage(context, 
          `✅ *TESTE GEMINI SUCESSO!*\n\n` +
          `🔑 *Chave testada:* ${keys[0]}\n` +
          `⏱️ *Tempo de resposta:* ${result.time || 0}ms\n` +
          `🤖 *Resposta da Amanda:*\n"${result.response}"\n\n` +
          `📊 *Resumo:*\n` +
          `• Status: ✅ Funcionando\n` +
          `• Performance: ${(result.time || 0) < 500 ? '⚡ Excelente' : (result.time || 0) < 1000 ? '🚀 Boa' : '🐌 Lenta'}\n` +
          `• Chaves ativas: ${count}\n` +
          `• Sistema: ✅ Operacional\n\n` +
          `🎉 *Gemini AI está funcionando perfeitamente!*`
        );
      } else {
        await this.sendMessage(context, 
          `❌ *TESTE GEMINI FALHOU*\n\n` +
          `🔑 *Chave testada:* ${keys[0]}\n` +
          `⏱️ *Tempo até erro:* ${result.time || 0}ms\n` +
          `❌ *Erro:* ${result.error}\n\n` +
          `🔧 *Possíveis soluções:*\n` +
          `• Verificar se a chave está válida\n` +
          `• Verificar limite de uso da API\n` +
          `• Verificar conectividade com internet\n` +
          `• Tentar outra chave disponível\n\n` +
          `📊 *Status das chaves:*\n` +
          `• Total disponível: ${count}\n` +
          `• Primeira chave: ❌ Com erro\n` +
          `• Outras chaves: ⏳ Não testadas`
        );
      }

      // Reação de sucesso/erro
      await this.reactMessage(context, result.success ? '✅' : '❌');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao testar Gemini');
    }
  }
}
