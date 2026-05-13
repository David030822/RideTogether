import {
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
  MinLength,
} from 'class-validator';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  name?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  @Matches(/^[a-zA-Z0-9_.]{3,24}$/, {
    message: 'username must be 3-24 chars (letters, numbers, underscore, dot)',
  })
  username?: string | null;

  @IsOptional()
  @IsInt()
  @Min(10)
  @Max(120)
  age?: number | null;

  @IsOptional()
  @IsIn(['male', 'female', 'other'])
  gender?: 'male' | 'female' | 'other' | null;

  @IsOptional()
  @IsInt()
  @Min(80)
  @Max(260)
  heightCm?: number | null;

  @IsOptional()
  @IsInt()
  @Min(25)
  @Max(300)
  weightKg?: number | null;
}
