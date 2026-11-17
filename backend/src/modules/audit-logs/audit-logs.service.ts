import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';

@Injectable()
export class AuditLogsService {
  private readonly logger = new Logger(AuditLogsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Sanitizes metadata to strictly strip sensitive security tokens, passwords, and secrets.
   */
  private sanitizeMetadata(data: any): any {
    if (!data || typeof data !== 'object') return data;
    const sensitiveKeys = ['password', 'passwordHash', 'token', 'accessToken', 'authorization', 'secret'];
    const sanitized = Array.isArray(data) ? [...data] : { ...data };

    for (const key of Object.keys(sanitized)) {
      if (sensitiveKeys.some((s) => key.toLowerCase().includes(s))) {
        sanitized[key] = '[REDACTED]';
      } else if (typeof sanitized[key] === 'object' && sanitized[key] !== null) {
        sanitized[key] = this.sanitizeMetadata(sanitized[key]);
      }
    }
    return sanitized;
  }

  async log(params: {
    clinicId?: string;
    userId?: string;
    action: string;
    entityType: string;
    entityId?: string;
    changes?: any;
    ipAddress?: string;
    userAgent?: string;
  }) {
    try {
      const sanitizedChanges = this.sanitizeMetadata(params.changes);

      const logEntry = await this.prisma.auditLog.create({
        data: {
          clinicId: params.clinicId,
          userId: params.userId,
          action: params.action,
          entityType: params.entityType,
          entityId: params.entityId,
          changes: sanitizedChanges,
          ipAddress: params.ipAddress || '127.0.0.1',
          userAgent: params.userAgent || 'SiddhaCare Client',
        },
      });

      return logEntry;
    } catch (err: any) {
      this.logger.error(`Failed to record audit log: ${err.message}`);
      return null;
    }
  }

  async findAll(clinicId: string, limit = 50) {
    return this.prisma.auditLog.findMany({
      where: { clinicId },
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: {
        user: { select: { email: true, role: true } },
      },
    });
  }
}

