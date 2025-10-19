import 'reflect-metadata';
import { Container } from 'inversify';
import { MongoClient } from 'mongodb';

// TYPES definidos diretamente neste arquivo
export const TYPES = {
  // Core
  Container: Symbol.for('Container'),
  CommandManager: Symbol.for('CommandManager'),
  UnifiedMessageHandler: Symbol.for('UnifiedMessageHandler'),
  UnifiedUnifiedMessageHandler: Symbol.for('UnifiedUnifiedMessageHandler'),
  Bot: Symbol.for('Bot'),
  BotV2: Symbol.for('BotV2'),
  HealthCheck: Symbol.for('HealthCheck'),
  HealthCheckService: Symbol.for('HealthCheckService'),
  HealthServer: Symbol.for('HealthServer'),
  StartupManager: Symbol.for('StartupManager'),
  MongoClient: Symbol.for('MongoClient'),
  
  // Queue Systems
  CommandQueue: Symbol.for('CommandQueue'),
  PriorityQueueSystem: Symbol.for('PriorityQueueSystem'),
  
  // Services
  UnifiedGroupService: Symbol.for('UnifiedGroupService'),
  UnifiedMessageService: Symbol.for('UnifiedMessageService'),
  MultiConnectionManager: Symbol.for('MultiConnectionManager'),
  DatabaseService: Symbol.for('DatabaseService'),
  DatabaseOptimizer: Symbol.for('DatabaseOptimizer'),
  PerformanceMonitor: Symbol.for('PerformanceMonitor'),
  CacheService: Symbol.for('CacheService'),
  ParticipantService: Symbol.for('ParticipantService'),
  AuditService: Symbol.for('AuditService'),
  AIService: Symbol.for('AIService'),
  PersonalityService: Symbol.for('PersonalityService'),
  FunctionToolsService: Symbol.for('FunctionToolsService'),
  GroupService: Symbol.for('GroupService'),
  GroupServiceV2: Symbol.for('GroupServiceV2'),
  BotGroupEntryServiceV2: Symbol.for('BotGroupEntryServiceV2'),
  BioExtractorService: Symbol.for('BioExtractorService'),
  NaturalCommandService: Symbol.for('NaturalCommandService'),
  AlertService: Symbol.for('AlertService'),
  AnalyticsService: Symbol.for('AnalyticsService'),
  AutoGroupDetectionService: Symbol.for('AutoGroupDetectionService'),
  GroupStatsService: Symbol.for('GroupStatsService'),
  UnifiedDataService: Symbol.for('UnifiedDataService'),
  OptimizedDataService: Symbol.for('OptimizedDataService'),
  WarningService: Symbol.for('WarningService'),
  ReapresentacaoServiceV2: Symbol.for('ReapresentacaoServiceV2'),
  EventServiceV2: Symbol.for('EventServiceV2'),
  EventReactionHandlerV2: Symbol.for('EventReactionHandlerV2'),
  EventIntegrationServiceV2: Symbol.for('EventIntegrationServiceV2'),
  UserProfileService: Symbol.for('UserProfileService'),
  
  // V2 Services
  UserServiceV2: Symbol.for('UserServiceV2'),
  MessageLogServiceV2: Symbol.for('MessageLogServiceV2'),
  
  // Validators
  DatabaseValidator: Symbol.for('DatabaseValidator'),
  ValidationLogger: Symbol.for('ValidationLogger'),
  DataRecoveryService: Symbol.for('DataRecoveryService'),
  ValidationPipeline: Symbol.for('ValidationPipeline'),
  
  // Monitoring
  SystemMonitor: Symbol.for('SystemMonitor'),
  // MonitoringDashboard: Symbol.for('MonitoringDashboard'), // REMOVIDO
  
  // Backup & Notifications
  BackupService: Symbol.for('BackupService'),
  NotificationService: Symbol.for('NotificationService'),
  AntilinkServiceV2: Symbol.for('AntilinkServiceV2'),
  MessageServiceV2: Symbol.for('MessageServiceV2'),
  CommandLogServiceV2: Symbol.for('CommandLogServiceV2'),
  StatsServiceV2: Symbol.for('StatsServiceV2'),
  AIServiceV2: Symbol.for('AIServiceV2'),
  AdvancedAIServiceV2: Symbol.for('AdvancedAIServiceV2'),
  PersonalityManagerV2: Symbol.for('PersonalityManagerV2'),
  ConversationHistoryServiceV2: Symbol.for('ConversationHistoryServiceV2'),
  KeyRotationManagerV2: Symbol.for('KeyRotationManagerV2'),
  GenerativeAICallerV2: Symbol.for('GenerativeAICallerV2'),
  KeyRotationMonitorV2: Symbol.for('KeyRotationMonitorV2'),
  RateLimitingServiceV2: Symbol.for('RateLimitingServiceV2'),
  CacheServiceV2: Symbol.for('CacheServiceV2'),
  SentimentAnalysisServiceV2: Symbol.for('SentimentAnalysisServiceV2'),
  MonitoringServiceV2: Symbol.for('MonitoringServiceV2'),
  TroubleshootingServiceV2: Symbol.for('TroubleshootingServiceV2'),
  AniversarioServiceV2: Symbol.for('AniversarioServiceV2'),
  LembreteAniversarioServiceV2: Symbol.for('LembreteAniversarioServiceV2'),
  SignoServiceV2: Symbol.for('SignoServiceV2'),
  KeyRotationServiceV2: Symbol.for('KeyRotationServiceV2'),
  OptimizedKeyRotationServiceV2: Symbol.for('OptimizedKeyRotationServiceV2'),
  
  // Unified Welcome System
  UnifiedWelcomeServiceV2: Symbol.for('UnifiedWelcomeServiceV2'),
  UnifiedBemvindoCommandV2: Symbol.for('UnifiedBemvindoCommandV2'),
  UnifiedDespedidaCommandV2: Symbol.for('UnifiedDespedidaCommandV2'),
  DespedidaAddCommandV2: Symbol.for('DespedidaAddCommandV2'),
  // UnifiedBoasVindasCommandV2: Symbol.for('UnifiedBoasVindasCommandV2'), // Removido - consolidado
  UnifiedWelcomeInitializer: Symbol.for('UnifiedWelcomeInitializer'),
  
  // New Services V2
  WelcomeConfigServiceV2: Symbol.for('WelcomeConfigServiceV2'),
  ReactionServiceV2: Symbol.for('ReactionServiceV2'),
  
  // TTS System
  TTSService: Symbol.for('TTSService'),
  TTSCommandV2: Symbol.for('TTSCommandV2'),
  TestarEventosCommandV2: Symbol.for('TestarEventosCommandV2'),
  
  // Journal Services
  JournalTrackingService: Symbol.for('JournalTrackingService'),
  JournalAnalysisService: Symbol.for('JournalAnalysisService'),
  
  // LID Services
  // LidIntegrationService: Symbol.for('LidIntegrationService'), // REMOVIDO - arquivo deletado
  LidResolutionService: Symbol.for('LidResolutionService'),
  LidFallbackService: Symbol.for('LidFallbackService'),
  LidMappingPersistenceService: Symbol.for('LidMappingPersistenceService'),
  
  // Connection Services
  PersistentConnectionManager: Symbol.for('PersistentConnectionManager'),
  
  // V2 Core Managers
  PermissionManagerV2: Symbol.for('PermissionManagerV2'),
  CooldownManagerV2: Symbol.for('CooldownManagerV2'),
  ErrorHandlerV2: Symbol.for('ErrorHandlerV2'),
  ValidationManagerV2: Symbol.for('ValidationManagerV2'),
  
  // V2 Handlers
  MediaHandlerV2: Symbol.for('MediaHandlerV2'),
  GroupHandlerV2: Symbol.for('GroupHandlerV2'),
  UserHandlerV2: Symbol.for('UserHandlerV2'),
  NotificationHandlerV2: Symbol.for('NotificationHandlerV2'),
  
  // V2 Processors
  CommandProcessorV2: Symbol.for('CommandProcessorV2'),
  ContextProcessorV2: Symbol.for('ContextProcessorV2'),
  MessageParserV2: Symbol.for('MessageParserV2'),
  MediaProcessorV2: Symbol.for('MediaProcessorV2'),
  ValidationProcessorV2: Symbol.for('ValidationProcessorV2'),
  ResponseProcessorV2: Symbol.for('ResponseProcessorV2'),
  
  // V2 Core
  CommandManagerV2: Symbol.for('CommandManagerV2'),
  MessageHandlerV2: Symbol.for('MessageHandlerV2'),
  
  // Security
  SecurityValidator: Symbol.for('SecurityValidator'),
  AdvancedRateLimiter: Symbol.for('AdvancedRateLimiter'),
  SecurityMiddleware: Symbol.for('SecurityMiddleware'),
  
  
  // Serviços adicionais
  CommandService: Symbol.for('CommandService'),
  GameService: Symbol.for('GameService'),
  HookManager: Symbol.for('HookManager'),
  WASocket: Symbol.for('WASocket'),
  
  // Tipos faltantes identificados
  IInjectableCommand: Symbol.for('IInjectableCommand'),
  CommandValidator: Symbol.for('CommandValidator'),
  UnifiedCommandService: Symbol.for('UnifiedCommandService'),
  
  // V2 Services (duplicados removidos)
  MemberServiceV2: Symbol.for('MemberServiceV2'),
  WarningServiceV2: Symbol.for('WarningServiceV2'),
  GroupStickerServiceV2: Symbol.for('GroupStickerServiceV2'),
  ReactionHandler: Symbol.for('ReactionHandler'),
  ProfileReactionHandler: Symbol.for('ProfileReactionHandler'),
  MessageCacheServiceV2: Symbol.for('MessageCacheServiceV2'),
};

// Core
import { CommandManager } from '@/core/CommandManager';
import { SimpleConnection } from '@/core/SimpleConnection';
import { StartupManager } from '@/core/StartupManager';
import { UnifiedMessageHandler } from '@/core/UnifiedMessageHandler';
import { HealthCheckService } from '@/core/HealthCheck';
import { HealthServer } from '@/core/HealthServer';
import { CommandManagerV2 } from '@/core/v2/CommandManagerV2';
import { MessageHandlerV2 } from '@/core/v2/MessageHandlerV2';
import { CommandQueue } from '@/core/CommandQueue';
import { UserServiceV2 } from '@/services/v2/UserServiceV2';
import { MessageLogServiceV2 } from '@/services/v2/MessageLogServiceV2';
import { AntilinkServiceV2 } from '@/services/v2/AntilinkServiceV2';
import { AniversarioServiceV2 } from '@/services/v2/AniversarioServiceV2';
import { LembreteAniversarioServiceV2 } from '@/services/v2/LembreteAniversarioServiceV2';
import { SignoServiceV2 } from '@/services/v2/SignoServiceV2';
import { ReapresentacaoServiceV2 } from '@/services/v2/ReapresentacaoServiceV2';
import { EventServiceV2 } from '@/services/v2/EventServiceV2';
import { EventReactionHandlerV2 } from '@/handlers/EventReactionHandlerV2';
import { EventIntegrationServiceV2 } from '@/services/v2/EventIntegrationServiceV2';
import { MultiConnectionManager } from '@/services/MultiConnectionManager';

// Queue Systems
import { PriorityQueueSystem } from '@/services/PriorityQueueSystem';

// Unified Services
import { UnifiedMessageService } from '@/services/UnifiedMessageService';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { CacheService } from '@/services/CacheService';
import { FunctionToolsService } from '@/services/FunctionToolsService';
import { GroupService } from '@/services/GroupService';
import { NaturalCommandService } from '@/services/NaturalCommandService';
import { AnalyticsService } from '@/services/AnalyticsService';
import { AlertService } from '@/services/AlertService';

// Security Services
import { SecurityValidator } from '@/utils/SecurityValidator';
import { AdvancedRateLimiter } from '@/utils/AdvancedRateLimiter';
import { SecurityMiddleware } from '@/middleware/SecurityMiddleware';
import { CommandValidator } from '@/services/CommandValidator';

