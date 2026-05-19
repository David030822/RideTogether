import { Test, TestingModule } from '@nestjs/testing';
import { HttpStatus } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { GoogleSignInDto } from './dto/google-signin.dto';

const mockAuthService = {
  register: jest.fn(),
  login: jest.fn(),
  getProfile: jest.fn(),
  googleSignIn: jest.fn(),
};

describe('AuthController', () => {
  let controller: AuthController;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: mockAuthService,
        },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  describe('register()', () => {
    it('calls authService.register and returns { token }', async () => {
      const dto: RegisterDto = { email: 'test@example.com', password: 'password123', username: 'test_rider' };
      mockAuthService.register.mockResolvedValue({ token: 'jwt-token' });

      const result = await controller.register(dto);

      expect(mockAuthService.register).toHaveBeenCalledWith(dto);
      expect(result).toEqual({ token: 'jwt-token' });
    });
  });

  describe('login()', () => {
    it('calls authService.login and returns { token }', async () => {
      const dto: LoginDto = { email: 'test@example.com', password: 'password123' };
      mockAuthService.login.mockResolvedValue({ token: 'jwt-token' });

      const result = await controller.login(dto);

      expect(mockAuthService.login).toHaveBeenCalledWith(dto);
      expect(result).toEqual({ token: 'jwt-token' });
    });
  });

  describe('getMe()', () => {
    it('calls authService.getProfile with userId from req.user', async () => {
      const req = { user: { userId: 'abc123', email: 'a@b.com' } };
      const profileResult = {
        id: 'abc123',
        email: 'a@b.com',
        name: 'a',
        createdAt: new Date(),
      };
      mockAuthService.getProfile.mockResolvedValue(profileResult);

      const result = await controller.getMe(req);

      expect(mockAuthService.getProfile).toHaveBeenCalledWith('abc123');
      expect(result).toEqual(profileResult);
    });

    it('has JwtAuthGuard applied on getMe endpoint', () => {
      const guards = Reflect.getMetadata('__guards__', AuthController.prototype.getMe);
      expect(guards).toBeDefined();
      expect(guards).toContain(JwtAuthGuard);
    });
  });

  describe('googleSignIn()', () => {
    it('calls authService.googleSignIn with dto.idToken and returns { token }', async () => {
      const dto = { idToken: 'fake.id.token' } as GoogleSignInDto;
      mockAuthService.googleSignIn.mockResolvedValue({ token: 'jwt-token' });

      const result = await controller.googleSignIn(dto);

      expect(mockAuthService.googleSignIn).toHaveBeenCalledWith('fake.id.token');
      expect(result).toEqual({ token: 'jwt-token' });
    });

    it('has @HttpCode(HttpStatus.OK) applied on googleSignIn endpoint', () => {
      const httpCode = Reflect.getMetadata('__httpCode__', AuthController.prototype.googleSignIn);
      expect(httpCode).toBe(HttpStatus.OK);
    });
  });
});
