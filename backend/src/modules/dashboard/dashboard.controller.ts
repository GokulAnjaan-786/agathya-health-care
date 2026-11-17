import { Controller, Get, Query, UseGuards, Request } from '@nestjs/common';
import { DashboardService } from './dashboard.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@Controller('dashboard')
@UseGuards(JwtAuthGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('metrics')
  async getMetrics(@Request() req: any) {
    return this.dashboardService.getMetrics(req.user.clinicId);
  }

  @Get('consultation-trend')
  async getConsultationTrend(@Request() req: any, @Query('days') days?: string) {
    return this.dashboardService.getConsultationTrend(req.user.clinicId, days ? parseInt(days) : 30);
  }

  @Get('patient-overview')
  async getPatientOverview(@Request() req: any) {
    return this.dashboardService.getPatientOverview(req.user.clinicId);
  }

  @Get('today-schedule')
  async getTodaySchedule(@Request() req: any) {
    return this.dashboardService.getTodaySchedule(req.user.clinicId);
  }

  @Get('recent-consultations')
  async getRecentConsultations(@Request() req: any, @Query('limit') limit?: string) {
    return this.dashboardService.getRecentConsultations(req.user.clinicId, limit ? parseInt(limit) : 5);
  }

  @Get('pending-followups')
  async getPendingFollowups(@Request() req: any, @Query('limit') limit?: string) {
    return this.dashboardService.getPendingFollowups(req.user.clinicId, limit ? parseInt(limit) : 5);
  }
}