// Commands V2
import { PingCommandV2 } from '@/utils/commands/PingCommandV2';
import { MenuCommandV2 } from '@/utils/commands/MenuCommandV2';
import { TutorialCommandV2 } from '@/commands/utils/TutorialCommandV2';
import { TempoCommandV2 } from '@/utils/commands/TempoCommandV2';
import { TodosCommandV2 } from '@/commands/admin/TodosCommandV2';
import { BanirCommandV2 } from '@/commands/admin/BanirCommandV2';
import { PromoverCommandV2 } from '@/commands/admin/PromoverCommandV2';
import { RebaixarCommandV2 } from '@/commands/admin/RebaixarCommandV2';
import { RemoverCommandV2 } from '@/commands/admin/RemoverCommandV2';
import { AdicionarCommandV2 } from '@/commands/admin/AdicionarCommandV2';
import { DesbanirCommandV2 } from '@/commands/admin/DesbanirCommandV2';
import { ConselhoCommandV2 } from '@/utils/commands/ConselhoCommandV2';
import { MotivacaoCommandV2 } from '@/utils/commands/MotivacaoCommandV2';
import { CuriosidadeCommandV2 } from '@/utils/commands/CuriosidadeCommandV2';
import { AdminsCommandV2 } from '@/commands/admin/AdminsCommandV2';
import { AdmsCommandV2 } from '@/commands/admin/AdmsCommandV2';
import { ApagarCommandV2 } from '@/commands/admin/ApagarCommandV2';
import { StatusCommandV2 } from '@/commands/admin/StatusCommandV2';
import { SimpleStickerCommand } from '@/utils/commands/SimpleStickerCommand';

// V2 Core Managers
import { PermissionManagerV2 } from '@/core/v2/PermissionManagerV2';
import { CooldownManagerV2 } from '@/core/v2/CooldownManagerV2';
import { ErrorHandlerV2 } from '@/core/v2/ErrorHandlerV2';
import { ValidationManagerV2 } from '@/core/v2/ValidationManagerV2';

// V2 Handlers
import { MediaHandlerV2 } from '@/handlers/v2/MediaHandlerV2';
import { GroupHandlerV2 } from '@/handlers/v2/GroupHandlerV2';
import { UserHandlerV2 } from '@/handlers/v2/UserHandlerV2';
import { NotificationHandlerV2 } from '@/handlers/v2/NotificationHandlerV2';

// V2 Processors
import { CommandProcessorV2 } from '../processors/v2/CommandProcessorV2';
import { ContextProcessorV2 } from '../processors/v2/ContextProcessorV2';
import { MessageParserV2 } from '../processors/v2/MessageParserV2';
import { MediaProcessorV2 } from '../processors/v2/MediaProcessorV2';
import { ValidationProcessorV2 } from '../processors/v2/ValidationProcessorV2';
import { ResponseProcessorV2 } from '../processors/v2/ResponseProcessorV2';

// V2 Services
import { AIServiceV2 } from '@/services/v2/AIServiceV2';
import { AdvancedAIServiceV2 } from '@/services/v2/AdvancedAIServiceV2';
import { PersonalityManagerV2 } from '@/services/v2/PersonalityManagerV2';
import { ConversationHistoryServiceV2 } from '@/services/v2/ConversationHistoryServiceV2';
import { KeyRotationManagerV2 } from '@/services/v2/KeyRotationManagerV2';
import { GenerativeAICallerV2 } from '@/services/v2/GenerativeAICallerV2';
import { KeyRotationMonitorV2 } from '@/services/v2/KeyRotationMonitorV2';
import { RateLimitingServiceV2 } from '@/services/v2/RateLimitingServiceV2';
import { CacheServiceV2 } from '@/services/v2/CacheServiceV2';
import { SentimentAnalysisServiceV2 } from '@/services/v2/SentimentAnalysisServiceV2';
import { MonitoringServiceV2 } from '@/services/v2/MonitoringServiceV2';
import { TroubleshootingServiceV2 } from '@/services/v2/TroubleshootingServiceV2';

// Owner Commands V2
import { DonoCommandV2 } from '@/commands/owner/DonoCommandV2';
import { BackupCommandV2 } from '@/commands/owner/BackupCommandV2';
import { PerformanceCommandV2 } from '@/commands/owner/PerformanceCommandV2';
import { AddAdminCommandV2 } from '@/commands/owner/AddAdminCommandV2';
import { RmAdminCommandV2 } from '@/commands/owner/RmAdminCommandV2';
import { AdminsListCommandV2 } from '@/commands/owner/AdminsListCommandV2';
import { AlertasCommandV2 } from '@/commands/owner/AlertasCommandV2';
import { AnalyticsCommandV2 } from '@/commands/owner/AnalyticsCommandV2';
import { BlacklistMonitorCommandV2 } from '@/commands/owner/BlacklistMonitorCommandV2';
import { ExportCommandV2 } from '@/commands/owner/ExportCommandV2';
import { ImportCommandV2 } from '@/commands/owner/ImportCommandV2';
import { GruposCommandV2 } from '@/commands/owner/GruposCommandV2';
import { GruposNumerosAtivosCommandV2 } from '@/commands/owner/GruposNumerosAtivosCommandV2';
import { MeuPerfilCommandV2 } from '@/commands/admin/MeuPerfilCommandV2';

// Utils
// Services
import { WarningService } from '@/services/WarningService';
import { UserProfileService } from '@/services/UserProfileService';
import { UnifiedGroupService } from '@/services/UnifiedGroupService';
import { ParticipantService } from '@/services/ParticipantService';
import { AuditService } from '@/services/AuditService';
import { AIService } from '@/services/AIService';
import { PersonalityService } from '@/services/PersonalityService';
import { BioExtractorService } from '@/services/BioExtractorService';
import { AutoGroupDetectionService } from '@/services/AutoGroupDetectionService';
import { GroupStatsService } from '@/services/GroupStatsService';
import { UnifiedDataService } from '@/services/UnifiedDataService';
import { OptimizedDataService } from '@/services/OptimizedDataService';
import { JournalTrackingService } from '@/services/JournalTrackingService';
import { JournalAnalysisService } from '@/services/JournalAnalysisService';
import { DatabaseOptimizer } from '@/services/DatabaseOptimizer';

// V2 Services
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { BotGroupEntryServiceV2 } from '@/services/v2/BotGroupEntryServiceV2';
// ✅ WelcomeAuditor removido - sistema legado

// ✅ DEPENDÊNCIAS CIRCULARES RESOLVIDAS
// - Removido import direto do container em UnifiedEventHandlerV2
// - Centralizado em container-v2.ts apenas

// Validators
import { DatabaseValidator } from '@/validators/DatabaseValidator';
import { ValidationLogger } from '@/validators/ValidationLogger';
import { DataRecoveryService } from '@/validators/DataRecoveryService';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { SystemMonitor } from '@/monitoring/SystemMonitor';
// import { MonitoringDashboard } from '@/monitoring/MonitoringDashboard'; // REMOVIDO
import { BackupService } from '@/backup/BackupService';
import { NotificationService } from '@/notifications/NotificationService';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { GroupStickerServiceV2 } from '@/services/v2/GroupStickerServiceV2';
import { ReactionHandler } from '@/handlers/ReactionHandler';
import { ProfileReactionHandler } from '@/handlers/ProfileReactionHandler';
import { MessageCacheServiceV2 } from '@/services/v2/MessageCacheServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { ReactionServiceV2 } from '@/services/v2/ReactionServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { WarningServiceV2 } from '@/services/v2/WarningServiceV2';
import { PersistentConnectionManager } from '@/services/PersistentConnectionManager';
import { KeyRotationServiceV2 } from '@/services/v2/KeyRotationServiceV2';
import { OptimizedKeyRotationServiceV2 } from '@/services/v2/OptimizedKeyRotationServiceV2';

// Music Commands V2
import { LetraCommandV2 } from '@/commands/music/LetraCommandV2';
import { VozCommandV2 } from '@/commands/music/VozCommandV2';
import { QualMusicaCommandV2 } from '@/commands/music/QualMusicaCommandV2';
import { OuvirCommandV2 } from '@/commands/music/OuvirCommandV2';
import { EfeitoAudioCommandV2 } from '@/commands/music/EfeitoAudioCommandV2';
import { DefinitivePlayCommandV2 } from '@/commands/music/DefinitivePlayCommandV2';
import { FbCommandV2 } from '@/commands/download/FbCommandV2';
import { IgCommandV2 } from '@/commands/download/IgCommandV2';
import { TkCommandV2 } from '@/commands/download/TkCommandV2';
import { XCommandV2 } from '@/commands/download/XCommandV2';
import { YtCommandV2 } from '@/commands/download/YtCommandV2';
import { ImgCommandV2 } from '@/commands/download/ImgCommandV2';
import { BlacklistCommandV2 } from '@/commands/admin/BlacklistCommandV2';
import { AntilinkCommandV2 } from '@/commands/admin/AntilinkCommandV2';
import { MutarCommandV2 } from '@/commands/admin/MutarCommandV2';
import { WelcomeService } from '@/services/WelcomeService';

// Unified Welcome System
import { UnifiedWelcomeServiceV2 } from '@/services/v2/UnifiedWelcomeServiceV2';
import { UnifiedBemvindoCommandV2 } from '@/commands/admin/UnifiedBemvindoCommandV2';
import { UnifiedDespedidaCommandV2 } from '@/commands/admin/UnifiedDespedidaCommandV2';
import { DespedidaAddCommandV2 } from '@/commands/admin/DespedidaAddCommandV2';
// import { UnifiedBoasVindasCommandV2 } from '@/commands/admin/UnifiedBoasVindasCommandV2'; // Removido - consolidado

// New Services V2
import { WelcomeConfigServiceV2 } from '@/services/v2/WelcomeConfigServiceV2';

// TTS System
import { TTSService } from '@/services/TTSService';

// Legacy Welcome Commands (for compatibility)
// ❌ COMANDOS LEGADOS REMOVIDOS - Usar apenas comandos unificados
// import { BemvindoCommandV2 } from '@/commands/admin/BemvindoCommandV2';
// import { BoasVindasCommandV2 } from '@/commands/admin/BoasVindasCommandV2';
// import { DespedidaCommandV2 } from '@/commands/admin/DespedidaCommandV2';
import { UnifiedWelcomeInitializer } from '@/core/UnifiedWelcomeInitializer';
import { RegrasCommandV2 } from '@/commands/admin/RegrasCommandV2';
import { AdvertirCommandV2 } from '@/commands/admin/AdvertirCommandV2';
import { LimparAdvertenciasCommandV2 } from '@/commands/admin/LimparAdvertenciasCommandV2';
import { AvisosCommandV2 } from '@/commands/admin/AvisosCommandV2';
import { ComandosCommandV2 } from '@/commands/admin/ComandosCommandV2';
import { EstatisticasCommandV2 } from '@/commands/admin/EstatisticasCommandV2';
import { LogsCommandV2 } from '@/commands/admin/LogsCommandV2';
import { EmergenciaCommandV2 } from '@/commands/admin/EmergenciaCommandV2';
import { InativosCommandV2 } from '@/commands/admin/InativosCommandV2';
import { NovatosCommandV2 } from '@/commands/admin/NovatosCommandV2';
import { TopativosCommandV2 } from '@/commands/admin/TopativosCommandV2';
import { RankingCommandV2 } from '@/commands/admin/RankingCommandV2';
import { SilenciarCommandV2 } from '@/commands/admin/SilenciarCommandV2';
import { LiberarCommandV2 } from '@/commands/admin/LiberarCommandV2';
import { LinkCommandV2 } from '@/commands/admin/LinkCommandV2';
import { RlinkCommandV2 } from '@/commands/admin/RlinkCommandV2';
import { MudarNomeCommandV2 } from '@/commands/admin/MudarNomeCommandV2';
import { MudarDescCommandV2 } from '@/commands/admin/MudarDescCommandV2';
import { MudarFotoCommandV2 } from '@/commands/admin/MudarFotoCommandV2';
import { CacheCommandV2 } from '@/commands/admin/CacheCommandV2';
import { ErrosCommandV2 } from '@/commands/admin/ErrosCommandV2';
import { GrupoCommandV2 } from '@/commands/admin/GrupoCommandV2';
import { HistoricoCommandV2 } from '@/commands/admin/HistoricoCommandV2';
import { IaConfigCommandV2 } from '@/commands/admin/IaConfigCommandV2';
import { MidiaCommandV2 } from '@/commands/admin/MidiaCommandV2';
import { MmCommandV2 } from '@/commands/admin/MmCommandV2';
import { PalavrasProibidasCommandV2 } from '@/commands/admin/PalavrasProibidasCommandV2';
import { PersonalidadeCommandV2 } from '@/commands/admin/PersonalidadeCommandV2';
import { ReapCommandV2 } from '@/commands/admin/ReapCommandV2';
import { RemoverFigCommandV2 } from '@/commands/admin/RemoverFigCommandV2';
import { BanirFigCommandV2 } from '@/commands/admin/BanirFigCommandV2';
import { TestStickerCommandV2 } from '@/commands/admin/TestStickerCommandV2';
// import { DebugCommandV2 } from '@/commands/admin/DebugCommandV2';
// import { TestAdminCommandV2 } from '@/commands/admin/TestAdminCommandV2';
import { AddfiltrosCommandV2 } from '@/commands/admin/AddfiltrosCommandV2';
import { RmfiltrosCommandV2 } from '@/commands/admin/RmfiltrosCommandV2';
import { BrincadeiraCommandV2 } from '@/commands/admin/BrincadeiraCommandV2';
import { DatabaseCommandV2 } from '@/commands/admin/DatabaseCommandV2';
import { DadosGrupoCommandV2 } from '@/commands/admin/DadosGrupoCommandV2';
import { DesativarCommandV2 } from '@/commands/admin/DesativarCommandV2';
import { LimparBlacklistCommandV2 } from '@/commands/admin/LimparBlacklistCommandV2';
import { RmavisoCommandV2 } from '@/commands/admin/RmAvisoCommandV2';
import { RelatorioGruposCommandV2 } from '@/commands/admin/RelatorioGruposCommandV2';
import { ResumoCommandV2 } from '@/commands/admin/ResumoCommandV2';
import { RevelarCommandV2 } from '@/commands/admin/RevelarCommandV2';
// import { LidIntegrationService } from '@/services/LidIntegrationService'; // REMOVIDO - arquivo deletado
import { StatsCommandV2 } from '@/commands/admin/StatsCommandV2';
import { StatusIaCommandV2 } from '@/commands/admin/StatusIaCommandV2';
import { TestarGeminiCommandV2 } from '@/commands/admin/TestarGeminiCommandV2';
import { TimeCommandV2 } from '@/commands/admin/TimeCommandV2';
import { TTSCommandV2 } from '@/commands/admin/TtsCommandV2';
import { ZerarAvisosCommandV2 } from '@/commands/admin/ZerarAvisosCommandV2';
import { IaCommandV2 } from '@/commands/admin/IaCommandV2';
import { PraticasIniciarCommandV2 } from '@/commands/admin/PraticasIniciarCommandV2';
import { PraticasPausarCommandV2 } from '@/commands/admin/PraticasPausarCommandV2';
import { PraticasContinuarCommandV2 } from '@/commands/admin/PraticasContinuarCommandV2';
import { PraticasFinalizarCommandV2 } from '@/commands/admin/PraticasFinalizarCommandV2';
import { PraticasProximaCommandV2 } from '@/commands/admin/PraticasProximaCommandV2';
import { PraticasRevelarCommandV2 } from '@/commands/admin/PraticasRevelarCommandV2';

