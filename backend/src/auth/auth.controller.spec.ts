import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

const mockAuthService = {
  register: jest.fn(),
  login: jest.fn(),
  getProfile: jest.fn(),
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
      const dto: RegisterDto = { email: 'test@example.com', password: 'password123' };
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
});
