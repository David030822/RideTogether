import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type BikeDocument = Bike & Document;

export const BIKE_TYPES = ['road', 'gravel', 'mtb', 'e-bike'] as const;
export type BikeType = (typeof BIKE_TYPES)[number];

@Schema({ timestamps: true })
export class Bike {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  ownerId!: Types.ObjectId;

  @Prop({ required: true, trim: true })
  name!: string;

  @Prop({ required: true, trim: true })
  brand!: string;

  @Prop({ required: true, trim: true })
  model!: string;

  @Prop({ required: true, enum: BIKE_TYPES })
  type!: BikeType;

  @Prop({ type: String, default: null, trim: true })
  frameMaterial!: string | null;

  @Prop({ type: String, default: null, trim: true })
  groupset!: string | null;

  @Prop({ type: String, default: null, trim: true })
  shifting!: string | null;

  @Prop({ type: Number, default: null })
  weightKg!: number | null;

  // base64 data URI (e.g. "data:image/jpeg;base64,...")
  @Prop({ type: String, default: null })
  image!: string | null;

  createdAt!: Date;
  updatedAt!: Date;
}

export const BikeSchema = SchemaFactory.createForClass(Bike);
