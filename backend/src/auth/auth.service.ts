import { Injectable, ConflictException, UnauthorizedException, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import * as net from 'net';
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
    const email = dto.email.toLowerCase().trim();
    const username = dto.username.toLowerCase().trim();

    const existingEmail = await this.userModel.findOne({ email }).exec();
    if (existingEmail) {
      throw new ConflictException('Email already registered');
    }

    const existingUsername = await this.userModel.findOne({ username }).exec();
    if (existingUsername) {
      throw new ConflictException('Username already in use');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    let user: UserDocument;
    try {
      user = await this.userModel.create({
        email,
        passwordHash,
        name: dto.name ?? email.split('@')[0],
        username,
        googleId: null,
        appleId: null,
      });
    } catch (error) {
      throwDuplicateUserConflict(error);
      throw error;
    }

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

  async requestPasswordReset(rawEmail: string): Promise<{ ok: true }> {
    const email = rawEmail.toLowerCase().trim();
    const user = await this.userModel.findOne({ email }).exec();

    if (!user || !user.passwordHash) {
      return { ok: true };
    }

    const code = createPasswordResetCode();
    user.passwordResetCodeHash = await bcrypt.hash(code, 12);
    user.passwordResetExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
    user.passwordResetVerifiedAt = null;
    await user.save();

    try {
      await sendPasswordResetEmail(email, code);
    } catch {
      throw new BadRequestException('Could not send password reset email');
    }

    return { ok: true };
  }

  async verifyPasswordResetCode(rawEmail: string, code: string): Promise<{ ok: true }> {
    const user = await this.findUserWithValidPasswordResetCode(rawEmail, code);
    user.passwordResetVerifiedAt = new Date();
    await user.save();
    return { ok: true };
  }

  async resetPassword(rawEmail: string, code: string, newPassword: string): Promise<{ ok: true }> {
    const user = await this.findUserWithValidPasswordResetCode(rawEmail, code);
    user.passwordHash = await bcrypt.hash(newPassword, 12);
    user.passwordResetCodeHash = null;
    user.passwordResetExpiresAt = null;
    user.passwordResetVerifiedAt = null;
    await user.save();
    return { ok: true };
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
    if (dto.ftpWatts !== undefined) user.ftpWatts = dto.ftpWatts;
    if (dto.vo2Max !== undefined) user.vo2Max = dto.vo2Max;
    if (dto.notificationsEnabled !== undefined) user.notificationsEnabled = dto.notificationsEnabled;
    if (dto.publicProfile !== undefined) user.publicProfile = dto.publicProfile;
    if (dto.showAge !== undefined) user.showAge = dto.showAge;
    if (dto.showGender !== undefined) user.showGender = dto.showGender;
    if (dto.showHeight !== undefined) user.showHeight = dto.showHeight;
    if (dto.showWeight !== undefined) user.showWeight = dto.showWeight;
    if (dto.showFtp !== undefined) user.showFtp = dto.showFtp;
    if (dto.showVo2Max !== undefined) user.showVo2Max = dto.showVo2Max;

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

  async getFriends(userId: string): Promise<FriendResponse[]> {
    const user = await this.userModel.findById(userId).select('friendIds').exec();
    if (!user) throw new NotFoundException('User not found');
    const friendIds = (user.friendIds ?? []).map((id) => id.toString());
    if (friendIds.length === 0) return [];

    const friends = await this.userModel
      .find({ _id: { $in: friendIds.map((id) => new Types.ObjectId(id)) } })
      .select('name username')
      .exec();

    return friends
      .map(toFriend)
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  async getFriendRequests(userId: string): Promise<FriendResponse[]> {
    const user = await this.userModel.findById(userId).select('friendRequestIds').exec();
    if (!user) throw new NotFoundException('User not found');
    const requesterIds = (user.friendRequestIds ?? []).map((id) => id.toString());
    if (requesterIds.length === 0) return [];

    const requesters = await this.userModel
      .find({ _id: { $in: requesterIds.map((id) => new Types.ObjectId(id)) } })
      .select('name username')
      .exec();

    return requesters
      .map(toFriend)
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  async sendFriendRequest(userId: string, targetId: string): Promise<{ ok: true; status: FriendshipStatus }> {
    if (!Types.ObjectId.isValid(targetId)) throw new NotFoundException('Rider not found');
    if (userId === targetId) throw new BadRequestException('You cannot add yourself as a friend');

    const [user, target] = await Promise.all([
      this.userModel.findById(userId).select('friendIds friendRequestIds').exec(),
      this.userModel.findById(targetId).select('friendIds friendRequestIds').exec(),
    ]);
    if (!user || !target) throw new NotFoundException('Rider not found');

    if (hasObjectId(user.friendIds, targetId)) {
      return { ok: true, status: 'friends' };
    }

    if (hasObjectId(user.friendRequestIds, targetId)) {
      await this.acceptFriendRequest(userId, targetId);
      return { ok: true, status: 'friends' };
    }

    if (!hasObjectId(target.friendRequestIds, userId)) {
      target.friendRequestIds = [...(target.friendRequestIds ?? []), new Types.ObjectId(userId)];
      await target.save();
    }

    return { ok: true, status: 'pending_sent' };
  }

  async acceptFriendRequest(userId: string, requesterId: string): Promise<{ ok: true }> {
    if (!Types.ObjectId.isValid(requesterId)) throw new NotFoundException('Friend request not found');
    if (userId === requesterId) throw new BadRequestException('Invalid friend request');

    const [user, requester] = await Promise.all([
      this.userModel.findById(userId).select('friendIds friendRequestIds').exec(),
      this.userModel.findById(requesterId).select('friendIds friendRequestIds').exec(),
    ]);
    if (!user || !requester) throw new NotFoundException('Friend request not found');

    if (!hasObjectId(user.friendRequestIds, requesterId) && !hasObjectId(user.friendIds, requesterId)) {
      throw new NotFoundException('Friend request not found');
    }

    user.friendRequestIds = removeObjectId(user.friendRequestIds, requesterId);
    requester.friendRequestIds = removeObjectId(requester.friendRequestIds, userId);

    if (!hasObjectId(user.friendIds, requesterId)) {
      user.friendIds = [...(user.friendIds ?? []), new Types.ObjectId(requesterId)];
    }
    if (!hasObjectId(requester.friendIds, userId)) {
      requester.friendIds = [...(requester.friendIds ?? []), new Types.ObjectId(userId)];
    }

    await Promise.all([user.save(), requester.save()]);
    return { ok: true };
  }

  async declineFriendRequest(userId: string, requesterId: string): Promise<{ ok: true }> {
    if (!Types.ObjectId.isValid(requesterId)) throw new NotFoundException('Friend request not found');
    const user = await this.userModel.findById(userId).select('friendRequestIds').exec();
    if (!user) throw new NotFoundException('User not found');
    user.friendRequestIds = removeObjectId(user.friendRequestIds, requesterId);
    await user.save();
    return { ok: true };
  }

  private async findUserWithValidPasswordResetCode(rawEmail: string, code: string): Promise<UserDocument> {
    const email = rawEmail.toLowerCase().trim();
    const user = await this.userModel.findOne({ email }).exec();
    if (!user || !user.passwordResetCodeHash || !user.passwordResetExpiresAt) {
      throw new BadRequestException('Invalid or expired reset code');
    }

    if (user.passwordResetExpiresAt.getTime() < Date.now()) {
      throw new BadRequestException('Invalid or expired reset code');
    }

    const valid = await bcrypt.compare(code, user.passwordResetCodeHash);
    if (!valid) {
      throw new BadRequestException('Invalid or expired reset code');
    }

    return user;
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
  ftpWatts: number | null;
  vo2Max: number | null;
  notificationsEnabled: boolean;
  publicProfile: boolean;
  showAge: boolean;
  showGender: boolean;
  showHeight: boolean;
  showWeight: boolean;
  showFtp: boolean;
  showVo2Max: boolean;
  createdAt: Date;
};

export type FriendshipStatus = 'none' | 'pending_sent' | 'pending_received' | 'friends';

export type FriendResponse = {
  id: string;
  name: string;
  username: string | null;
};

function toProfile(user: UserDocument): ProfileResponse {
  return {
    id: user._id.toString(),
    email: user.email,
    name: user.name,
    username: user.username ?? null,
    age: user.age,
    gender: user.gender,
    heightCm: user.heightCm,
    weightKg: user.weightKg,
    ftpWatts: user.ftpWatts ?? null,
    vo2Max: user.vo2Max ?? null,
    notificationsEnabled: user.notificationsEnabled ?? true,
    publicProfile: user.publicProfile ?? true,
    showAge: user.showAge ?? true,
    showGender: user.showGender ?? true,
    showHeight: user.showHeight ?? true,
    showWeight: user.showWeight ?? true,
    showFtp: user.showFtp ?? true,
    showVo2Max: user.showVo2Max ?? true,
    createdAt: user.createdAt,
  };
}

function toFriend(user: UserDocument): FriendResponse {
  return {
    id: user._id.toString(),
    name: user.name,
    username: user.username ?? null,
  };
}

function hasObjectId(ids: Types.ObjectId[] | undefined, id: string): boolean {
  return Boolean(ids?.some((value) => value.toString() === id));
}

function removeObjectId(ids: Types.ObjectId[] | undefined, id: string): Types.ObjectId[] {
  return (ids ?? []).filter((value) => value.toString() !== id);
}

function throwDuplicateUserConflict(error: unknown): void {
  if (!isDuplicateKeyError(error)) return;
  if (error.keyPattern?.username || error.keyValue?.username) {
    throw new ConflictException('Username already in use');
  }
  if (error.keyPattern?.email || error.keyValue?.email) {
    throw new ConflictException('Email already registered');
  }
}

function isDuplicateKeyError(error: unknown): error is {
  code: number;
  keyPattern?: Record<string, unknown>;
  keyValue?: Record<string, unknown>;
} {
  return Boolean(error && typeof error === 'object' && 'code' in error && (error as { code?: unknown }).code === 11000);
}

function createPasswordResetCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

async function sendPasswordResetEmail(email: string, code: string): Promise<void> {
  const host = process.env.SMTP_HOST ?? process.env.MAILPIT_SMTP_HOST ?? '127.0.0.1';
  const port = Number(process.env.SMTP_PORT ?? process.env.MAILPIT_SMTP_PORT ?? 1025);
  const from = process.env.SMTP_FROM ?? 'RideTogether <no-reply@ridetogether.local>';
  const subject = 'RideTogether password reset code';
  const body = [
    `Your RideTogether password reset code is ${code}.`,
    '',
    'It expires in 15 minutes.',
    '',
    'If you did not request this, you can ignore this email.',
  ].join('\n');

  await sendSmtpMail({ host, port, from, to: email, subject, body });
}

async function sendSmtpMail({
  host,
  port,
  from,
  to,
  subject,
  body,
}: {
  host: string;
  port: number;
  from: string;
  to: string;
  subject: string;
  body: string;
}): Promise<void> {
  const socket = net.createConnection({ host, port });
  socket.setEncoding('utf8');

  let buffer = '';
  const readResponse = () =>
    new Promise<string>((resolve, reject) => {
      const onData = (chunk: string) => {
        buffer += chunk;
        const lines = buffer.split(/\r?\n/).filter(Boolean);
        const last = lines[lines.length - 1];
        if (last && /^\d{3} /.test(last)) {
          socket.off('data', onData);
          const response = buffer;
          buffer = '';
          resolve(response);
        }
      };
      const onError = (error: Error) => {
        socket.off('data', onData);
        reject(error);
      };
      socket.once('error', onError);
      socket.on('data', onData);
    });

  const command = async (value: string, ok: number[]) => {
    socket.write(`${value}\r\n`);
    const response = await readResponse();
    const code = Number(response.slice(0, 3));
    if (!ok.includes(code)) {
      throw new Error(`SMTP command failed: ${value}`);
    }
  };

  await new Promise<void>((resolve, reject) => {
    socket.once('connect', resolve);
    socket.once('error', reject);
  });

  try {
    await readResponse();
    await command('EHLO ridetogether.local', [250]);
    await command(`MAIL FROM:<${extractEmailAddress(from)}>`, [250]);
    await command(`RCPT TO:<${to}>`, [250, 251]);
    await command('DATA', [354]);
    socket.write(formatSmtpMessage({ from, to, subject, body }));
    const dataResponse = await readResponse();
    if (Number(dataResponse.slice(0, 3)) !== 250) {
      throw new Error('SMTP DATA failed');
    }
    await command('QUIT', [221]);
  } finally {
    socket.end();
  }
}

function formatSmtpMessage({
  from,
  to,
  subject,
  body,
}: {
  from: string;
  to: string;
  subject: string;
  body: string;
}): string {
  const safeBody = body.replace(/^\./gm, '..');
  return [
    `From: ${from}`,
    `To: ${to}`,
    `Subject: ${subject}`,
    'Content-Type: text/plain; charset=utf-8',
    '',
    safeBody,
    '.',
    '',
  ].join('\r\n');
}

function extractEmailAddress(value: string): string {
  const match = value.match(/<([^>]+)>/);
  return match?.[1] ?? value;
}