// User Commands V2
import { MeusDadosCommandV2 } from '@/commands/user/MeusDadosCommandV2';
import { FeedbackCommandV2 } from '@/commands/user/FeedbackCommandV2';
import { KarmaCommandV2 } from '@/commands/user/KarmaCommandV2';
import { CrushSecretoCommandV2 } from '@/commands/user/CrushSecretoCommandV2';
import { BffCommandV2 } from '@/commands/user/BffCommandV2';
import { RivalCommandV2 } from '@/commands/user/RivalCommandV2';
import { DuplaCommandV2 } from '@/commands/user/DuplaCommandV2';
import { PoliamorCommandV2 } from '@/commands/user/PoliamorCommandV2';
import { ConselhoAmorosoCommandV2 } from '@/commands/user/ConselhoAmorosoCommandV2';
import { AmantesCommandV2 } from '@/commands/user/AmantesCommandV2';
import { MentirosoCommandV2 } from '@/commands/user/MentirosoCommandV2';
import { AnonimatoCommandV2 } from '@/commands/user/AnonimatoCommandV2';
import { MeumatchCommandV2 } from '@/commands/user/MeumatchCommandV2';
import { InstaCommandV2 } from '@/commands/user/InstaCommandV2';
import { NiverCommandV2 } from '@/commands/user/NiverCommandV2';
import { LembreteAniversarioCommandV2 } from '@/commands/admin/LembreteAniversarioCommandV2';
import { SignosCommandV2 } from '@/commands/user/SignosCommandV2';
import { QuemFicaComQuemCommandV2 } from '@/commands/user/QuemFicaComQuemCommandV2';
import { EventCommandV2 } from '@/commands/admin/EventCommandV2';
import { TestarEventosCommandV2 } from '@/commands/admin/TestarEventosCommandV2';
import { EgoometroCommandV2 } from '@/commands/user/EgoometroCommandV2';
import { GatoometroCommandV2 } from '@/commands/user/GatoometroCommandV2';
import { InimigoCommandV2 } from '@/commands/user/InimigoCommandV2';
import { SantometroCommandV2 } from '@/commands/user/SantometroCommandV2';
import { SemPerfilCommandV2 } from '@/commands/user/SemPerfilCommandV2';
import { DiagnosticoCommandV2 } from '@/commands/user/DiagnosticoCommandV2';
import { PerfilCommandV2 } from '@/commands/user/PerfilCommandV2';
import { VerPerfilCommandV2 } from '@/commands/user/VerPerfilCommandV2';
import { GeneroCommandV2 } from '@/commands/user/GeneroCommandV2';
import { InstaListaCommandV2 } from '@/commands/user/InstaListaCommandV2';
import { SignoListaCommandV2 } from '@/commands/user/SignoListaCommandV2';
import { SortearCommandV2 } from '@/commands/user/SortearCommandV2';
import { RelacionamentoCommandV2 } from '@/commands/user/RelacionamentoCommandV2';
import { ReapresentacaoCommandV2 } from '@/commands/user/ReapresentacaoCommandV2';


// Utils Commands V2
import { LembreteCommandV2 } from '@/utils/commands/LembreteCommandV2';
import { BuscarCommandV2 } from '@/utils/commands/BuscarCommandV2';
import { CoinflipCommandV2 } from '@/utils/commands/CoinflipCommandV2';
import { SorteCommandV2 } from '@/utils/commands/SorteCommandV2';
import { AudioCommandV2 } from '@/utils/commands/AudioCommandV2';
import { EmojiMixCommandV2 } from '@/utils/commands/EmojimixCommandV2';
import { FodeousomeCommandV2 } from '@/utils/commands/FodeousomeCommandV2';
import { SttCommandV2 } from '@/utils/commands/SttCommandV2';
import { SsfCommandV2 } from '@/utils/commands/SsfCommandV2';
import { SimgCommandV2 } from '@/utils/commands/SimgCommandV2';
import { StCommandV2 } from '@/utils/commands/StCommandV2';
import { BafometroCommandV2 } from '@/utils/commands/BafometroCommandV2';
import { UtilsBrincadeiraCommandV2 } from '@/utils/commands/BrincadeiraCommandV2';
import { CasalCommandV2 } from '@/utils/commands/CasalCommandV2';
import { CornometroCommandV2 } from '@/utils/commands/CornometroCommandV2';
import { CrushometroCommandV2 } from '@/utils/commands/CrushometroCommandV2';
import { UtilsFofocaCommandV2 } from '@/utils/commands/FofocaCommandV2';
import { GaydometroCommandV2 } from '@/utils/commands/GaydometroCommandV2';
import { IdadeMentalCommandV2 } from '@/utils/commands/IdadeMentalCommandV2';
import { UtilsIntrigaCommandV2 } from '@/utils/commands/IntrigaCommandV2';
import { MenageCommandV2 } from '@/utils/commands/MenageCommandV2';
import { NerdometroCommandV2 } from '@/utils/commands/NerdometroCommandV2';
import { NojoometroCommandV2 } from '@/utils/commands/NojoometroCommandV2';
import { ParCommandV2 } from '@/utils/commands/ParCommandV2';
import { QuemCommandV2 } from '@/utils/commands/QuemCommandV2';
import { SexyometroCommandV2 } from '@/utils/commands/SexyometroCommandV2';
import { SurubaCommandV2 } from '@/utils/commands/SurubaCommandV2';
import { VelhaometroCommandV2 } from '@/utils/commands/VelhaometroCommandV2';
import { StickerAnimadoCommandV2 } from '@/utils/commands/StickerAnimadoCommandV2';
import { StickerAvancadoCommandV2 } from '@/utils/commands/StickerAvancadoCommandV2';
import { StickerFotoCommandV2 } from '@/utils/commands/StickerFotoCommandV2';
import { StickerTextoCommandV2 } from '@/utils/commands/StickerTextoCommandV2';
import { StickerVideoCommandV2 } from '@/utils/commands/StickerVideoCommandV2';
// import { TesteCommandV2 } from '@/utils/commands/TesteCommandV2';
// import { TesteMensagensCommandV2 } from '@/utils/commands/TesteMensagensCommandV2';
// import { TesteMidiaCommandV2 } from '@/utils/commands/TesteMidiaCommandV2';
import { TestPerfilCommandV2 } from '@/utils/commands/TestPerfilCommandV2';
import { MigrarPerfisCommandV2 } from '@/commands/admin/MigrarPerfisCommandV2';
import { TestarBlacklistCommandV2 } from '@/commands/admin/TestarBlacklistCommandV2';
// import { TestePermissoesCommandV2 } from '@/utils/commands/TestePermissoesCommandV2';
// import { TesteStickersCommandV2 } from '@/utils/commands/TesteStickersCommandV2';
// import { TesteViewOnceCommandV2 } from '@/utils/commands/TesteViewOnceCommandV2';

// Brincadeiras Commands V2
import { BamCommandV2 } from '@/commands/brincadeiras/BamCommandV2';
import { ConfissaoCommandV2 } from '@/commands/brincadeiras/ConfissaoCommandV2';
import { PppCommandV2 } from '@/commands/brincadeiras/PppCommandV2';
import { AvdCommandV2 } from '@/commands/brincadeiras/AvdCommandV2';
import { RevomerCommandV2 } from '@/commands/brincadeiras/RevomerCommandV2';

// AI Commands V2
import { FofocaCommandV2 } from '@/commands/ai/FofocaCommandV2';
import { IntrigaCommandV2 } from '@/commands/ai/IntrigaCommandV2';

// Utility Commands V2
import { AnimesCommandV2 } from '@/commands/utility/AnimesCommandV2';
import { FilmesCommandV2 } from '@/commands/utility/FilmesCommandV2';
import { MangasCommandV2 } from '@/commands/utility/MangasCommandV2';
import { SeriesCommandV2 } from '@/commands/utility/SeriesCommandV2';
import { QualAnimeCommandV2 } from '@/commands/utility/QualAnimeCommandV2';

// Misc Commands V2
import { PerfilStatsCommandV2 } from '@/commands/misc/PerfilStatsCommandV2';

/**
 * 🏗️ CONTAINER SIMPLIFICADO V2
 * 
 * Nova versão do container com apenas os tipos essenciais.
 * Reduz de 103+ tipos para menos de 20.
 */
// Criar container global
const container = new Container();

