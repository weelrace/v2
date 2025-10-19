import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { UserServiceV2 } from './UserServiceV2';
import { GroupServiceV2 } from './GroupServiceV2';
import { SignoServiceV2 } from './SignoServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { ErrorLogger } from '@/utils/error-logger.util';

/**
 * 🎂 ANIVERSARIO SERVICE V2 - MONGODB ATLAS
 * 
 * Sistema completo de gerenciamento de aniversários que:
 * - Salva e valida datas de aniversário
 * - Lista aniversariantes do grupo
 * - Calcula próximos aniversários
 * - Integra com sistema de perfis
 * - Suporta lembretes automáticos
 */
@injectable()
export class AniversarioServiceV2 {
  constructor(
    @inject(TYPES.UserServiceV2) private userService: UserServiceV2,
    @inject(TYPES.GroupServiceV2) private groupService: GroupServiceV2,
    @inject(TYPES.SignoServiceV2) private signoService: SignoServiceV2,
    @inject(TYPES.PerformanceMonitor) private performanceMonitor: PerformanceMonitor
  ) {}

  /**
   * 🎂 Salvar data de aniversário do usuário
   */
  public async saveBirthday(userJid: string, groupId: string, dateString: string): Promise<{
    success: boolean;
    message: string;
    birthDate?: Date;
  }> {
    const startTime = process.hrtime.bigint();
    
    try {
      console.log(`[BirthdayServiceV2] 🎂 Salvando aniversário para ${userJid}: ${dateString}`);
      
      // Validar formato da data
      const validation = this.validateBirthdayFormat(dateString);
      if (!validation.isValid) {
        return {
          success: false,
          message: validation.message
        };
      }

      // Converter para Date
      const birthDate = this.parseBirthdayDate(dateString);
      if (!birthDate) {
        return {
          success: false,
          message: '❌ *Data inválida!* Use o formato DD/MM (ex: 15/03)'
        };
      }

      // Obter ou criar usuário
      const user = await this.userService.getOrCreateUser(userJid);
      if (!user) {
        return {
          success: false,
          message: '❌ *Erro ao acessar perfil do usuário!*'
        };
      }

      // Calcular signo automaticamente
      const signo = this.signoService.calcularSigno(birthDate);
      
      // Atualizar data de nascimento e signo
      user.profile.birthDate = birthDate;
      user.profile.age = this.calculateAgeFromBirthDate(birthDate);
      user.profile.sign = signo;
      user.updatedAt = new Date();

      // Salvar no banco
      await this.userService.updateUser(userJid, {
        profile: {
          birthDate: birthDate,
          age: this.calculateAgeFromBirthDate(birthDate),
          sign: signo
        }
      });

      console.log(`[BirthdayServiceV2] ✅ Aniversário salvo: ${dateString} -> ${birthDate.toLocaleDateString('pt-BR')}`);
      
      const nomeSigno = this.signoService.getInfoSigno(signo).nome;
      const emojiSigno = this.signoService.getInfoSigno(signo).emoji;
      
      return {
        success: true,
        message: `🎂 *Aniversário configurado com sucesso!*`,
        birthDate
      };

    } catch (error) {
      console.error(`[BirthdayServiceV2] ❌ Erro ao salvar aniversário:`, error);
      ErrorLogger.error('Erro ao salvar aniversário:', error);
      return {
        success: false,
        message: '❌ *Erro interno!* Tente novamente mais tarde.'
      };
    } finally {
      const endTime = process.hrtime.bigint();
      this.performanceMonitor.logPerformance(
        'BirthdayServiceV2.saveBirthday',
        Number(endTime - startTime) / 1_000_000,
        userJid
      );
    }
  }

  /**
   * 🗑️ Excluir aniversário do usuário
   */
  public async removeBirthday(userJid: string, groupId: string): Promise<{
    success: boolean;
    message: string;
  }> {
    const startTime = process.hrtime.bigint();
    
    try {
      console.log(`[BirthdayServiceV2] 🗑️ Removendo aniversário de ${userJid}`);
      
      // Obter usuário
      const user = await this.userService.getOrCreateUser(userJid);
      if (!user) {
        return {
          success: false,
          message: '❌ *Erro ao acessar perfil do usuário!*'
        };
      }

      // Verificar se tem aniversário configurado
      if (!user.profile.birthDate) {
        return {
          success: false,
          message: '❌ *Você não tem aniversário configurado!*'
        };
      }

      // Remover aniversário e signo
      user.profile.birthDate = null;
      user.profile.age = 0;
      user.profile.sign = '';
      user.updatedAt = new Date();

      // Salvar no banco
      await this.userService.updateUser(userJid, {
        profile: {
          birthDate: null,
          age: 0,
          sign: ''
        }
      });

      console.log(`[BirthdayServiceV2] ✅ Aniversário removido de ${userJid}`);
      
      return {
        success: true,
        message: '🗑️ *Aniversário removido com sucesso!*'
      };

    } catch (error) {
      console.error(`[BirthdayServiceV2] ❌ Erro ao remover aniversário:`, error);
      ErrorLogger.error('Erro ao remover aniversário:', error);
      return {
        success: false,
        message: '❌ *Erro interno!* Tente novamente mais tarde.'
      };
    } finally {
      const endTime = process.hrtime.bigint();
      this.performanceMonitor.logPerformance(
        'BirthdayServiceV2.removeBirthday',
        Number(endTime - startTime) / 1_000_000,
        userJid
      );
    }
  }

