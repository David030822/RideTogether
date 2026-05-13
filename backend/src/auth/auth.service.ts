import { Injectable, ConflictException, UnauthorizedException, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { OAuth2Client } from 'google-auth-library';
import { User, UserDocument } from './schemas/user.schema';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ChangePasswordDto } from './dto/change-password.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto): Promise<{ token: string }> {
    const existing = await this.userModel.findOne({ email: dto.email }).exec();
    if (existing) {
      throw new ConflictException('Email already registered');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = await this.userModel.create({
      email: dto.email,
      passwordHash,
      name: dto.name ?? dto.email.split('@')[0],
      googleId: null,
      appleId: null,
    });

    return {
      token: this.jwtService.sign({
        sub: user._id.toString(),
        email: user.email,
      }),
    };
  }

  async login(dto: LoginDto): Promise<{ token: string }> {
    const user = await this.userModel.findOne({ email: dto.email }).exec();
    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return {
      token: this.jwtService.sign({
        sub: user._id.toString(),
        email: user.email,
      }),
    };
  }

  async googleSignIn(idToken: string): Promise<{ token: string }> {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const client = new OAuth2Client(clientId);
    let payload: { sub?: string; email?: string; name?: string } | undefined;
    try {
      const ticket = await client.verifyIdToken({ idToken, audience: clientId });
      payload = ticket.getPayload();
    } catch {
      throw new UnauthorizedException('Invalid Google token');
    }
    if (!payload?.sub || !payload.email) {
      throw new UnauthorizedException('Invalid Google token');
    }
    const { sub: googleId, email, name } = payload;

    const byGoogleId = await this.userModel.findOne({ googleId }).exec();
    if (byGoogleId) {
      return {
        token: this.jwtService.sign({
          sub: byGoogleId._id.toString(),
          email: byGoogleId.email,
        }),
      };
    }

    const byEmail = await this.userModel.findOne({ email }).exec();
    if (byEmail) {
      byEmail.googleId = googleId;
      await byEmail.save();
      return {
        token: this.jwtService.sign({
          sub: byEmail._id.toString(),
          email: byEmail.email,
        }),
      };
    }

    const created = await this.userModel.create({
      email,
      passwordHash: null,
      googleId,
      appleId: null,
      name: name ?? email.split('@')[0],
    });
    return {
      token: this.jwtService.sign({
        sub: created._id.toString(),
        email: created.email,
      }),
    };
  }

  async getProfile(userId: string): Promise<ProfileResponse> {
    const user = await this.userModel.findById(userId).exec();
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return toProfile(user);
  }

  async updateProfile(userId: string, dto: UpdateProfileDto): Promise<ProfileResponse> {
    const user = await this.userModel.findById(userId).exec();
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (dto.email && dto.email !== user.email) {
      const taken = await this.userModel.findOne({ email: dto.email }).exec();
      if (taken && taken._id.toString() !== userId) {
        throw new ConflictException('Email already in use');
      }
      user.email = dto.email;
    }

    if (dto.username !== undefined) {
      const normalized = dto.username ? dto.username.toLowerCase() : null;
      if (normalized && normalized !== user.username) {
        const taken = await this.userModel.findOne({ username: normalized }).exec();
        if (taken && taken._id.toString() !== userId) {
          throw new ConflictException('Username already in use');
        }
      }
      user.username = normalized;
    }

    if (dto.name !== undefined) user.name = dto.name;
    if (dto.age !== undefined) user.age = dto.age;
    if (dto.gender !== undefined) user.gender = dto.gender;
    if (dto.heightCm !== undefined) user.heightCm = dto.heightCm;
    if (dto.weightKg !== undefined) user.weightKg = dto.weightKg;

    await user.save();
    return toProfile(user);
  }

  async changePassword(userId: string, dto: ChangePasswordDto): Promise<{ ok: true }> {
    const user = await this.userModel.findById(userId).exec();
    if (!user) {
      throw new NotFoundException('User not found');
    }
    if (!user.passwordHash) {
      throw new BadRequestException('Account has no password set');
    }
    const valid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Current password is incorrect');
    }
    user.passwordHash = await bcrypt.hash(dto.newPassword, 12);
    await user.save();
    return { ok: true };
  }
}

export type ProfileResponse = {
  id: string;
  email: string;
  name: string;
  username: string | null;
  age: number | null;
  gender: 'male' | 'female' | 'other' | null;
  heightCm: number | null;
  weightKg: number | null;
  createdAt: Date;
};

function toProfile(user: UserDocument): ProfileResponse {
  return {
    id: user._id.toString(),
    email: user.email,
    name: user.name,
    username: user.username,
    age: user.age,
    gender: user.gender,
    heightCm: user.heightCm,
    weightKg: user.weightKg,
    createdAt: user.createdAt,
  };
}