export function createContainerV2(): Container {

  console.log('🏗️ [Container V2] Criando container simplificado...');

  // ========================================
  // 🎯 CORE SERVICES (ESSENCIAIS)
  // ========================================
  
  // Binding do próprio container
  container.bind<Container>(TYPES.Container)
    .toConstantValue(container);

  // Binding do MongoClient
  container.bind<MongoClient>(TYPES.MongoClient)
    .toConstantValue(new MongoClient(process.env.MONGODB_URI || 'mongodb://localhost:27017'));
  
  container.bind<CommandManager>(TYPES.CommandManager)
    .to(CommandManager)
    .inSingletonScope();

  container.bind<UnifiedMessageHandler>(TYPES.UnifiedMessageHandler)
    .to(UnifiedMessageHandler)
    .inSingletonScope();

  container.bind<UnifiedDataService>(TYPES.UnifiedDataService)
    .to(UnifiedDataService)
    .inSingletonScope();

  container.bind<OptimizedDataService>(TYPES.OptimizedDataService)
    .to(OptimizedDataService)
    .inSingletonScope();

  container.bind<SimpleConnection>(TYPES.BotV2)
    .to(SimpleConnection)
    .inSingletonScope();

  container.bind<MultiConnectionManager>(TYPES.MultiConnectionManager)
    .to(MultiConnectionManager)
    .inSingletonScope();
  // container.bind<Bot>(TYPES.Bot)
  //   .to(Bot)
  //   .inSingletonScope();

  container.bind<HealthCheckService>(TYPES.HealthCheckService)
    .to(HealthCheckService)
    .inSingletonScope();

  container.bind<HealthServer>(TYPES.HealthServer)
    .to(HealthServer)
    .inSingletonScope();

  container.bind<CommandManagerV2>(TYPES.CommandManagerV2)
    .to(CommandManagerV2)
    .inSingletonScope();

  // MessageHandlerV2 movido para depois dos serviços de dependência

  // Queue Systems
  container.bind<CommandQueue>(TYPES.CommandQueue)
    .to(CommandQueue)
    .inSingletonScope();

  container.bind<PriorityQueueSystem>(TYPES.PriorityQueueSystem)
    .to(PriorityQueueSystem)
    .inSingletonScope();

  container.bind<UserServiceV2>(TYPES.UserServiceV2)
    .to(UserServiceV2)
    .inSingletonScope();

  container.bind<AniversarioServiceV2>(TYPES.AniversarioServiceV2)
    .to(AniversarioServiceV2)
    .inSingletonScope();

  container.bind<LembreteAniversarioServiceV2>(TYPES.LembreteAniversarioServiceV2)
    .to(LembreteAniversarioServiceV2)
    .inSingletonScope();

  container.bind<SignoServiceV2>(TYPES.SignoServiceV2)
    .to(SignoServiceV2)
    .inSingletonScope();




  container.bind<MessageLogServiceV2>(TYPES.MessageLogServiceV2)
    .to(MessageLogServiceV2)
    .inSingletonScope();

  // AntilinkServiceV2 movido para depois do GroupServiceV2 para resolver dependências

  container.bind<StartupManager>(TYPES.StartupManager)
    .to(StartupManager)
    .inSingletonScope();

  // ========================================
  // 🏗️ UNIFIED SERVICES (CONSOLIDADOS)
  // ========================================
  
  container.bind<UnifiedGroupService>(TYPES.UnifiedGroupService)
    .to(UnifiedGroupService)
    .inSingletonScope();

  container.bind<AnalyticsService>(TYPES.AnalyticsService)
    .to(AnalyticsService)
    .inSingletonScope();

  container.bind<UnifiedMessageService>(TYPES.UnifiedMessageService)
    .to(UnifiedMessageService)
    .inSingletonScope();

  container.bind<PerformanceMonitor>(TYPES.PerformanceMonitor)
    .to(PerformanceMonitor)
    .inSingletonScope();

  container.bind<DatabaseOptimizer>(TYPES.DatabaseOptimizer)
    .to(DatabaseOptimizer)
    .inSingletonScope();

  container.bind<CacheService>(TYPES.CacheService)
    .to(CacheService)
    .inSingletonScope();

  container.bind<ParticipantService>(TYPES.ParticipantService)
    .to(ParticipantService)
    .inSingletonScope();

  container.bind<AuditService>(TYPES.AuditService)
    .to(AuditService)
    .inSingletonScope();

  container.bind<AIService>(TYPES.AIService)
    .to(AIService)
    .inSingletonScope();

  container.bind<PersonalityService>(TYPES.PersonalityService)
    .to(PersonalityService)
    .inSingletonScope();

  container.bind<FunctionToolsService>(TYPES.FunctionToolsService)
    .to(FunctionToolsService)
    .inSingletonScope();

  // REMOVIDO: Binding para TYPES.GroupService antigo - usando UnifiedGroupService
  // container.bind<GroupService>(TYPES.GroupService)
  //   .to(GroupService)
  //   .inSingletonScope();

  container.bind<BioExtractorService>(TYPES.BioExtractorService)
    .to(BioExtractorService)
    .inSingletonScope();

  container.bind<NaturalCommandService>(TYPES.NaturalCommandService)
    .to(NaturalCommandService)
    .inSingletonScope();

  container.bind<AlertService>(TYPES.AlertService)
    .to(AlertService)
    .inSingletonScope();

  container.bind<AutoGroupDetectionService>(TYPES.AutoGroupDetectionService)
    .to(AutoGroupDetectionService)
    .inSingletonScope();

  // Journal Services
  container.bind<JournalTrackingService>(TYPES.JournalTrackingService)
    .to(JournalTrackingService)
    .inSingletonScope();
    
  container.bind<JournalAnalysisService>(TYPES.JournalAnalysisService)
    .to(JournalAnalysisService)
    .inSingletonScope();

  // LID Services
  // container.bind<LidIntegrationService>(TYPES.LidIntegrationService) // REMOVIDO - arquivo deletado
  //   .to(LidIntegrationService)
  //   .inSingletonScope();

  container.bind<GroupStatsService>(TYPES.GroupStatsService)
    .to(GroupStatsService)
    .inSingletonScope();

  container.bind<UnifiedDataService>(TYPES.UnifiedDataService)
    .to(UnifiedDataService)
    .inSingletonScope();

  container.bind<WarningService>(TYPES.WarningService)
    .to(WarningService)
    .inSingletonScope();

  container.bind<UserProfileService>(TYPES.UserProfileService)
    .to(UserProfileService)
    .inSingletonScope();

  // ========================================
  // 🆕 V2 SERVICES (NOVOS)
  // ========================================
  
  // V2 Core Managers
  container.bind<PermissionManagerV2>(TYPES.PermissionManagerV2)
    .to(PermissionManagerV2)
    .inSingletonScope();

  container.bind<CooldownManagerV2>(TYPES.CooldownManagerV2)
    .to(CooldownManagerV2)
    .inSingletonScope();

  container.bind<ErrorHandlerV2>(TYPES.ErrorHandlerV2)
    .to(ErrorHandlerV2)
    .inSingletonScope();

  container.bind<ValidationManagerV2>(TYPES.ValidationManagerV2)
    .to(ValidationManagerV2)
    .inSingletonScope();

  // V2 Handlers
  container.bind<MediaHandlerV2>(TYPES.MediaHandlerV2)
    .to(MediaHandlerV2)
    .inSingletonScope();

  container.bind<GroupHandlerV2>(TYPES.GroupHandlerV2)
    .to(GroupHandlerV2)
    .inSingletonScope();

  container.bind<UserHandlerV2>(TYPES.UserHandlerV2)
    .to(UserHandlerV2)
    .inSingletonScope();

  container.bind<NotificationHandlerV2>(TYPES.NotificationHandlerV2)
    .to(NotificationHandlerV2)
    .inSingletonScope();

  // V2 Processors
  container.bind<CommandProcessorV2>(TYPES.CommandProcessorV2)
    .to(CommandProcessorV2)
    .inSingletonScope();

  container.bind<ContextProcessorV2>(TYPES.ContextProcessorV2)
    .to(ContextProcessorV2)
    .inSingletonScope();

  container.bind<MessageParserV2>(TYPES.MessageParserV2)
    .to(MessageParserV2)
    .inSingletonScope();

  container.bind<MediaProcessorV2>(TYPES.MediaProcessorV2)
    .to(MediaProcessorV2)
    .inSingletonScope();

  container.bind<ValidationProcessorV2>(TYPES.ValidationProcessorV2)
    .to(ValidationProcessorV2)
    .inSingletonScope();

  container.bind<ResponseProcessorV2>(TYPES.ResponseProcessorV2)
    .to(ResponseProcessorV2)
    .inSingletonScope();
  
  container.bind<GroupServiceV2>(TYPES.GroupServiceV2)
    .to(GroupServiceV2)
    .inSingletonScope();

  container.bind<BotGroupEntryServiceV2>(TYPES.BotGroupEntryServiceV2)
    .to(BotGroupEntryServiceV2)
    .inSingletonScope();

  container.bind<UnifiedWelcomeServiceV2>(TYPES.UnifiedWelcomeServiceV2)
    .to(UnifiedWelcomeServiceV2)
    .inSingletonScope();

  // New Services V2
  container.bind<WelcomeConfigServiceV2>(TYPES.WelcomeConfigServiceV2)
    .to(WelcomeConfigServiceV2)
    .inSingletonScope();

  container.bind<ReactionServiceV2>(TYPES.ReactionServiceV2)
    .to(ReactionServiceV2)
    .inSingletonScope();

  // TTS System
  container.bind<TTSService>(TYPES.TTSService)
    .to(TTSService)
    .inSingletonScope();
  
  container.bind<TTSCommandV2>(TYPES.TTSCommandV2)
    .to(TTSCommandV2)
    .inSingletonScope();

  container.bind<TestarEventosCommandV2>(TYPES.TestarEventosCommandV2)
    .to(TestarEventosCommandV2)
    .inSingletonScope();

  // Serviços já registrados acima - removendo duplicatas

  // Validators
  container.bind<DatabaseValidator>(TYPES.DatabaseValidator)
    .to(DatabaseValidator)
    .inSingletonScope();

  container.bind<ValidationLogger>(TYPES.ValidationLogger)
    .to(ValidationLogger)
    .inSingletonScope();

  container.bind<DataRecoveryService>(TYPES.DataRecoveryService)
    .to(DataRecoveryService)
    .inSingletonScope();

        container.bind<ValidationPipeline>(TYPES.ValidationPipeline)
          .to(ValidationPipeline)
          .inSingletonScope();

        // Monitoring
        container.bind<SystemMonitor>(TYPES.SystemMonitor)
          .to(SystemMonitor)
          .inSingletonScope();

        // container.bind<MonitoringDashboard>(TYPES.MonitoringDashboard) // REMOVIDO
        //   .to(MonitoringDashboard)
        //   .inSingletonScope();

        // Backup & Notifications
        container.bind<BackupService>(TYPES.BackupService)
          .to(BackupService)
          .inSingletonScope();

        container.bind<NotificationService>(TYPES.NotificationService)
          .to(NotificationService)
          .inSingletonScope();

  // AntilinkServiceV2 - Sistema de proteção contra links
  container.bind<AntilinkServiceV2>(TYPES.AntilinkServiceV2)
    .to(AntilinkServiceV2)
    .inSingletonScope();

  // MessageHandlerV2 registrado após todos os serviços de dependência
  container.bind<MessageHandlerV2>(TYPES.MessageHandlerV2)
    .to(MessageHandlerV2)
    .inSingletonScope();


  // ❌ BINDING REMOVIDO - Sistema legado
  // container.bind<WelcomeAuditor>(TYPES.WelcomeAuditor)
  //   .to(WelcomeAuditor)
  //   .inSingletonScope();

  container.bind<MemberServiceV2>(TYPES.MemberServiceV2)
    .to(MemberServiceV2)
    .inSingletonScope();


  container.bind<GroupStickerServiceV2>(TYPES.GroupStickerServiceV2)
    .to(GroupStickerServiceV2)
    .inSingletonScope();

  container.bind<ReactionHandler>(TYPES.ReactionHandler)
    .to(ReactionHandler)
    .inSingletonScope();

  container.bind<ProfileReactionHandler>(TYPES.ProfileReactionHandler)
    .to(ProfileReactionHandler)
    .inSingletonScope();

  container.bind<MessageCacheServiceV2>(TYPES.MessageCacheServiceV2)
    .to(MessageCacheServiceV2)
    .inSingletonScope();


  container.bind<MessageServiceV2>(TYPES.MessageServiceV2)
    .to(MessageServiceV2)
    .inSingletonScope();

  container.bind<CommandLogServiceV2>(TYPES.CommandLogServiceV2)
    .to(CommandLogServiceV2)
    .inSingletonScope();

  // ReactionServiceV2 já registrado acima

  container.bind<StatsServiceV2>(TYPES.StatsServiceV2)
    .to(StatsServiceV2)
    .inSingletonScope();


  container.bind<PersistentConnectionManager>(TYPES.PersistentConnectionManager)
    .toDynamicValue(() => {
      const config = {
        useMongoDB: true,
        mongoUri: process.env.MONGODB_URI || 'mongodb+srv://amandav2:amanda123@amandav2.wgtxnhb.mongodb.net/amandav2?retryWrites=true&w=majority&appName=amandav2',
        mongoDbName: process.env.MONGODB_DB_NAME || 'amanda_bot',
        sessionCollection: 'whatsapp_sessions',
        maxReconnectAttempts: 10,
        baseReconnectDelay: 500,
        maxReconnectDelay: 10000,
        connectTimeoutMs: 120000,
        keepAliveIntervalMs: 60000,
        retryRequestDelayMs: 2000,
        defaultQueryTimeoutMs: 30000,
        markOnlineOnConnect: true,
        generateHighQualityLinkPreview: true,
        syncFullHistory: false,
        fireInitQueries: true,
        emitOwnEvents: true,
        enableBackup: false,
        backupInterval: 300000,
        shouldSyncHistoryMessage: () => true,
        shouldIgnoreJid: () => false,
        getMessage: async (key: any) => {
          return undefined;
        }
      };
      return new PersistentConnectionManager(config);
    })
    .inSingletonScope();

  container.bind<AIServiceV2>(TYPES.AIServiceV2)
    .to(AIServiceV2)
    .inSingletonScope();

  container.bind<AdvancedAIServiceV2>(TYPES.AdvancedAIServiceV2)
    .to(AdvancedAIServiceV2)
    .inSingletonScope();

  // ConversationHistoryServiceV2 precisa vir primeiro (é usado pelo AIServiceV2)
  container.bind<ConversationHistoryServiceV2>(TYPES.ConversationHistoryServiceV2)
    .to(ConversationHistoryServiceV2)
    .inSingletonScope();

  container.bind<PersonalityManagerV2>(TYPES.PersonalityManagerV2)
    .to(PersonalityManagerV2)
    .inSingletonScope();

  // Key Rotation System V2
  container.bind<KeyRotationManagerV2>(TYPES.KeyRotationManagerV2)
    .to(KeyRotationManagerV2)
    .inSingletonScope();

  container.bind<GenerativeAICallerV2>(TYPES.GenerativeAICallerV2)
    .to(GenerativeAICallerV2)
    .inSingletonScope();

  container.bind<KeyRotationMonitorV2>(TYPES.KeyRotationMonitorV2)
    .to(KeyRotationMonitorV2)
    .inSingletonScope();

  container.bind<RateLimitingServiceV2>(TYPES.RateLimitingServiceV2)
    .to(RateLimitingServiceV2)
    .inSingletonScope();

  container.bind<CacheServiceV2>(TYPES.CacheServiceV2)
    .to(CacheServiceV2)
    .inSingletonScope();

  container.bind<SentimentAnalysisServiceV2>(TYPES.SentimentAnalysisServiceV2)
    .to(SentimentAnalysisServiceV2)
    .inSingletonScope();

  container.bind<MonitoringServiceV2>(TYPES.MonitoringServiceV2)
    .to(MonitoringServiceV2)
    .inSingletonScope();

  container.bind<TroubleshootingServiceV2>(TYPES.TroubleshootingServiceV2)
    .to(TroubleshootingServiceV2)
    .inSingletonScope();

  container.bind<WarningServiceV2>(TYPES.WarningServiceV2)
    .to(WarningServiceV2)
    .inSingletonScope();

  container.bind<ReapresentacaoServiceV2>(TYPES.ReapresentacaoServiceV2)
    .to(ReapresentacaoServiceV2)
    .inSingletonScope();

  container.bind<EventServiceV2>(TYPES.EventServiceV2)
    .to(EventServiceV2)
    .inSingletonScope();

  container.bind<EventReactionHandlerV2>(TYPES.EventReactionHandlerV2)
    .to(EventReactionHandlerV2)
    .inSingletonScope();

  container.bind<EventIntegrationServiceV2>(TYPES.EventIntegrationServiceV2)
    .to(EventIntegrationServiceV2)
    .inSingletonScope();

  container.bind<KeyRotationServiceV2>(TYPES.KeyRotationServiceV2)
    .to(KeyRotationServiceV2)
    .inSingletonScope();

  container.bind<OptimizedKeyRotationServiceV2>(TYPES.OptimizedKeyRotationServiceV2)
    .to(OptimizedKeyRotationServiceV2)
    .inSingletonScope();

  // ========================================
  // 🎯 UNIFIED WELCOME SYSTEM (NOVO)
  // ========================================
  
  // ReapresentacaoServiceV2 já registrado acima

  container.bind<UnifiedWelcomeInitializer>(TYPES.UnifiedWelcomeInitializer)
    .to(UnifiedWelcomeInitializer)
    .inSingletonScope();

  // ========================================
  // 🛡️ SECURITY SERVICES (NOVOS)
  // ========================================
  
  container.bind<SecurityValidator>(TYPES.SecurityValidator)
    .to(SecurityValidator)
    .inSingletonScope();

  container.bind<AdvancedRateLimiter>(TYPES.AdvancedRateLimiter)
    .to(AdvancedRateLimiter)
    .inSingletonScope();

  container.bind<SecurityMiddleware>(TYPES.SecurityMiddleware)
    .to(SecurityMiddleware)
    .inSingletonScope();

  // ========================================
  // 💻 COMANDOS V2 (NOVOS)
  // ========================================
  
  // Registrar comandos da nova estrutura
  container.bind('PingCommandV2').to(PingCommandV2);
  container.bind('MenuCommandV2').to(MenuCommandV2);
  container.bind('TutorialCommandV2').to(TutorialCommandV2);
  container.bind('TempoCommandV2').to(TempoCommandV2);
  container.bind('TodosCommandV2').to(TodosCommandV2);
  container.bind('AdmsCommandV2').to(AdmsCommandV2);
  container.bind('BanirCommandV2').to(BanirCommandV2);
  container.bind('PromoverCommandV2').to(PromoverCommandV2);
  container.bind('RebaixarCommandV2').to(RebaixarCommandV2);
  container.bind('RemoverCommandV2').to(RemoverCommandV2);
  container.bind('AdicionarCommandV2').to(AdicionarCommandV2);
  container.bind('DesbanirCommandV2').to(DesbanirCommandV2);
  container.bind('ConselhoCommandV2').to(ConselhoCommandV2);
  container.bind('MotivacaoCommandV2').to(MotivacaoCommandV2);
  container.bind('CuriosidadeCommandV2').to(CuriosidadeCommandV2);
  container.bind('AdminsCommandV2').to(AdminsCommandV2);
  container.bind('ApagarCommandV2').to(ApagarCommandV2);
  container.bind('StatusCommandV2').to(StatusCommandV2);
  container.bind('SimpleStickerCommand').to(SimpleStickerCommand);

  // Owner Commands V2
  container.bind('DonoCommandV2').to(DonoCommandV2);
  container.bind('BackupCommandV2').to(BackupCommandV2);
  container.bind('PerformanceCommandV2').to(PerformanceCommandV2);
  container.bind('AddAdminCommandV2').to(AddAdminCommandV2);
  container.bind('RmAdminCommandV2').to(RmAdminCommandV2);
  container.bind('AdminsListCommandV2').to(AdminsListCommandV2);
  container.bind('AlertasCommandV2').to(AlertasCommandV2);
  container.bind('AnalyticsCommandV2').to(AnalyticsCommandV2);
  container.bind('BlacklistMonitorCommandV2').to(BlacklistMonitorCommandV2);
  container.bind('ExportCommandV2').to(ExportCommandV2);
  container.bind('ImportCommandV2').to(ImportCommandV2);
  container.bind('GruposCommandV2').to(GruposCommandV2);
  container.bind('GruposNumerosAtivosCommandV2').to(GruposNumerosAtivosCommandV2);

  // Music Commands V2
  container.bind('LetraCommandV2').to(LetraCommandV2);
  container.bind('VozCommandV2').to(VozCommandV2);
  container.bind('QualMusicaCommandV2').to(QualMusicaCommandV2);
  container.bind('OuvirCommandV2').to(OuvirCommandV2);
  container.bind('EfeitoAudioCommandV2').to(EfeitoAudioCommandV2);
  container.bind('PlayCommandV2').to(DefinitivePlayCommandV2);
  container.bind('FbCommandV2').to(FbCommandV2);
  container.bind('IgCommandV2').to(IgCommandV2);
  container.bind('TkCommandV2').to(TkCommandV2);
  container.bind('XCommandV2').to(XCommandV2);
  container.bind('YtCommandV2').to(YtCommandV2);
  container.bind('ImgCommandV2').to(ImgCommandV2);
  container.bind('BlacklistCommandV2').to(BlacklistCommandV2);
  container.bind('AntilinkCommandV2').to(AntilinkCommandV2);
  container.bind('MutarCommandV2').to(MutarCommandV2);
  // ❌ BINDING REMOVIDO - Sistema legado
  // container.bind(TYPES.WelcomeService).to(WelcomeService);
  container.bind('RegrasCommandV2').to(RegrasCommandV2);
  container.bind('AdvertirCommandV2').to(AdvertirCommandV2);
  container.bind('LimparAdvertenciasCommandV2').to(LimparAdvertenciasCommandV2);
  container.bind('AvisosCommandV2').to(AvisosCommandV2);
  container.bind('ComandosCommandV2').to(ComandosCommandV2);
  container.bind('EstatisticasCommandV2').to(EstatisticasCommandV2);
  container.bind('LogsCommandV2').to(LogsCommandV2);
  container.bind('EmergenciaCommandV2').to(EmergenciaCommandV2);
  container.bind('InativosCommandV2').to(InativosCommandV2);
  container.bind('NovatosCommandV2').to(NovatosCommandV2);
  container.bind('TopativosCommandV2').to(TopativosCommandV2);
  container.bind('RankingCommandV2').to(RankingCommandV2);
  container.bind('SilenciarCommandV2').to(SilenciarCommandV2);
  container.bind('LiberarCommandV2').to(LiberarCommandV2);
  container.bind('LinkCommandV2').to(LinkCommandV2);
  container.bind('RlinkCommandV2').to(RlinkCommandV2);
  container.bind('MudarNomeCommandV2').to(MudarNomeCommandV2);
  container.bind('MudarDescCommandV2').to(MudarDescCommandV2);
  container.bind('MudarFotoCommandV2').to(MudarFotoCommandV2);
  
  // Unified Welcome Commands
  container.bind(TYPES.UnifiedBemvindoCommandV2).to(UnifiedBemvindoCommandV2);
  container.bind(TYPES.UnifiedDespedidaCommandV2).to(UnifiedDespedidaCommandV2);
  container.bind(TYPES.DespedidaAddCommandV2).to(DespedidaAddCommandV2);
  // container.bind(TYPES.UnifiedBoasVindasCommandV2).to(UnifiedBoasVindasCommandV2); // Removido - consolidado

  // Legacy Welcome Commands (for compatibility) - DESABILITADOS PARA EVITAR CONFLITOS
  // ❌ BINDINGS DE COMANDOS LEGADOS REMOVIDOS
  // ✅ Apenas comandos unificados são registrados
  container.bind('CacheCommandV2').to(CacheCommandV2);
  container.bind('ErrosCommandV2').to(ErrosCommandV2);
  container.bind('GrupoCommandV2').to(GrupoCommandV2);
  container.bind('HistoricoCommandV2').to(HistoricoCommandV2);
  container.bind('IaCommandV2').to(IaCommandV2);
  container.bind('IaConfigCommandV2').to(IaConfigCommandV2);
  container.bind('MidiaCommandV2').to(MidiaCommandV2);
  container.bind('MmCommandV2').to(MmCommandV2);
  container.bind('PalavrasProibidasCommandV2').to(PalavrasProibidasCommandV2);
  container.bind('PersonalidadeCommandV2').to(PersonalidadeCommandV2);
  container.bind('ReapCommandV2').to(ReapCommandV2);
  container.bind('AddfiltrosCommandV2').to(AddfiltrosCommandV2);
  container.bind('RmfiltrosCommandV2').to(RmfiltrosCommandV2);
  container.bind('BrincadeiraCommandV2').to(BrincadeiraCommandV2);
  container.bind('DatabaseCommandV2').to(DatabaseCommandV2);
  container.bind('DesativarCommandV2').to(DesativarCommandV2);
  container.bind('LimparBlacklistCommandV2').to(LimparBlacklistCommandV2);
  container.bind('RmAvisoCommandV2').to(RmavisoCommandV2);
  container.bind('RelatorioGruposCommandV2').to(RelatorioGruposCommandV2);
  // GruposCommandV2 já registrado acima
  container.bind('ResumoCommandV2').to(ResumoCommandV2);
  container.bind('RevelarCommandV2').to(RevelarCommandV2);
  container.bind('MeuPerfilCommandV2').to(MeuPerfilCommandV2);
  container.bind('RemoverFigCommandV2').to(RemoverFigCommandV2);
  container.bind('BanirFigCommandV2').to(BanirFigCommandV2);
  container.bind('TestStickerCommandV2').to(TestStickerCommandV2);
  // container.bind('DebugCommandV2').to(DebugCommandV2);
  // container.bind('TestAdminCommandV2').to(TestAdminCommandV2);
  container.bind('StatsCommandV2').to(StatsCommandV2);
  container.bind('StatusIaCommandV2').to(StatusIaCommandV2);
  container.bind('TestarGeminiCommandV2').to(TestarGeminiCommandV2);
  container.bind('TimeCommandV2').to(TimeCommandV2);
  container.bind('TTSCommandV2').to(TTSCommandV2);
  container.bind('ZerarAvisosCommandV2').to(ZerarAvisosCommandV2);
  container.bind('PraticasIniciarCommandV2').to(PraticasIniciarCommandV2);
  container.bind('PraticasPausarCommandV2').to(PraticasPausarCommandV2);
  container.bind('PraticasContinuarCommandV2').to(PraticasContinuarCommandV2);
  container.bind('PraticasFinalizarCommandV2').to(PraticasFinalizarCommandV2);
  container.bind('PraticasProximaCommandV2').to(PraticasProximaCommandV2);
  container.bind('PraticasRevelarCommandV2').to(PraticasRevelarCommandV2);

  // User Commands V2
  container.bind('MeusDadosCommandV2').to(MeusDadosCommandV2);
  container.bind('FeedbackCommandV2').to(FeedbackCommandV2);
  container.bind('KarmaCommandV2').to(KarmaCommandV2);
  container.bind('CrushSecretoCommandV2').to(CrushSecretoCommandV2);
  container.bind('BffCommandV2').to(BffCommandV2);
  container.bind('RivalCommandV2').to(RivalCommandV2);
  container.bind('DuplaCommandV2').to(DuplaCommandV2);
  container.bind('PoliamorCommandV2').to(PoliamorCommandV2);
  container.bind('ConselhoAmorosoCommandV2').to(ConselhoAmorosoCommandV2);
  container.bind('AmantesCommandV2').to(AmantesCommandV2);
  container.bind('MentirosoCommandV2').to(MentirosoCommandV2);
  container.bind('AnonimatoCommandV2').to(AnonimatoCommandV2);
  container.bind('MeumatchCommandV2').to(MeumatchCommandV2);
  container.bind('InstaCommandV2').to(InstaCommandV2);
  container.bind('NiverCommandV2').to(NiverCommandV2);
  container.bind('LembreteAniversarioCommandV2').to(LembreteAniversarioCommandV2);
  container.bind('SignosCommandV2').to(SignosCommandV2);
  container.bind('QuemFicaComQuemCommandV2').to(QuemFicaComQuemCommandV2);
  container.bind('ReapresentacaoCommandV2').to(ReapresentacaoCommandV2);
  container.bind('EventCommandV2').to(EventCommandV2);
  container.bind('EgoometroCommandV2').to(EgoometroCommandV2);
  container.bind('GatoometroCommandV2').to(GatoometroCommandV2);
  container.bind('InimigoCommandV2').to(InimigoCommandV2);
  container.bind('SantometroCommandV2').to(SantometroCommandV2);
  container.bind('SemPerfilCommandV2').to(SemPerfilCommandV2);
  container.bind('DiagnosticoCommandV2').to(DiagnosticoCommandV2);
  container.bind('PerfilCommandV2').to(PerfilCommandV2);
  container.bind('VerPerfilCommandV2').to(VerPerfilCommandV2);
  container.bind('GeneroCommandV2').to(GeneroCommandV2);
  container.bind('InstaListaCommandV2').to(InstaListaCommandV2);
  container.bind('SignoListaCommandV2').to(SignoListaCommandV2);
  container.bind('SortearCommandV2').to(SortearCommandV2);
  container.bind('RelacionamentoCommandV2').to(RelacionamentoCommandV2);

  // Brincadeiras Commands V2
  container.bind('ConfissaoCommandV2').to(ConfissaoCommandV2);
  container.bind('BamCommandV2').to(BamCommandV2);
  container.bind('PppCommandV2').to(PppCommandV2);
  container.bind('AvdCommandV2').to(AvdCommandV2);
  container.bind('RevomerCommandV2').to(RevomerCommandV2);

  // Misc Commands V2
  container.bind('PerfilStatsCommandV2').to(PerfilStatsCommandV2);

  // Utils Commands V2
  container.bind('LembreteCommandV2').to(LembreteCommandV2);
  container.bind('BuscarCommandV2').to(BuscarCommandV2);
  // ConselhoCommandV2 já registrado acima
  // CuriosidadeCommandV2 já registrado acima
  // MotivacaoCommandV2 já registrado acima
  container.bind('CoinflipCommandV2').to(CoinflipCommandV2);
  container.bind('SorteCommandV2').to(SorteCommandV2);
  container.bind('AudioCommandV2').to(AudioCommandV2);
  container.bind('EmojiMixCommandV2').to(EmojiMixCommandV2);
  container.bind('FodeousomeCommandV2').to(FodeousomeCommandV2);
  container.bind('SttCommandV2').to(SttCommandV2);
  container.bind('SsfCommandV2').to(SsfCommandV2);
  container.bind('SimgCommandV2').to(SimgCommandV2);
  container.bind('StCommandV2').to(StCommandV2);
  container.bind('BafometroCommandV2').to(BafometroCommandV2);
  container.bind('UtilsBrincadeiraCommandV2').to(UtilsBrincadeiraCommandV2);
  container.bind('CasalCommandV2').to(CasalCommandV2);
  container.bind('CornometroCommandV2').to(CornometroCommandV2);
  container.bind('CrushometroCommandV2').to(CrushometroCommandV2);
  container.bind('UtilsFofocaCommandV2').to(UtilsFofocaCommandV2);
  container.bind('GaydometroCommandV2').to(GaydometroCommandV2);
  container.bind('IdadeMentalCommandV2').to(IdadeMentalCommandV2);
  container.bind('UtilsIntrigaCommandV2').to(UtilsIntrigaCommandV2);
  container.bind('MenageCommandV2').to(MenageCommandV2);
  container.bind('NerdometroCommandV2').to(NerdometroCommandV2);
  container.bind('NojoometroCommandV2').to(NojoometroCommandV2);
  container.bind('ParCommandV2').to(ParCommandV2);
  container.bind('QuemCommandV2').to(QuemCommandV2);
  container.bind('SexyometroCommandV2').to(SexyometroCommandV2);
  container.bind('SurubaCommandV2').to(SurubaCommandV2);
  container.bind('VelhaometroCommandV2').to(VelhaometroCommandV2);
  container.bind('StickerAnimadoCommandV2').to(StickerAnimadoCommandV2);
  container.bind('StickerAvancadoCommandV2').to(StickerAvancadoCommandV2);
  container.bind('StickerFotoCommandV2').to(StickerFotoCommandV2);
  container.bind('StickerTextoCommandV2').to(StickerTextoCommandV2);
  container.bind('StickerVideoCommandV2').to(StickerVideoCommandV2);
  // container.bind('TesteCommandV2').to(TesteCommandV2);
  // container.bind('TesteMensagensCommandV2').to(TesteMensagensCommandV2);
  // container.bind('TesteMidiaCommandV2').to(TesteMidiaCommandV2);
  container.bind('TestPerfilCommandV2').to(TestPerfilCommandV2);
  container.bind('MigrarPerfisCommandV2').to(MigrarPerfisCommandV2);
  container.bind('TestarBlacklistCommandV2').to(TestarBlacklistCommandV2);
  // container.bind('TestePermissoesCommandV2').to(TestePermissoesCommandV2);
  // container.bind('TesteStickersCommandV2').to(TesteStickersCommandV2);
  // container.bind('TesteViewOnceCommandV2').to(TesteViewOnceCommandV2);

  // Brincadeiras Commands V2

  // AI Commands V2
  container.bind('FofocaCommandV2').to(FofocaCommandV2);
  container.bind('IntrigaCommandV2').to(IntrigaCommandV2);

  // Utility Commands V2
  container.bind('AnimesCommandV2').to(AnimesCommandV2);
  container.bind('FilmesCommandV2').to(FilmesCommandV2);
  container.bind('MangasCommandV2').to(MangasCommandV2);
  container.bind('SeriesCommandV2').to(SeriesCommandV2);
  container.bind('QualAnimeCommandV2').to(QualAnimeCommandV2);

  // ========================================
  // 🔧 CONTAINER REFERENCE (já bindado acima)
  // ========================================

  console.log('✅ [Container V2] Container simplificado criado com sucesso!');
  console.log(`📊 [Container V2] Tipos registrados: ${getRegisteredTypesCount()}`);

  return container;
}

