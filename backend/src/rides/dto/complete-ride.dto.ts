import { IsInt, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

export class CompleteRideDto {
  @IsOptional()
  @IsNumber()
  @Min(0)
  actualDistanceKm?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  actualDurationMin?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  effort?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  feeling?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}
