import { IsString, IsNotEmpty, IsOptional, IsEnum, IsEmail, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { PatientGender, TreatmentConditionStatus, AllergySeverity } from '@prisma/client';

export class AllergyDto {
  @IsString()
  @IsNotEmpty()
  allergen!: string;

  @IsString()
  @IsOptional()
  reaction?: string;

  @IsEnum(AllergySeverity)
  @IsOptional()
  severity?: AllergySeverity;
}

export class MedicalHistoryDto {
  @IsString()
  @IsNotEmpty()
  conditionName!: string;

  @IsOptional()
  diagnosisYear?: number;

  @IsOptional()
  notes?: string;
}

export class CreatePatientDto {
  @IsString()
  @IsNotEmpty()
  fullName!: string;

  @IsString()
  @IsNotEmpty()
  dateOfBirth!: string; // ISO string

  @IsEnum(PatientGender)
  @IsNotEmpty()
  gender!: PatientGender;

  @IsString()
  @IsNotEmpty()
  phone!: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @IsOptional()
  address?: string;

  @IsString()
  @IsOptional()
  bloodGroup?: string;

  @IsString()
  @IsOptional()
  currentCondition?: string;

  @IsEnum(TreatmentConditionStatus)
  @IsOptional()
  treatmentStatus?: TreatmentConditionStatus;

  @IsString()
  @IsOptional()
  additionalNotes?: string;

  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => AllergyDto)
  allergies?: AllergyDto[];

  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => MedicalHistoryDto)
  medicalHistory?: MedicalHistoryDto[];
}