/**
 * 📊 Conta tipos registrados (para comparação)
 */
function getRegisteredTypesCount(): number {
  // Core: CommandManager, UnifiedMessageHandler, UnifiedUnifiedMessageHandler, BotV2, HealthServer, HealthServer = 6
  // Unified Services: UnifiedGroupService, UnifiedMessageService = 2
  // Commands: PingCommandV2, TodosCommandV2, BanirCommandV2, PromoverCommandV2, RebaixarCommandV2, RemoverCommandV2, DesbanirCommandV2, MenuCommandV2, TempoCommandV2, ConselhoCommandV2, MotivacaoCommandV2, CuriosidadeCommandV2, PerfilCommandV2, AdminsCommandV2, ApagarCommandV2, StatusCommandV2, SimpleStickerCommand, PlayCommandV2, BlacklistCommandV2, DonoCommandV2, BackupCommandV2, PerformanceCommandV2, AddAdminCommandV2, RmAdminCommandV2, AdminsListCommandV2, LetraCommandV2, VozCommandV2, QualMusicaCommandV2, OuvirCommandV2, EfeitoAudioCommandV2 = 30  
  // Container: Container = 1
  // Total: 39 tipos (vs 103+ do container original) - 62% redução
  return 39;
}

/**
 * 🚀 Inicializa sistema V2
 */
