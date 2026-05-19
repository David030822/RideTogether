import { IsEmail, IsOptional, IsString, Matches, MinLength } from 'class-validator';

export class RegisterDto {
  @IsEmail()
  email!: string;

  @MinLength(8)
  password!: string;

  @IsString()
  @Matches(/^[a-zA-Z0-9_.]{3,24}$/, {
    message: 'username must be 3-24 chars (letters, numbers, underscore, dot)',
  })
  username!: string;

  @IsOptional()
  @IsString()
  name?: string;
}
