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

@Schema({ timestamps: true })
export class Ride {
  @Prop({ required: true, trim: true })
  title!: string;

  @Prop({ required: true })
  date!: Date;

  // GeoJSON Point — required for 2dsphere geospatial queries
  @Prop({ type: GeoPoint, required: true })
  location!: GeoPoint;

  // Distance in km — optional, set by ride creator
  @Prop({ type: Number, min: 0 })
  distanceKm?: number;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  creatorId!: Types.ObjectId;

  // participants array — $addToSet used for join to prevent duplicate entries
  @Prop({ type: [{ type: Types.ObjectId, ref: 'User' }], default: [] })
  participants!: Types.ObjectId[];
}

export const RideSchema = SchemaFactory.createForClass(Ride);

// 2dsphere index — MUST be declared after SchemaFactory.createForClass()
// REQUIRED for $near queries. Without this index, $near throws a runtime error
// ("unable to find index for $geoNear query") — it does NOT return empty results.
RideSchema.index({ location: '2dsphere' });