export async function initializeSystemV2(container: Container): Promise<void> {
  console.log('🚀 [System V2] Inicializando sistema refatorado...');
  
  try {
    // Inicializar CommandManagerV2
    const commandManager = container.get<CommandManagerV2>(TYPES.CommandManagerV2);
    
    // Registrar comandos V2
    const pingCommand = container.get<PingCommandV2>('PingCommandV2');
    const menuCommand = container.get<MenuCommandV2>('MenuCommandV2');
    const tutorialCommand = container.get<TutorialCommandV2>('TutorialCommandV2');
    const todosCommand = container.get<TodosCommandV2>('TodosCommandV2');
    const banirCommand = container.get<BanirCommandV2>('BanirCommandV2');
    const promoverCommand = container.get<PromoverCommandV2>('PromoverCommandV2');
    const rebaixarCommand = container.get<RebaixarCommandV2>('RebaixarCommandV2');
    const removerCommand = container.get<RemoverCommandV2>('RemoverCommandV2');
    const adicionarCommand = container.get<AdicionarCommandV2>('AdicionarCommandV2');
    const desbanirCommand = container.get<DesbanirCommandV2>('DesbanirCommandV2');
    const conselhoCommand = container.get<ConselhoCommandV2>('ConselhoCommandV2');
    const motivacaoCommand = container.get<MotivacaoCommandV2>('MotivacaoCommandV2');
    const curiosidadeCommand = container.get<CuriosidadeCommandV2>('CuriosidadeCommandV2');
    const adminsCommand = container.get<AdminsCommandV2>('AdminsCommandV2');
    const apagarCommand = container.get<ApagarCommandV2>('ApagarCommandV2');
    const statusCommand = container.get<StatusCommandV2>('StatusCommandV2');
    const simpleStickerCommand = container.get<SimpleStickerCommand>('SimpleStickerCommand');
    const playCommand = container.get<DefinitivePlayCommandV2>('PlayCommandV2');
    const blacklistCommand = container.get<BlacklistCommandV2>('BlacklistCommandV2');
    
    // Admin Commands V2 - COMANDOS FALTANTES ADICIONADOS
    const silenciarCommand = container.get<SilenciarCommandV2>('SilenciarCommandV2');
    const liberarCommand = container.get<LiberarCommandV2>('LiberarCommandV2');
    const mudarDescCommand = container.get<MudarDescCommandV2>('MudarDescCommandV2');
    
    // Admin Commands V2 - COMANDOS CORRIGIDOS (FALTANTES)
    const linkCommand = container.get<LinkCommandV2>('LinkCommandV2');
    const regrasCommand = container.get<RegrasCommandV2>('RegrasCommandV2');
    const antilinkCommand = container.get<AntilinkCommandV2>('AntilinkCommandV2');
    const mutarCommand = container.get<MutarCommandV2>('MutarCommandV2');
    const advertirCommand = container.get<AdvertirCommandV2>('AdvertirCommandV2');
    const avisosCommand = container.get<AvisosCommandV2>('AvisosCommandV2');
    const comandosCommand = container.get<ComandosCommandV2>('ComandosCommandV2');
    const estatisticasCommand = container.get<EstatisticasCommandV2>('EstatisticasCommandV2');
    const logsCommand = container.get<LogsCommandV2>('LogsCommandV2');
    const emergenciaCommand = container.get<EmergenciaCommandV2>('EmergenciaCommandV2');
    
    // Admin Commands V2 - COMANDOS ADICIONAIS FALTANTES
    const tempoCommand = container.get<TempoCommandV2>('TempoCommandV2');
    const admsCommand = container.get<AdmsCommandV2>('AdmsCommandV2');
    const limparAdvertenciasCommand = container.get<LimparAdvertenciasCommandV2>('LimparAdvertenciasCommandV2');
    const inativosCommand = container.get<InativosCommandV2>('InativosCommandV2');
    const novatosCommand = container.get<NovatosCommandV2>('NovatosCommandV2');
    const topativosCommand = container.get<TopativosCommandV2>('TopativosCommandV2');
    const rankingCommand = container.get<RankingCommandV2>('RankingCommandV2');
    const rlinkCommand = container.get<RlinkCommandV2>('RlinkCommandV2');
    const mudarNomeCommand = container.get<MudarNomeCommandV2>('MudarNomeCommandV2');
    const mudarFotoCommand = container.get<MudarFotoCommandV2>('MudarFotoCommandV2');
    
    const removerFigCommand = container.get<RemoverFigCommandV2>('RemoverFigCommandV2');
    const banirFigCommand = container.get<BanirFigCommandV2>('BanirFigCommandV2');
    const testStickerCommand = container.get<TestStickerCommandV2>('TestStickerCommandV2');
    
    // Owner Commands V2
    const donoCommand = container.get<DonoCommandV2>('DonoCommandV2');
    const backupCommand = container.get<BackupCommandV2>('BackupCommandV2');
    const performanceCommand = container.get<PerformanceCommandV2>('PerformanceCommandV2');
    const addAdminCommand = container.get<AddAdminCommandV2>('AddAdminCommandV2');
    const rmAdminCommand = container.get<RmAdminCommandV2>('RmAdminCommandV2');
    const adminsListCommand = container.get<AdminsListCommandV2>('AdminsListCommandV2');
    const alertasCommand = container.get<AlertasCommandV2>('AlertasCommandV2');
    const analyticsCommand = container.get<AnalyticsCommandV2>('AnalyticsCommandV2');
    const blacklistMonitorCommand = container.get<BlacklistMonitorCommandV2>('BlacklistMonitorCommandV2');
    const exportCommand = container.get<ExportCommandV2>('ExportCommandV2');
    
    // Music Commands V2
    const letraCommand = container.get<LetraCommandV2>('LetraCommandV2');
    const vozCommand = container.get<VozCommandV2>('VozCommandV2');
    const qualMusicaCommand = container.get<QualMusicaCommandV2>('QualMusicaCommandV2');
    const ouvirCommand = container.get<OuvirCommandV2>('OuvirCommandV2');
    const efeitoAudioCommand = container.get<EfeitoAudioCommandV2>('EfeitoAudioCommandV2');
    
    // Download Commands V2 - COMANDOS FALTANTES
    const fbCommand = container.get<FbCommandV2>('FbCommandV2');
    const igCommand = container.get<IgCommandV2>('IgCommandV2');
    const tkCommand = container.get<TkCommandV2>('TkCommandV2');
    const xCommand = container.get<XCommandV2>('XCommandV2');
    const ytCommand = container.get<YtCommandV2>('YtCommandV2');
    const imgCommand = container.get<ImgCommandV2>('ImgCommandV2');
    
    // Utility Commands V2
    const animesCommand = container.get<AnimesCommandV2>('AnimesCommandV2');
    const filmesCommand = container.get<FilmesCommandV2>('FilmesCommandV2');
    const mangasCommand = container.get<MangasCommandV2>('MangasCommandV2');
    const seriesCommand = container.get<SeriesCommandV2>('SeriesCommandV2');
    const qualAnimeCommand = container.get<QualAnimeCommandV2>('QualAnimeCommandV2');
    
    // User Commands V2 - TODOS OS COMANDOS DE USER
    const meusDadosCommand = container.get<MeusDadosCommandV2>('MeusDadosCommandV2');
    const feedbackCommand = container.get<FeedbackCommandV2>('FeedbackCommandV2');
    const karmaCommand = container.get<KarmaCommandV2>('KarmaCommandV2');
    const crushSecretoCommand = container.get<CrushSecretoCommandV2>('CrushSecretoCommandV2');
    const bffCommand = container.get<BffCommandV2>('BffCommandV2');
    const rivalCommand = container.get<RivalCommandV2>('RivalCommandV2');
    const duplaCommand = container.get<DuplaCommandV2>('DuplaCommandV2');
    const poliamorCommand = container.get<PoliamorCommandV2>('PoliamorCommandV2');
    const conselhoAmorosoCommand = container.get<ConselhoAmorosoCommandV2>('ConselhoAmorosoCommandV2');
    const amantesCommand = container.get<AmantesCommandV2>('AmantesCommandV2');
    const mentirosoCommand = container.get<MentirosoCommandV2>('MentirosoCommandV2');
    const anonimatoCommand = container.get<AnonimatoCommandV2>('AnonimatoCommandV2');
    const meumatchCommand = container.get<MeumatchCommandV2>('MeumatchCommandV2');
    const instaCommand = container.get<InstaCommandV2>('InstaCommandV2');
    const niverCommand = container.get<NiverCommandV2>('NiverCommandV2');
    const lembreteAniversarioCommand = container.get<LembreteAniversarioCommandV2>('LembreteAniversarioCommandV2');
    const signosCommand = container.get<SignosCommandV2>('SignosCommandV2');
    const quemFicaComQuemCommand = container.get<QuemFicaComQuemCommandV2>('QuemFicaComQuemCommandV2');
    const reapresentacaoCommand = container.get<ReapresentacaoCommandV2>('ReapresentacaoCommandV2');
    const eventCommand = container.get<EventCommandV2>('EventCommandV2');
    const egoometroCommand = container.get<EgoometroCommandV2>('EgoometroCommandV2');
    const gatoometroCommand = container.get<GatoometroCommandV2>('GatoometroCommandV2');
    const inimigoCommand = container.get<InimigoCommandV2>('InimigoCommandV2');
    const santometroCommand = container.get<SantometroCommandV2>('SantometroCommandV2');
    const diagnosticoCommand = container.get<DiagnosticoCommandV2>('DiagnosticoCommandV2');
    const perfilCommand = container.get<PerfilCommandV2>('PerfilCommandV2');
    const verPerfilCommand = container.get<VerPerfilCommandV2>('VerPerfilCommandV2');
    const generoCommand = container.get<GeneroCommandV2>('GeneroCommandV2');
    
    // Brincadeiras Commands V2 - TODOS OS COMANDOS DE BRINCADEIRAS
    const confissaoCommand = container.get<ConfissaoCommandV2>('ConfissaoCommandV2');
    const bamCommand = container.get<BamCommandV2>('BamCommandV2');
    const pppCommand = container.get<PppCommandV2>('PppCommandV2');
    const avdCommand = container.get<AvdCommandV2>('AvdCommandV2');
    const revomerCommand = container.get<RevomerCommandV2>('RevomerCommandV2');
    
    const perfilStatsCommand = container.get<PerfilStatsCommandV2>('PerfilStatsCommandV2');
    
    // Utils Commands V2 - COMANDOS FALTANTES
    const lembreteCommand = container.get<LembreteCommandV2>('LembreteCommandV2');
    const buscarCommand = container.get<BuscarCommandV2>('BuscarCommandV2');
    const coinflipCommand = container.get<CoinflipCommandV2>('CoinflipCommandV2');
    const sorteCommand = container.get<SorteCommandV2>('SorteCommandV2');
    const audioCommand = container.get<AudioCommandV2>('AudioCommandV2');
    const emojimixCommand = container.get<EmojiMixCommandV2>('EmojiMixCommandV2');
    const fodeousomeCommand = container.get<FodeousomeCommandV2>('FodeousomeCommandV2');
    const sttCommand = container.get<SttCommandV2>('SttCommandV2');
    const ssfCommand = container.get<SsfCommandV2>('SsfCommandV2');
    const simgCommand = container.get<SimgCommandV2>('SimgCommandV2');
    const stCommand = container.get<StCommandV2>('StCommandV2');
    const testPerfilCommand = container.get<TestPerfilCommandV2>('TestPerfilCommandV2');
    const migrarPerfisCommand = container.get<MigrarPerfisCommandV2>('MigrarPerfisCommandV2');
    
    // Utils Commands V2 - COMANDOS DE MEDIDORES FALTANTES
    const bafometroCommand = container.get<BafometroCommandV2>('BafometroCommandV2');
    const cornometroCommand = container.get<CornometroCommandV2>('CornometroCommandV2');
    const crushometroCommand = container.get<CrushometroCommandV2>('CrushometroCommandV2');
    const gaydometroCommand = container.get<GaydometroCommandV2>('GaydometroCommandV2');
    const nerdometroCommand = container.get<NerdometroCommandV2>('NerdometroCommandV2');
    const nojoometroCommand = container.get<NojoometroCommandV2>('NojoometroCommandV2');
    const sexyometroCommand = container.get<SexyometroCommandV2>('SexyometroCommandV2');
    const velhaometroCommand = container.get<VelhaometroCommandV2>('VelhaometroCommandV2');
    const idadementalCommand = container.get<IdadeMentalCommandV2>('IdadeMentalCommandV2');
    const quemCommand = container.get<QuemCommandV2>('QuemCommandV2');
    const parCommand = container.get<ParCommandV2>('ParCommandV2');
    const casalCommand = container.get<CasalCommandV2>('CasalCommandV2');
    const menageCommand = container.get<MenageCommandV2>('MenageCommandV2');
    const surubaCommand = container.get<SurubaCommandV2>('SurubaCommandV2');
    
    commandManager.registerCommand(pingCommand);
    commandManager.registerCommand(menuCommand);
    commandManager.registerCommand(tutorialCommand);
    commandManager.registerCommand(todosCommand);
    commandManager.registerCommand(banirCommand);
    commandManager.registerCommand(promoverCommand);
    commandManager.registerCommand(rebaixarCommand);
    commandManager.registerCommand(removerCommand);
    commandManager.registerCommand(adicionarCommand);
    commandManager.registerCommand(desbanirCommand);
    commandManager.registerCommand(conselhoCommand);
    commandManager.registerCommand(motivacaoCommand);
    commandManager.registerCommand(curiosidadeCommand);
    // adminsCommand já registrado como adminsListCommand abaixo
    commandManager.registerCommand(apagarCommand);
    commandManager.registerCommand(statusCommand);
    commandManager.registerCommand(simpleStickerCommand);
    commandManager.registerCommand(playCommand);
    commandManager.registerCommand(blacklistCommand);
    
    // Admin Commands V2 - REGISTRANDO COMANDOS FALTANTES
    commandManager.registerCommand(silenciarCommand);
    commandManager.registerCommand(liberarCommand);
    commandManager.registerCommand(mudarDescCommand);
    
    // Admin Commands V2 - REGISTRANDO COMANDOS CORRIGIDOS
    commandManager.registerCommand(linkCommand);
    commandManager.registerCommand(regrasCommand);
    commandManager.registerCommand(antilinkCommand);
    commandManager.registerCommand(mutarCommand);
    commandManager.registerCommand(advertirCommand);
    commandManager.registerCommand(avisosCommand);
    commandManager.registerCommand(comandosCommand);
    commandManager.registerCommand(estatisticasCommand);
    commandManager.registerCommand(logsCommand);
    commandManager.registerCommand(emergenciaCommand);
    
    // Admin Commands V2 - REGISTRANDO COMANDOS ADICIONAIS
    commandManager.registerCommand(tempoCommand);
    commandManager.registerCommand(admsCommand);
    commandManager.registerCommand(limparAdvertenciasCommand);
    commandManager.registerCommand(inativosCommand);
    commandManager.registerCommand(novatosCommand);
    commandManager.registerCommand(topativosCommand);
    commandManager.registerCommand(rankingCommand);
    commandManager.registerCommand(rlinkCommand);
    commandManager.registerCommand(mudarNomeCommand);
    commandManager.registerCommand(mudarFotoCommand);
    
    commandManager.registerCommand(removerFigCommand);
    commandManager.registerCommand(banirFigCommand);
    commandManager.registerCommand(testStickerCommand);
    
    // Owner Commands V2
    commandManager.registerCommand(donoCommand);
    commandManager.registerCommand(backupCommand);
    commandManager.registerCommand(performanceCommand);
    commandManager.registerCommand(addAdminCommand);
    commandManager.registerCommand(rmAdminCommand);
    commandManager.registerCommand(adminsListCommand);
    commandManager.registerCommand(alertasCommand);
    commandManager.registerCommand(analyticsCommand);
    commandManager.registerCommand(blacklistMonitorCommand);
    commandManager.registerCommand(exportCommand);
    
    // Music Commands V2
    commandManager.registerCommand(letraCommand);
    commandManager.registerCommand(vozCommand);
    commandManager.registerCommand(qualMusicaCommand);
    commandManager.registerCommand(ouvirCommand);
    commandManager.registerCommand(efeitoAudioCommand);
    
    // Download Commands V2 - REGISTRANDO COMANDOS FALTANTES
    commandManager.registerCommand(fbCommand);
    commandManager.registerCommand(igCommand);
    commandManager.registerCommand(tkCommand);
    commandManager.registerCommand(xCommand);
    commandManager.registerCommand(ytCommand);
    commandManager.registerCommand(imgCommand);
    
    // Utility Commands V2
    commandManager.registerCommand(animesCommand);
    commandManager.registerCommand(filmesCommand);
    commandManager.registerCommand(mangasCommand);
    commandManager.registerCommand(seriesCommand);
    commandManager.registerCommand(qualAnimeCommand);
    
    // User Commands V2 - REGISTRANDO TODOS OS COMANDOS DE USER
    commandManager.registerCommand(meusDadosCommand);
    commandManager.registerCommand(feedbackCommand);
    commandManager.registerCommand(karmaCommand);
    commandManager.registerCommand(crushSecretoCommand);
    commandManager.registerCommand(bffCommand);
    commandManager.registerCommand(rivalCommand);
    commandManager.registerCommand(duplaCommand);
    commandManager.registerCommand(poliamorCommand);
    commandManager.registerCommand(conselhoAmorosoCommand);
    commandManager.registerCommand(amantesCommand);
    commandManager.registerCommand(mentirosoCommand);
    commandManager.registerCommand(anonimatoCommand);
    commandManager.registerCommand(meumatchCommand);
    commandManager.registerCommand(instaCommand);
    commandManager.registerCommand(niverCommand);
    commandManager.registerCommand(lembreteAniversarioCommand);
    commandManager.registerCommand(signosCommand);
    commandManager.registerCommand(quemFicaComQuemCommand);
    commandManager.registerCommand(reapresentacaoCommand);
    commandManager.registerCommand(eventCommand);
    
    // Registrar comando de teste de eventos
    const testarEventosCommand = container.get<TestarEventosCommandV2>(TYPES.TestarEventosCommandV2);
    commandManager.registerCommand(testarEventosCommand);
    
    commandManager.registerCommand(egoometroCommand);
    commandManager.registerCommand(gatoometroCommand);
    commandManager.registerCommand(inimigoCommand);
    commandManager.registerCommand(santometroCommand);
    commandManager.registerCommand(diagnosticoCommand);
    commandManager.registerCommand(perfilCommand);
    commandManager.registerCommand(verPerfilCommand);
    commandManager.registerCommand(generoCommand);
    
    // User Commands V2 - NOVOS COMANDOS DE LISTAGEM
    const instaListaCommand = container.get<InstaListaCommandV2>('InstaListaCommandV2');
    const signoListaCommand = container.get<SignoListaCommandV2>('SignoListaCommandV2');
    const sortearCommand = container.get<SortearCommandV2>('SortearCommandV2');
    const relacionamentoCommand = container.get<RelacionamentoCommandV2>('RelacionamentoCommandV2');
    
    commandManager.registerCommand(instaListaCommand);
    commandManager.registerCommand(signoListaCommand);
    commandManager.registerCommand(sortearCommand);
    commandManager.registerCommand(relacionamentoCommand);
    
    // Brincadeiras Commands V2 - REGISTRANDO TODOS OS COMANDOS DE BRINCADEIRAS
    commandManager.registerCommand(confissaoCommand);
    commandManager.registerCommand(bamCommand);
    commandManager.registerCommand(pppCommand);
    commandManager.registerCommand(avdCommand);
    commandManager.registerCommand(revomerCommand);
    
    commandManager.registerCommand(perfilStatsCommand);
    
    // Utils Commands V2 - REGISTRANDO COMANDOS FALTANTES
    commandManager.registerCommand(lembreteCommand);
    commandManager.registerCommand(buscarCommand);
    commandManager.registerCommand(coinflipCommand);
    commandManager.registerCommand(sorteCommand);
    commandManager.registerCommand(audioCommand);
    commandManager.registerCommand(emojimixCommand);
    commandManager.registerCommand(fodeousomeCommand);
    commandManager.registerCommand(sttCommand);
    commandManager.registerCommand(ssfCommand);
    commandManager.registerCommand(simgCommand);
    commandManager.registerCommand(stCommand);
    commandManager.registerCommand(testPerfilCommand);
    commandManager.registerCommand(migrarPerfisCommand);
    
    // Utils Commands V2 - REGISTRANDO COMANDOS DE MEDIDORES FALTANTES
    commandManager.registerCommand(bafometroCommand);
    commandManager.registerCommand(cornometroCommand);
    commandManager.registerCommand(crushometroCommand);
    commandManager.registerCommand(gaydometroCommand);
    commandManager.registerCommand(nerdometroCommand);
    commandManager.registerCommand(nojoometroCommand);
    commandManager.registerCommand(sexyometroCommand);
    commandManager.registerCommand(velhaometroCommand);
    commandManager.registerCommand(idadementalCommand);
    commandManager.registerCommand(quemCommand);
    commandManager.registerCommand(parCommand);
    commandManager.registerCommand(casalCommand);
    commandManager.registerCommand(menageCommand);
    commandManager.registerCommand(surubaCommand);

    // OWNER COMMANDS - Novos comandos migrados (já declarados acima)
    const importCommand = container.get<ImportCommandV2>('ImportCommandV2');
    const gruposCommand = container.get<GruposCommandV2>('GruposCommandV2');
    const gruposNumerosAtivosCommand = container.get<GruposNumerosAtivosCommandV2>('GruposNumerosAtivosCommandV2');
    
    // ADMIN COMMANDS - Comandos faltantes
    const resumoCommand = container.get<ResumoCommandV2>('ResumoCommandV2');
    const personalidadeCommand = container.get<PersonalidadeCommandV2>('PersonalidadeCommandV2');
    
    commandManager.registerCommand(alertasCommand);
    commandManager.registerCommand(analyticsCommand);
    commandManager.registerCommand(blacklistMonitorCommand);
    commandManager.registerCommand(exportCommand);
    commandManager.registerCommand(importCommand);
    commandManager.registerCommand(gruposCommand);
    commandManager.registerCommand(gruposNumerosAtivosCommand);
    
    // Registrar comandos faltantes
    commandManager.registerCommand(resumoCommand);
    commandManager.registerCommand(personalidadeCommand);
    
    // Comandos administrativos importantes
    const iaConfigCommand = container.get<IaConfigCommandV2>('IaConfigCommandV2');
    const statsCommand = container.get<StatsCommandV2>('StatsCommandV2');
    const timeCommand = container.get<TimeCommandV2>('TimeCommandV2');
    const ttsCommand = container.get<TTSCommandV2>('TTSCommandV2');
    const cacheCommand = container.get<CacheCommandV2>('CacheCommandV2');
    const errosCommand = container.get<ErrosCommandV2>('ErrosCommandV2');
    const grupoCommand = container.get<GrupoCommandV2>('GrupoCommandV2');
    const historicoCommand = container.get<HistoricoCommandV2>('HistoricoCommandV2');
    const midiaCommand = container.get<MidiaCommandV2>('MidiaCommandV2');
    const mmCommand = container.get<MmCommandV2>('MmCommandV2');
    const palavrasProibidasCommand = container.get<PalavrasProibidasCommandV2>('PalavrasProibidasCommandV2');
    const reapCommand = container.get<ReapCommandV2>('ReapCommandV2');
    const addfiltrosCommand = container.get<AddfiltrosCommandV2>('AddfiltrosCommandV2');
    const rmfiltrosCommand = container.get<RmfiltrosCommandV2>('RmfiltrosCommandV2');
    const brincadeiraCommand = container.get<BrincadeiraCommandV2>('BrincadeiraCommandV2');
    const databaseCommand = container.get<DatabaseCommandV2>('DatabaseCommandV2');
    const desativarCommand = container.get<DesativarCommandV2>('DesativarCommandV2');
    const limparBlacklistCommand = container.get<LimparBlacklistCommandV2>('LimparBlacklistCommandV2');
    const rmAvisoCommand = container.get<RmavisoCommandV2>('RmAvisoCommandV2');
    const relatorioGruposCommand = container.get<RelatorioGruposCommandV2>('RelatorioGruposCommandV2');
    const revelarCommand = container.get<RevelarCommandV2>('RevelarCommandV2');
    const statusIaCommand = container.get<StatusIaCommandV2>('StatusIaCommandV2');
    const testarGeminiCommand = container.get<TestarGeminiCommandV2>('TestarGeminiCommandV2');
    const zerarAvisosCommand = container.get<ZerarAvisosCommandV2>('ZerarAvisosCommandV2');
    
    // Comandos de usuário importantes
    const semPerfilCommand = container.get<SemPerfilCommandV2>('SemPerfilCommandV2');
    const idadeMentalCommand = container.get<IdadeMentalCommandV2>('IdadeMentalCommandV2');
    const fofocaCommand = container.get<FofocaCommandV2>('FofocaCommandV2');
    const intrigaCommand = container.get<IntrigaCommandV2>('IntrigaCommandV2');
    
    // Comandos de sticker
    const stickerAnimadoCommand = container.get<StickerAnimadoCommandV2>('StickerAnimadoCommandV2');
    const stickerAvancadoCommand = container.get<StickerAvancadoCommandV2>('StickerAvancadoCommandV2');
    const stickerFotoCommand = container.get<StickerFotoCommandV2>('StickerFotoCommandV2');
    const stickerTextoCommand = container.get<StickerTextoCommandV2>('StickerTextoCommandV2');
    const stickerVideoCommand = container.get<StickerVideoCommandV2>('StickerVideoCommandV2');
    
    // Registrar comando de IA
    const iaCommand = container.get<IaCommandV2>('IaCommandV2');
    
    // Registrar comandos administrativos
    commandManager.registerCommand(iaCommand);
    commandManager.registerCommand(iaConfigCommand);
    commandManager.registerCommand(statsCommand);
    commandManager.registerCommand(timeCommand);
    commandManager.registerCommand(ttsCommand);
    commandManager.registerCommand(cacheCommand);
    commandManager.registerCommand(errosCommand);
    commandManager.registerCommand(grupoCommand);
    commandManager.registerCommand(historicoCommand);
    commandManager.registerCommand(midiaCommand);
    commandManager.registerCommand(mmCommand);
    commandManager.registerCommand(palavrasProibidasCommand);
    commandManager.registerCommand(reapCommand);
    commandManager.registerCommand(addfiltrosCommand);
    commandManager.registerCommand(rmfiltrosCommand);
    commandManager.registerCommand(brincadeiraCommand);
    commandManager.registerCommand(databaseCommand);
    commandManager.registerCommand(desativarCommand);
    commandManager.registerCommand(limparBlacklistCommand);
    commandManager.registerCommand(rmAvisoCommand);
    commandManager.registerCommand(relatorioGruposCommand);
    commandManager.registerCommand(revelarCommand);
    commandManager.registerCommand(statusIaCommand);
    commandManager.registerCommand(testarGeminiCommand);
    commandManager.registerCommand(zerarAvisosCommand);
    
    // Registrar comandos de usuário
    commandManager.registerCommand(semPerfilCommand);
    commandManager.registerCommand(idadeMentalCommand);
    commandManager.registerCommand(fofocaCommand);
    commandManager.registerCommand(intrigaCommand);
    
    // Registrar comandos de sticker
    commandManager.registerCommand(stickerAnimadoCommand);
    commandManager.registerCommand(stickerAvancadoCommand);
    commandManager.registerCommand(stickerFotoCommand);
    commandManager.registerCommand(stickerTextoCommand);
    commandManager.registerCommand(stickerVideoCommand);
    
    // Registrar comando de IA já foi registrado acima

    // Registrar comandos de boas-vindas unificados
    const unifiedBemvindoCommand = container.get<UnifiedBemvindoCommandV2>(TYPES.UnifiedBemvindoCommandV2);
    const unifiedDespedidaCommand = container.get<UnifiedDespedidaCommandV2>(TYPES.UnifiedDespedidaCommandV2);
    const despedidaAddCommand = container.get<DespedidaAddCommandV2>(TYPES.DespedidaAddCommandV2);
    // const unifiedBoasVindasCommand = container.get<UnifiedBoasVindasCommandV2>(TYPES.UnifiedBoasVindasCommandV2); // Removido - consolidado
    
    commandManager.registerCommand(unifiedBemvindoCommand);
    commandManager.registerCommand(unifiedDespedidaCommand);
    commandManager.registerCommand(despedidaAddCommand);
    // commandManager.registerCommand(unifiedBoasVindasCommand); // Removido - consolidado

    // ❌ COMANDOS LEGADOS COMPLETAMENTE REMOVIDOS
    // ✅ Apenas UnifiedBemvindoCommandV2 e UnifiedDespedidaCommandV2 são usados
    // ✅ Sistemas legados (BemvindoCommandV2, BoasVindasCommandV2, DespedidaCommandV2) removidos

    // Bindings para tipos faltantes
    container.bind(TYPES.IInjectableCommand).toConstantValue(null); // Será preenchido dinamicamente
    container.bind(TYPES.CommandValidator).to(CommandValidator);
    container.bind(TYPES.UnifiedCommandService).toConstantValue(commandManager); // Usar CommandManager como UnifiedCommandService
    
    console.log('✅ [System V2] Sistema inicializado com sucesso!');
    console.log(`📊 [System V2] Comandos registrados: ${commandManager.getStats().totalCommands}`);
    
  } catch (error) {
    console.error('❌ [System V2] Erro ao inicializar sistema:', error);
    throw error;
  }
}

// Inicializar o container automaticamente
createContainerV2();

// Exportar o container para uso em outros arquivos
export { container };
