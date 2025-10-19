import { Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

/**
 * 🔒 SECURITY MIDDLEWARE
 * 
 * Middleware de segurança para proteger APIs e endpoints
 * 
 * @author Wellington
 * @version 1.0.0
 * @since 2024-01-15
 */

export class SecurityMiddleware {
  /**
   * 🛡️ Configurar headers de segurança
   */
  public static setupSecurityHeaders(): any[] {
    return [
      // Helmet para headers de segurança
      helmet({
        contentSecurityPolicy: {
          directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            scriptSrc: ["'self'"],
            imgSrc: ["'self'", "data:", "https:"],
            connectSrc: ["'self'"],
            fontSrc: ["'self'"],
            objectSrc: ["'none'"],
            mediaSrc: ["'self'"],
            frameSrc: ["'none'"],
          },
        },
        hsts: {
          maxAge: 31536000,
          includeSubDomains: true,
          preload: true
        },
        noSniff: true,
        xssFilter: true,
        referrerPolicy: { policy: "strict-origin-when-cross-origin" }
      }),

      // CORS seguro
      (req: Request, res: Response, next: NextFunction) => {
        res.header('Access-Control-Allow-Origin', process.env.ALLOWED_ORIGINS || 'https://localhost:3000');
        res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
        res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
        res.header('Access-Control-Allow-Credentials', 'true');
        
        if (req.method === 'OPTIONS') {
          res.sendStatus(200);
        } else {
          next();
        }
      },

      // Rate limiting global
      rateLimit({
        windowMs: 15 * 60 * 1000, // 15 minutos
        max: 100, // máximo 100 requests por IP
        message: {
          error: 'Muitas requisições deste IP, tente novamente em 15 minutos.'
        },
        standardHeaders: true,
        legacyHeaders: false,
      })
    ];
  }

  /**
   * 🔒 Rate limiting para APIs específicas
   */
  public static createApiRateLimit(windowMs: number, max: number) {
    return rateLimit({
      windowMs,
      max,
      message: {
        error: 'Rate limit excedido para esta API'
      },
      standardHeaders: true,
      legacyHeaders: false,
    });
  }

  /**
   * 🛡️ Validar origem das requisições
   */
  public static validateOrigin(req: Request, res: Response, next: NextFunction): void {
    const allowedOrigins = (process.env.ALLOWED_ORIGINS || '').split(',');
    const origin = req.get('Origin') || req.get('Referer');
    
    if (process.env.NODE_ENV === 'production') {
      if (!origin || !allowedOrigins.includes(origin)) {
        res.status(403).json({ error: 'Origem não autorizada' });
        return;
      }
    }
    
    next();
  }

  /**
   * 🔐 Validar API Key
   */
  public static validateApiKey(req: Request, res: Response, next: NextFunction): void {
    const apiKey = req.get('X-API-Key') || req.query.apiKey;
    const validApiKey = process.env.API_KEY;
    
    if (!validApiKey) {
      console.warn('⚠️ [SecurityMiddleware] API_KEY não configurada');
      next();
      return;
    }
    
    if (!apiKey || apiKey !== validApiKey) {
      res.status(401).json({ error: 'API Key inválida' });
      return;
    }
    
    next();
  }

  /**
   * 🚫 Sanitizar entrada de dados
   */
  public static sanitizeInput(req: Request, res: Response, next: NextFunction): void {
    // Sanitizar query parameters
    if (req.query) {
      for (const key in req.query) {
        if (typeof req.query[key] === 'string') {
          req.query[key] = req.query[key]?.toString().replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
        }
      }
    }
    
    // Sanitizar body
    if (req.body && typeof req.body === 'object') {
      req.body = this.sanitizeObject(req.body);
    }
    
    next();
  }

  /**
   * 🧹 Sanitizar objeto recursivamente
   */
  private static sanitizeObject(obj: any): any {
    if (typeof obj !== 'object' || obj === null) {
      return obj;
    }
    
    if (Array.isArray(obj)) {
      return obj.map(item => this.sanitizeObject(item));
    }
    
    const sanitized: any = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        const value = obj[key];
        if (typeof value === 'string') {
          // Remover scripts e tags perigosas
          sanitized[key] = value
            .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
            .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
            .replace(/javascript:/gi, '')
            .replace(/on\w+\s*=/gi, '');
        } else {
          sanitized[key] = this.sanitizeObject(value);
        }
      }
    }
    
    return sanitized;
  }

  /**
   * 📝 Log de segurança
   */
  public static securityLogger(req: Request, res: Response, next: NextFunction): void {
    const suspiciousPatterns = [
      /<script/i,
      /javascript:/i,
      /on\w+\s*=/i,
      /union\s+select/i,
      /drop\s+table/i,
      /delete\s+from/i
    ];
    
    const url = req.url;
    const userAgent = req.get('User-Agent') || '';
    const ip = req.ip || req.connection.remoteAddress;
    
    // Verificar padrões suspeitos
    const isSuspicious = suspiciousPatterns.some(pattern => 
      pattern.test(url) || pattern.test(userAgent) || pattern.test(JSON.stringify(req.body))
    );
    
    if (isSuspicious) {
      console.warn(`🚨 [SecurityMiddleware] Requisição suspeita detectada:`, {
        ip,
        url,
        userAgent,
        timestamp: new Date().toISOString()
      });
    }
    
    next();
  }
}