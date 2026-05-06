import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { JwtService } from '@nestjs/jwt';
import { ConflictException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { User } from './schemas/user.schema';

jest.mock('bcrypt');
import * as bcrypt from 'bcrypt';

const mockUserModel = {
  findOne: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
};

const mockJwtService = {
  sign: jest.fn().mockReturnValue('mock.jwt.token'),
};

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getModelToken(User.name), useValue: mockUserModel },
        { provide: JwtService, useValue: mockJwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  afterEach(() => jest.clearAllMocks());

  describe('register()', () => {
    it('returns { token } for a new user', async () => {
      mockUserModel.findOne.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });
      mockUserModel.create.mockResolvedValue({
        _id: 'abc123',
        email: 'test@example.com',
      });
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashed_password');

      const result = await service.register({
        email: 'test@example.com',
        password: 'password123',
      });

      expect(result.token).toBe('mock.jwt.token');
    });

    it('throws ConflictException for duplicate email', async () => {
      mockUserModel.findOne.mockReturnValue({
        exec: jest.fn().mockResolvedValue({ email: 'test@example.com' }),
      });

      await expect(
        service.register({ email: 'test@example.com', password: 'password123' }),
      ).rejects.toThrow(ConflictException);
    });

    it('calls bcrypt.hash with cost factor 12', async () => {
      mockUserModel.findOne.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });
      mockUserModel.create.mockResolvedValue({
        _id: 'abc123',
        email: 'test@example.com',
      });
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashed_password');

      await service.register({ email: 'test@example.com', password: 'password123' });

      expect(bcrypt.hash).toHaveBeenCalledWith('password123', 12);
    });
  });

  describe('login()', () => {
    it('returns { token } for valid credentials', async () => {
      mockUserModel.findOne.mockReturnValue({
        exec: jest.fn().mockResolvedValue({
          _id: 'abc123',
          email: 'test@example.com',
          passwordHash: 'hashed_password',
        }),
      });
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const result = await service.login({
        email: 'test@example.com',
        password: 'password123',
      });

      expect(result.token).toBe('mock.jwt.token');
    });

    it('throws UnauthorizedException for wrong password', async () => {
      mockUserModel.findOne.mockReturnValue({
        exec: jest.fn().mockResolvedValue({
          _id: 'abc123',
          email: 'test@example.com',
          passwordHash: 'hashed_password',
        }),
      });
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(
        service.login({ email: 'test@example.com', password: 'wrongpassword' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('throws UnauthorizedException for nonexistent email', async () => {
      mockUserModel.findOne.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });

      await expect(
        service.login({ email: 'nobody@example.com', password: 'password123' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('throws UnauthorizedException for user with null passwordHash', async () => {
      mockUserModel.findOne.mockReturnValue({
        exec: jest.fn().mockResolvedValue({
          _id: 'abc123',
          email: 'social@example.com',
          passwordHash: null,
        }),
      });

      await expect(
        service.login({ email: 'social@example.com', password: 'password123' }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('getProfile()', () => {
    it('returns { id, email, name, createdAt } for valid userId', async () => {
      const mockUser = {
        _id: { toString: () => 'abc123' },
        email: 'test@example.com',
        name: 'testuser',
        createdAt: new Date('2026-01-01'),
      };
      mockUserModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(mockUser),
      });

      const result = await service.getProfile('abc123');

      expect(result).toEqual({
        id: 'abc123',
        email: 'test@example.com',
        name: 'testuser',
        createdAt: mockUser.createdAt,
      });
      // Verify sensitive fields are not returned
      expect(result).not.toHaveProperty('passwordHash');
      expect(result).not.toHaveProperty('googleId');
      expect(result).not.toHaveProperty('appleId');
    });

    it('throws NotFoundException for unknown userId', async () => {
      mockUserModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });

      await expect(service.getProfile('unknownid')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
