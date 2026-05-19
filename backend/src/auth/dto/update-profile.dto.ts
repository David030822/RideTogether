import {
  IsEmail,
  IsBoolean,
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

  @IsOptional()
  @IsInt()
  @Min(50)
  @Max(700)
  ftpWatts?: number | null;

  @IsOptional()
  @IsInt()
  @Min(10)
  @Max(100)
  vo2Max?: number | null;

  @IsOptional()
  @IsBoolean()
  notificationsEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  publicProfile?: boolean;

  @IsOptional()
  @IsBoolean()
  showAge?: boolean;

  @IsOptional()
  @IsBoolean()
  showGender?: boolean;

  @IsOptional()
  @IsBoolean()
  showHeight?: boolean;

  @IsOptional()
  @IsBoolean()
  showWeight?: boolean;

  @IsOptional()
  @IsBoolean()
  showFtp?: boolean;

  @IsOptional()
  @IsBoolean()
  showVo2Max?: boolean;
}
