import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcrypt';
import { PrismaService } from '../../database/prisma.service.js';
import { LoginDto } from './dto/login.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async login(loginDto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: loginDto.email },
      include: {
        clinic: true,
        doctor: true,
      },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isMatch = await bcrypt.compare(loginDto.password, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Update lastLoginAt
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      clinicId: user.clinicId,
    };

    const token = this.jwtService.sign(payload);

    return {
      accessToken: token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        clinic: {
          id: user.clinic.id,
          name: user.clinic.name,
          registrationNumber: user.clinic.registrationNumber,
        },
        doctor: user.doctor
          ? {
              id: user.doctor.id,
              fullName: user.doctor.fullName,
              tamilName: user.doctor.tamilName,
              qualification: user.doctor.qualification,
              specialization: user.doctor.specialization,
              registrationNumber: user.doctor.registrationNumber,
              preferredLanguage: user.doctor.preferredLanguage || 'en',
            }
          : null,
      },
    };
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        clinic: true,
        doctor: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return {
      id: user.id,
      email: user.email,
      role: user.role,
      clinic: user.clinic,
      doctor: user.doctor,
    };
  }

  async updatePreferences(userId: string, preferences: { preferredLanguage: string }) {
    const lang = preferences.preferredLanguage;
    if (lang !== 'en' && lang !== 'ta') {
      throw new BadRequestException('Preferred language must be "en" or "ta"');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { doctor: true },
    });

    if (!user || !user.doctor) {
      throw new UnauthorizedException('Doctor profile not found for user');
    }

    const updatedDoctor = await this.prisma.doctor.update({
      where: { id: user.doctor.id },
      data: { preferredLanguage: lang },
    });

    return {
      success: true,
      preferredLanguage: updatedDoctor.preferredLanguage,
    };
  }
}
