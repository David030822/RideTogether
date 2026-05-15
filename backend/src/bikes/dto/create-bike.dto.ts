import { IsEnum, IsNumber, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { BIKE_TYPES } from '../schemas/bike.schema';

export class CreateBikeDto {
  @IsString()
  @MaxLength(80)
  name!: string;

  @IsString()
  @MaxLength(60)
  brand!: string;

  @IsString()
  @MaxLength(80)
  model!: string;

  @IsEnum(BIKE_TYPES)
  type!: (typeof BIKE_TYPES)[number];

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

  // base64 data URI; loose validation, hard cap on size
  @IsOptional()
  @IsString()
  @MaxLength(5_500_000)
  image?: string | null;
}
