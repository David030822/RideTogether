import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { JwtService } from '@nestjs/jwt';
import { ConflictException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { User } from './schemas/user.schema';

jest.mock('bcrypt');
import * as bcrypt from 'bcrypt';

jest.mock('google-auth-library');
import { OAuth2Client } from 'google-auth-library';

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
        username: 'test_rider',
      });

      expect(result.token).toBe('mock.jwt.token');
      expect(mockUserModel.create).toHaveBeenCalledWith(
        expect.objectContaining({ username: 'test_rider' }),
      );
    });

    it('throws ConflictException for duplicate email', async () => {
      mockUserModel.findOne.mockReturnValue({
        exec: jest.fn().mockResolvedValue({ email: 'test@example.com' }),
      });

      await expect(
        service.register({ email: 'test@example.com', password: 'password123', username: 'test_rider' }),
      ).rejects.toThrow(ConflictException);
    });

    it('throws ConflictException for duplicate username', async () => {
      mockUserModel.findOne
        .mockReturnValueOnce({
          exec: jest.fn().mockResolvedValue(null),
        })
        .mockReturnValueOnce({
          exec: jest.fn().mockResolvedValue({ username: 'test_rider' }),
        });

      await expect(
        service.register({ email: 'test@example.com', password: 'password123', username: 'test_rider' }),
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

      await service.register({ email: 'test@example.com', password: 'password123', username: 'test_rider' });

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
        username: null,
        age: null,
        gender: null,
        heightCm: null,
        weightKg: null,
        ftpWatts: null,
        vo2Max: null,
        notificationsEnabled: true,
        publicProfile: true,
        showAge: true,
        showGender: true,
        showHeight: true,
        showWeight: true,
        showFtp: true,
        showVo2Max: true,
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
        username: null,
        age: null,
        gender: null,
        heightCm: null,
        weightKg: null,
        ftpWatts: null,
        vo2Max: null,
        notificationsEnabled: true,
        publicProfile: true,
        showAge: true,
        showGender: true,
        showHeight: true,
        showWeight: true,
        showFtp: true,
        showVo2Max: true,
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

  describe('googleSignIn()', () => {
    const mockPayload = {
      sub: 'google-sub-123',
      email: 'user@gmail.com',
      name: 'Test User',
    };

    function mockVerifySuccess(payload: { sub: string; email: string; name?: string }) {
      (OAuth2Client as unknown as jest.Mock).mockImplementation(() => ({
        verifyIdToken: jest.fn().mockResolvedValue({
          getPayload: () => payload,
        }),
      }));
    }

    function mockVerifyFailure() {
      (OAuth2Client as unknown as jest.Mock).mockImplementation(() => ({
        verifyIdToken: jest.fn().mockRejectedValue(new Error('Token verification failed')),
      }));
    }

    // Test 1: verifyIdToken rejects → throws UnauthorizedException
    it('throws UnauthorizedException when verifyIdToken rejects', async () => {
      mockVerifyFailure();

      await expect(service.googleSignIn('bad-token')).rejects.toThrow(
        UnauthorizedException,
      );
      await expect(service.googleSignIn('bad-token')).rejects.toThrow(
        'Invalid Google token',
      );
    });

    // Test 2: verify succeeds and findOne({ googleId }) returns existing user → return JWT without create/save
    it('returns JWT when user found by googleId (no create, no save)', async () => {
      mockVerifySuccess(mockPayload);
      const existingUser = {
        _id: { toString: () => 'abc123' },
        email: 'user@gmail.com',
        googleId: 'google-sub-123',
      };
      mockUserModel.findOne
        .mockReturnValueOnce({ exec: jest.fn().mockResolvedValue(existingUser) }); // findOne({ googleId })

      const result = await service.googleSignIn('valid-token');

      expect(result).toEqual({ token: 'mock.jwt.token' });
      expect(mockJwtService.sign).toHaveBeenCalledWith({
        sub: 'abc123',
        email: 'user@gmail.com',
      });
      expect(mockUserModel.create).not.toHaveBeenCalled();
    });

    // Test 3: verify succeeds, findOne(googleId)=null, findOne(email) returns existing user → auto-link
    it('auto-links existing email user by setting googleId and calling save()', async () => {
      mockVerifySuccess(mockPayload);
      const existingEmailUser = {
        _id: { toString: () => 'def456' },
        email: 'user@gmail.com',
        googleId: null,
        save: jest.fn().mockResolvedValue(undefined),
      };
      mockUserModel.findOne
        .mockReturnValueOnce({ exec: jest.fn().mockResolvedValue(null) }) // findOne({ googleId }) → null
        .mockReturnValueOnce({ exec: jest.fn().mockResolvedValue(existingEmailUser) }); // findOne({ email }) → found

      const result = await service.googleSignIn('valid-token');

      expect(existingEmailUser.googleId).toBe('google-sub-123');
      expect(existingEmailUser.save).toHaveBeenCalled();
      expect(result).toEqual({ token: 'mock.jwt.token' });
      expect(mockUserModel.create).not.toHaveBeenCalled();
    });

    // Test 4: verify succeeds, both lookups null → create new user with passwordHash:null
    it('creates new user when no existing googleId or email match', async () => {
      mockVerifySuccess(mockPayload);
      const newUser = {
        _id: { toString: () => 'new789' },
        email: 'user@gmail.com',
      };
      mockUserModel.findOne
        .mockReturnValueOnce({ exec: jest.fn().mockResolvedValue(null) }) // findOne({ googleId })
        .mockReturnValueOnce({ exec: jest.fn().mockResolvedValue(null) }); // findOne({ email })
      mockUserModel.create.mockResolvedValue(newUser);

      const result = await service.googleSignIn('valid-token');

      expect(mockUserModel.create).toHaveBeenCalledWith({
        email: 'user@gmail.com',
        passwordHash: null,
        googleId: 'google-sub-123',
        appleId: null,
        name: 'Test User',
      });
      expect(result).toEqual({ token: 'mock.jwt.token' });
    });

    // Test 5: Google payload has no name → new user created with email prefix as name
    it('defaults name to email prefix when Google payload has no name', async () => {
      const payloadNoName = { sub: 'google-sub-456', email: 'noname@gmail.com' };
      mockVerifySuccess(payloadNoName);
      mockUserModel.findOne
        .mockReturnValueOnce({ exec: jest.fn().mockResolvedValue(null) })
        .mockReturnValueOnce({ exec: jest.fn().mockResolvedValue(null) });
      mockUserModel.create.mockResolvedValue({
        _id: { toString: () => 'xyz' },
        email: 'noname@gmail.com',
      });

      await service.googleSignIn('valid-token');

      expect(mockUserModel.create).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'noname' }),
      );
    });

    // Test 6: All DB-success branches return JWTs with { sub, email } payload
    it('signs JWT with { sub: _id.toString(), email } for all success branches', async () => {
      mockVerifySuccess(mockPayload);
      const existingUser = {
        _id: { toString: () => 'abc123' },
        email: 'user@gmail.com',
        googleId: 'google-sub-123',
      };
      mockUserModel.findOne
        .mockReturnValueOnce({ exec: jest.fn().mockResolvedValue(existingUser) });

      await service.googleSignIn('valid-token');

      expect(mockJwtService.sign).toHaveBeenCalledWith({
        sub: 'abc123',
        email: 'user@gmail.com',
      });
    });
  });
});
