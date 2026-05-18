import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Bike, BikeSchema } from '../bikes/schemas/bike.schema';
import { User, UserSchema } from '../auth/schemas/user.schema';
import { Ride, RideSchema } from './schemas/ride.schema';
import { RidesController } from './rides.controller';
import { RidesService } from './rides.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Ride.name, schema: RideSchema },
      { name: User.name, schema: UserSchema },
      { name: Bike.name, schema: BikeSchema },
    ]),
  ],
  controllers: [RidesController],
  providers: [RidesService],
  exports: [RidesService],
})
export class RidesModule {}
