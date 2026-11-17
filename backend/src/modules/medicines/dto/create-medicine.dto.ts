import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsArray,
  IsEnum,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { VerificationStatus, IntakeTiming } from '@prisma/client';

export class MedicinePathiyamDto {
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  foodsAllowed?: string[];

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  foodsToAvoid?: string[];

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  lifestyleInstructions?: string[];

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  specialPrecautions?: string[];

  @IsString()
  @IsOptional()
  additionalInstructions?: string;
}

export class MedicineInstructionDto {
  @IsString()
  @IsOptional()
  dosageForm?: string;

  @IsString()
  @IsOptional()
  minDose?: string;

  @IsString()
  @IsOptional()
  maxDose?: string;

  @IsString()
  @IsOptional()
  unit?: string;

  @IsString()
  @IsOptional()
  vehicle?: string;

  @IsString()
  @IsOptional()
  anupanam?: string;

  @IsEnum(IntakeTiming)
  @IsOptional()
  intakeTiming?: IntakeTiming;

  @IsString()
  @IsOptional()
  timing?: string;

  @IsString()
  @IsOptional()
  durationNotes?: string;

  @IsString()
  @IsOptional()
  prescribedDosage?: string;

  @IsString()
  @IsOptional()
  morningInstructions?: string;

  @IsString()
  @IsOptional()
  afternoonInstructions?: string;

  @IsString()
  @IsOptional()
  nightInstructions?: string;

  @IsString()
  @IsOptional()
  frequency?: string;

  @IsString()
  @IsOptional()
  treatmentDuration?: string;

  @IsString()
  @IsOptional()
  specialInstructions?: string;
}

export class CreateMedicineDto {
  @IsString()
  @IsOptional()
  code?: string;

  @IsString()
  @IsNotEmpty()
  englishName: string;

  @IsString()
  @IsNotEmpty()
  tamilName: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  alternativeNames?: string[];

  @IsString()
  @IsNotEmpty()
  formulationType: string;

  @IsString()
  @IsNotEmpty()
  ingredients: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsString()
  @IsNotEmpty()
  approvedIndications: string;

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
