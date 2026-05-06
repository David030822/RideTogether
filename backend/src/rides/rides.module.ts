import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Ride, RideSchema } from './schemas/ride.schema';

@Module({
  imports: [
    // Registers the Ride model in this module's context.
    // The 2dsphere index is declared on RideSchema and will be applied
    // automatically by Mongoose when the app connects to Atlas on first startup.
    MongooseModule.forFeature([{ name: Ride.name, schema: RideSchema }]),
  ],
  // Controllers and providers added in Phase 3 (ride CRUD endpoints)
})
export class RidesModule {}
