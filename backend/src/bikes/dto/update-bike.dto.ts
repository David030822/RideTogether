import { IsEnum, IsNumber, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { BIKE_TYPES } from '../schemas/bike.schema';

export class UpdateBikeDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  brand?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  model?: string;

  @IsOptional()
  @IsEnum(BIKE_TYPES)
  type?: (typeof BIKE_TYPES)[number];

  @IsOptional()
  @IsString()
  @MaxLength(60)
  frameMaterial?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  groupset?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  shifting?: string | null;

  @IsOptional()
  @IsNumber()
  @Min(0)
  weightKg?: number | null;

  @IsOptional()
  @IsString()
  @MaxLength(5_500_000)
  image?: string | null;
}
