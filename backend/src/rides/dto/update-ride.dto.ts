import { IsDateString, IsEnum, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

export class UpdateRideDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsDateString()
  date?: string;

  @IsOptional()
  @IsNumber()
  lat?: number;

  @IsOptional()
  @IsNumber()
  lng?: number;

  @IsOptional()
  @IsString()
  locationName?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  distanceKm?: number;

  @IsOptional()
  @IsEnum(['ROAD', 'GRAVEL', 'MTB', 'CASUAL'])
  type?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  paceMinKph?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  paceMaxKph?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(200)
  maxRiders?: number;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  estimatedDurationMin?: number;
}
