import { IsOptional, IsString, IsEnum } from 'class-validator';
import { VerificationStatus } from '@prisma/client';

export class QueryMedicineDto {
  @IsOptional()
  @IsString()
  query?: string;

  @IsOptional()
  @IsString()
  formulationType?: string;

  @IsOptional()
  @IsEnum(VerificationStatus)
  status?: VerificationStatus;

  @IsOptional()
  @IsString()
  verifiedOnly?: string;

  @IsOptional()
  @IsString()
  page?: string;

  @IsOptional()
  @IsString()
  limit?: string;

  @IsOptional()
  @IsString()
  sortBy?: string;

  @IsOptional()
  @IsString()
  sortOrder?: 'asc' | 'desc';
}

