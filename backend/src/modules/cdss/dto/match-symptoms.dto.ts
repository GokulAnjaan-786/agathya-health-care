import { IsArray, IsString, IsOptional, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class CustomSymptomInputDto {
  @IsString()
  name: string;

  @IsOptional()
  isAbsent?: boolean;
}

export class MatchSymptomsDto {
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  symptomIds?: string[];

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  presentSymptomIds?: string[];

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  absentSymptomIds?: string[];

  @IsArray()
  @IsOptional()
  customSymptoms?: CustomSymptomInputDto[];

  @IsString()
  @IsOptional()
  patientId?: string;

  @IsString()
  @IsOptional()
  consultationId?: string;
}
