import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../../database/prisma.service.js';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly prisma: PrismaService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET || 'siddha_clinical_platform_jwt_secret_token_2026',
    });
  }

  async validate(payload: { sub: string; email: string; role: string; clinicId: string }) {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: {
        doctor: true,
        clinic: true,
      },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('User account is inactive or not found');
    }

    return {
      userId: user.id,
      email: user.email,
      role: user.role,
      clinicId: user.clinicId,
      clinicName: user.clinic?.name,
      doctor: user.doctor
        ? {
            id: user.doctor.id,
            fullName: user.doctor.fullName,
            qualification: user.doctor.qualification,
            specialization: user.doctor.specialization,
            registrationNumber: user.doctor.registrationNumber,
          }
        : null,
    };
  }
}

