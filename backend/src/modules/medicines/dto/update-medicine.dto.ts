import {
  IsString,
  IsOptional,
  IsArray,
  IsEnum,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { VerificationStatus } from '@prisma/client';
import { MedicinePathiyamDto, MedicineInstructionDto } from './create-medicine.dto.js';

export class UpdateMedicineDto {
  @IsString()
  @IsOptional()
  englishName?: string;

  @IsString()
  @IsOptional()
  tamilName?: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  alternativeNames?: string[];

  @IsString()
  @IsOptional()
  formulationType?: string;

  @IsString()
  @IsOptional()
  ingredients?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  approvedIndications?: string;

  @IsString()
  @IsOptional()
  sourceReference?: string;

  @IsEnum(VerificationStatus)
  @IsOptional()
  verificationStatus?: VerificationStatus;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  diseaseIds?: string[];

  @IsString()
  @IsOptional()
  diseaseNotes?: string;

  @ValidateNested()
  @Type(() => MedicinePathiyamDto)
  @IsOptional()
  pathiyam?: MedicinePathiyamDto;

  @ValidateNested()
  @Type(() => MedicineInstructionDto)
  @IsOptional()
  instructions?: MedicineInstructionDto;
}