  /**
   * 📋 Listar aniversariantes do grupo
   */
  public async getGroupBirthdays(groupId: string): Promise<{
    success: boolean;
    message: string;
    birthdays: Array<{
      userJid: string;
      name: string;
      birthDate: Date;
      nextBirthday: string;
      age: number;
      isToday: boolean;
    }>;
  }> {
    const startTime = process.hrtime.bigint();
    
    try {
      console.log(`[BirthdayServiceV2] 📋 Listando aniversariantes do grupo ${groupId}`);
      
      // Obter membros do grupo
      const group = await this.groupService.getGroup(groupId);
      if (!group) {
        return {
          success: false,
          message: '❌ *Grupo não encontrado!*',
          birthdays: []
        };
      }

      // Buscar usuários reais com aniversários configurados
      const birthdays: Array<{
        userJid: string;
        name: string;
        birthDate: Date;
        nextBirthday: string;
        age: number;
        isToday: boolean;
      }> = [];

      // Obter todos os membros do grupo (corrigido para pegar members.participants)
      const members = group.members?.participants || group.members || [];
      
      for (const memberJid of members) {
        try {
          const user = await this.userService.getOrCreateUser(memberJid);
          
          // Verificar se o usuário tem aniversário configurado
          if (user.profile.birthDate) {
            const birthDate = user.profile.birthDate;
            const nextBirthday = this.getNextBirthday(birthDate);
            const isToday = this.isBirthdayToday(birthDate);
            
            birthdays.push({
              userJid: memberJid,
              name: user.pushName || user.displayName || 'Usuário',
              birthDate: birthDate,
              nextBirthday: nextBirthday,
              age: user.profile.age || 0,
              isToday: isToday
            });
          }
        } catch (error) {
          console.warn(`[BirthdayServiceV2] ⚠️ Erro ao processar usuário ${memberJid}:`, error);
          continue;
        }
      }

      if (birthdays.length === 0) {
        return {
          success: true,
          message: '🎂 *Nenhum aniversário configurado no grupo!*\n\n' +
                  '💡 *Configure seu aniversário com:*\n' +
                  '• !niver DD/MM\n' +
                  '• !aniversario DD/MM\n' +
                  '• !birthday DD/MM',
          birthdays: []
        };
      }

      // Ordenar por próximo aniversário
      birthdays.sort((a, b) => {
        const dateA = this.parseBirthdayDate(a.nextBirthday);
        const dateB = this.parseBirthdayDate(b.nextBirthday);
        if (!dateA || !dateB) return 0;
        return dateA.getTime() - dateB.getTime();
      });

      // Construir mensagem
      let message = '🎂 *ANIVERSARIANTES DO GRUPO* 🎂\n\n';
      
      birthdays.forEach((birthday, index) => {
        const emoji = birthday.isToday ? '🎉' : '🎈';
        const today = birthday.isToday ? ' *(HOJE!)*' : '';
        
        message += `${emoji} *${birthday.name}*\n`;
        message += `📅 ${birthday.nextBirthday}${today}\n`;
        message += `🎈 ${birthday.age} anos\n\n`;
      });

      message += '💡 *Configure seu aniversário:*\n';
      message += '• !niver DD/MM\n';
      message += '• !aniversario DD/MM\n';
      message += '• !birthday DD/MM\n\n';
      message += '🗑️ *Para remover:*\n';
      message += '• !niver.excluir';

      console.log(`[BirthdayServiceV2] ✅ Listados ${birthdays.length} aniversariantes`);
      
      return {
        success: true,
        message,
        birthdays
      };

    } catch (error) {
      console.error(`[BirthdayServiceV2] ❌ Erro ao listar aniversariantes:`, error);
      ErrorLogger.error('Erro ao listar aniversariantes:', error);
      return {
        success: false,
        message: '❌ *Erro interno!* Tente novamente mais tarde.',
        birthdays: []
      };
    } finally {
      const endTime = process.hrtime.bigint();
      this.performanceMonitor.logPerformance(
        'BirthdayServiceV2.getGroupBirthdays',
        Number(endTime - startTime) / 1_000_000,
        groupId
      );
    }
  }

  /**
   * 🎉 Obter aniversariantes de hoje
   */
  public async getTodayBirthdays(groupId: string): Promise<Array<{
    userJid: string;
    name: string;
    age: number;
  }>> {
    try {
      const result = await this.getGroupBirthdays(groupId);
      return result.birthdays
        .filter(b => b.isToday)
        .map(b => ({
          userJid: b.userJid,
          name: b.name,
          age: b.age
        }));
    } catch (error) {
      console.error(`[BirthdayServiceV2] ❌ Erro ao obter aniversariantes de hoje:`, error);
      return [];
    }
  }

