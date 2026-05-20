import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type UserDocument = User & Document;

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email!: string;

  @Prop({ type: String, default: null })
  passwordHash!: string | null;

  @Prop({ type: String, default: null })
  passwordResetCodeHash!: string | null;

  @Prop({ type: Date, default: null })
  passwordResetExpiresAt!: Date | null;

  @Prop({ type: Date, default: null })
  passwordResetVerifiedAt!: Date | null;

  @Prop({ type: String, default: null })
  googleId!: string | null;

  @Prop({ type: String, default: null })
  appleId!: string | null;

  @Prop({ required: true, trim: true })
  name!: string;

  @Prop({ type: String, unique: true, sparse: true, trim: true, lowercase: true })
  username!: string | null;

  @Prop({ type: Number, default: null })
  age!: number | null;

  @Prop({ type: String, default: null, enum: ['male', 'female', 'other', null] })
  gender!: 'male' | 'female' | 'other' | null;

  @Prop({ type: Number, default: null })
  heightCm!: number | null;

  @Prop({ type: Number, default: null })
  weightKg!: number | null;

  @Prop({ type: Number, default: null })
  ftpWatts!: number | null;

  @Prop({ type: Number, default: null })
  vo2Max!: number | null;

  @Prop({ type: Boolean, default: true })
  notificationsEnabled!: boolean;

  @Prop({ type: Boolean, default: true })
  publicProfile!: boolean;

  @Prop({ type: Boolean, default: true })
  showAge!: boolean;

  @Prop({ type: Boolean, default: true })
  showGender!: boolean;

  @Prop({ type: Boolean, default: true })
  showHeight!: boolean;

  @Prop({ type: Boolean, default: true })
  showWeight!: boolean;

  @Prop({ type: Boolean, default: true })
  showFtp!: boolean;

  @Prop({ type: Boolean, default: true })
  showVo2Max!: boolean;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'Ride' }], default: [] })
  savedRideIds!: Types.ObjectId[];

  @Prop({ type: [{ type: Types.ObjectId, ref: 'User' }], default: [] })
  friendIds!: Types.ObjectId[];

  @Prop({ type: [{ type: Types.ObjectId, ref: 'User' }], default: [] })
  friendRequestIds!: Types.ObjectId[];

  // Mongoose timestamps — populated automatically when timestamps: true is set
  createdAt!: Date;
  updatedAt!: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);
