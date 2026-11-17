import { Module } from '@nestjs/common';
import { CdssController } from './cdss.controller.js';
import { CdssService } from './cdss.service.js';
import { AuditLogsModule } from '../audit-logs/audit-logs.module.js';

@Module({
  imports: [AuditLogsModule],
  controllers: [CdssController],
  providers: [CdssService],
  exports: [CdssService],
})
export class CdssModule {}

