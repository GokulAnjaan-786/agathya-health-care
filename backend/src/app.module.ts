import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './database/database.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { DashboardModule } from './modules/dashboard/dashboard.module.js';
import { PatientsModule } from './modules/patients/patients.module.js';
import { MedicalKnowledgeModule } from './modules/medical-knowledge/medical-knowledge.module.js';
import { ConsultationsModule } from './modules/consultations/consultations.module.js';
import { PrescriptionsModule } from './modules/prescriptions/prescriptions.module.js';
import { FollowUpsModule } from './modules/follow-ups/follow-ups.module.js';
import { AuditLogsModule } from './modules/audit-logs/audit-logs.module.js';
import { SearchModule } from './modules/search/search.module.js';
import { NotificationsModule } from './modules/notifications/notifications.module.js';
import { MedicinesModule } from './modules/medicines/medicines.module.js';
import { CdssModule } from './modules/cdss/cdss.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DatabaseModule,
    AuditLogsModule,
    AuthModule,
    DashboardModule,
    PatientsModule,
    MedicalKnowledgeModule,
    ConsultationsModule,
    PrescriptionsModule,
    FollowUpsModule,
    SearchModule,
    NotificationsModule,
    MedicinesModule,
    CdssModule,
  ],
})
export class AppModule {}