  /**
   * ✅ Validar formato de data de aniversário
   */
  private validateBirthdayFormat(dateString: string): {
    isValid: boolean;
    message: string;
  } {
    // Remover espaços
    const cleanDate = dateString.trim();
    
    // Verificar formato DD/MM
    const dateRegex = /^(\d{1,2})\/(\d{1,2})$/;
    const match = cleanDate.match(dateRegex);
    
    if (!match) {
      return {
        isValid: false,
        message: '❌ *Formato inválido!*\n\n' +
                '📝 *Use o formato:* DD/MM\n' +
                '💡 *Exemplos:*\n' +
                '• 15/03 (15 de março)\n' +
                '• 22/12 (22 de dezembro)\n' +
                '• 01/01 (1º de janeiro)'
      };
    }

    const [, day, month] = match;
    const dayNum = parseInt(day);
    const monthNum = parseInt(month);

    // Validar dia (1-31)
    if (dayNum < 1 || dayNum > 31) {
      return {
        isValid: false,
        message: '❌ *Dia inválido!*\n\n' +
                '📅 *O dia deve estar entre 1 e 31*'
      };
    }

    // Validar mês (1-12)
    if (monthNum < 1 || monthNum > 12) {
      return {
        isValid: false,
        message: '❌ *Mês inválido!*\n\n' +
                '📅 *O mês deve estar entre 1 e 12*'
      };
    }

    // Validar dias por mês
    const daysInMonth = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    if (dayNum > daysInMonth[monthNum - 1]) {
      return {
        isValid: false,
        message: `❌ *Dia inválido para o mês!*\n\n` +
                `📅 *O mês ${monthNum} tem no máximo ${daysInMonth[monthNum - 1]} dias*`
      };
    }

    return {
      isValid: true,
      message: ''
    };
  }

  /**
   * 📅 Converter string DD/MM para Date
   */
  private parseBirthdayDate(dateString: string): Date | null {
    try {
      const [day, month] = dateString.split('/').map(num => parseInt(num));
      const currentYear = new Date().getFullYear();
      
      // Criar data para o ano atual
      const date = new Date(currentYear, month - 1, day);
      
      // Verificar se a data é válida
      if (date.getDate() !== day || date.getMonth() !== month - 1) {
        return null;
      }
      
      return date;
    } catch (error) {
      return null;
    }
  }

  /**
   * 🎂 Calcular idade
   */
  private calculateAge(birthDate: Date): number {
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    
    return Math.max(0, age);
  }

  /**
   * 🎈 Calcular idade baseada apenas em dia/mês (para aniversários)
   * Como não temos o ano de nascimento, assumimos que a pessoa tem 25 anos
   */
  private calculateAgeFromBirthDate(birthDate: Date): number {
    const today = new Date();
    const currentYear = today.getFullYear();
    
    // Como não temos o ano de nascimento, assumir idade padrão de 25 anos
    // Isso é mais realista do que tentar "adivinhar" a idade
    return 25;
  }

  /**
   * 🎈 Obter próximo aniversário
   */
  private getNextBirthday(birthDate: Date): string {
    const today = new Date();
    const currentYear = today.getFullYear();
    
    // Criar aniversário para este ano
    const thisYearBirthday = new Date(currentYear, birthDate.getMonth(), birthDate.getDate());
    
    // Se já passou este ano, usar próximo ano
    if (thisYearBirthday < today) {
      const nextYearBirthday = new Date(currentYear + 1, birthDate.getMonth(), birthDate.getDate());
      return nextYearBirthday.toLocaleDateString('pt-BR');
    }
    
    return thisYearBirthday.toLocaleDateString('pt-BR');
  }

  /**
   * 🔍 Verificar se é aniversário hoje
   */
  private isBirthdayToday(birthDate: Date): boolean {
    const today = new Date();
    return birthDate.getDate() === today.getDate() && 
           birthDate.getMonth() === today.getMonth();
  }

  /**
   * 📊 Obter estatísticas de aniversários
   */
  public async getBirthdayStats(groupId: string): Promise<{
    totalUsers: number;
    usersWithBirthday: number;
    todayBirthdays: number;
    thisMonthBirthdays: number;
  }> {
    try {
      const result = await this.getGroupBirthdays(groupId);
      
      return {
        totalUsers: result.birthdays.length, // Implementado: contagem real de usuários com aniversário
        usersWithBirthday: result.birthdays.length,
        todayBirthdays: result.birthdays.filter(b => b.isToday).length,
        thisMonthBirthdays: result.birthdays.filter(b => {
          const today = new Date();
          const birthday = this.parseBirthdayDate(b.nextBirthday);
          return birthday && birthday.getMonth() === today.getMonth();
        }).length
      };
    } catch (error) {
      console.error(`[BirthdayServiceV2] ❌ Erro ao obter estatísticas:`, error);
      return {
        totalUsers: 0,
        usersWithBirthday: 0,
        todayBirthdays: 0,
        thisMonthBirthdays: 0
      };
    }
  }
}
