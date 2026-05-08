import { IsNumber, IsOptional, Min } from 'class-validator';

export class CompleteRideDto {
  @IsOptional()
  @IsNumber()
  @Min(0)
  actualDistanceKm?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  actualDurationMin?: number;
}
