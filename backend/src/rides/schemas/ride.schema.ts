import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type RideDocument = Ride & Document;

// GeoJSON Point sub-schema
// CRITICAL: coordinates are [longitude, latitude] — NOT [latitude, longitude]
// This is the GeoJSON spec. Swapping them causes rides to map to wrong locations.
class GeoPoint {
  @Prop({ type: String, enum: ['Point'], default: 'Point', required: true })
  type!: string;

  @Prop({ type: [Number], required: true })
  coordinates!: number[]; // [longitude, latitude] — longitude FIRST (GeoJSON spec)
}

export type RideType = 'ROAD' | 'GRAVEL' | 'MTB' | 'CASUAL';

class RideFeedback {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  fromUserId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  hostId!: Types.ObjectId;

  @Prop({ type: String, required: true, trim: true })
  note!: string;

  @Prop({ type: Number, min: 1, max: 10 })
  effort?: number;

  @Prop({ type: Number, min: 1, max: 10 })
  feeling?: number;

  @Prop({ type: Date, default: Date.now })
  createdAt!: Date;
}

@Schema({ timestamps: true })
export class Ride {
  @Prop({ required: true, trim: true })
  title!: string;

  @Prop({ required: true })
  date!: Date;

  @Prop({ type: GeoPoint, required: true })
  location!: GeoPoint;

  @Prop({ trim: true })
  locationName?: string;

  @Prop({ type: Number, min: 0 })
  distanceKm?: number;

  @Prop({ enum: ['ROAD', 'GRAVEL', 'MTB', 'CASUAL'], default: 'ROAD' })
  type!: RideType;

  @Prop({ type: Number, min: 0 })
  paceMinKph?: number;

  @Prop({ type: Number, min: 0 })
  paceMaxKph?: number;

  @Prop({ type: Number, min: 1 })
  maxRiders?: number;

  @Prop({ trim: true })
  description?: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  creatorId!: Types.ObjectId;

  // $addToSet on join prevents duplicate entries
  @Prop({ type: [{ type: Types.ObjectId, ref: 'User' }], default: [] })
  participants!: Types.ObjectId[];

  @Prop({ type: Number, min: 0 })
  estimatedDurationMin?: number;

  @Prop({ type: Boolean, default: false })
  completed!: boolean;

  @Prop({ type: Boolean, default: false })
  missed!: boolean;

  @Prop({ type: Number, min: 0 })
  actualDistanceKm?: number;

  @Prop({ type: Number, min: 0 })
  actualDurationMin?: number;

  @Prop({ type: Number, min: 0 })
  avgSpeedKph?: number;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  completedBy?: Types.ObjectId;

  @Prop({ type: Number, min: 1, max: 10 })
  effort?: number;

  @Prop({ type: Number, min: 1, max: 10 })
  feeling?: number;

  @Prop({ type: String, trim: true })
  completionNote?: string;

  @Prop({ type: [RideFeedback], default: [] })
  feedbacks!: RideFeedback[];
}

export const RideSchema = SchemaFactory.createForClass(Ride);

// 2dsphere index — MUST be declared after SchemaFactory.createForClass()
// REQUIRED for $near queries. Without this index, $near throws a runtime error
// ("unable to find index for $geoNear query") — it does NOT return empty results.
RideSchema.index({ location: '2dsphere' });
