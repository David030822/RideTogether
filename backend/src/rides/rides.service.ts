import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Ride, RideDocument } from './schemas/ride.schema';
import { CreateRideDto } from './dto/create-ride.dto';
import { UpdateRideDto } from './dto/update-ride.dto';
import { CompleteRideDto } from './dto/complete-ride.dto';
import { NearbyQueryDto } from './dto/nearby-query.dto';

@Injectable()
export class RidesService {
  constructor(@InjectModel(Ride.name) private rideModel: Model<RideDocument>) {}

  async create(creatorId: string, dto: CreateRideDto): Promise<RideDocument> {
    const ride = new this.rideModel({
      title: dto.title,
      date: new Date(dto.date),
      location: { type: 'Point', coordinates: [dto.lng, dto.lat] },
      locationName: dto.locationName,
      distanceKm: dto.distanceKm,
      type: dto.type ?? 'ROAD',
      paceMinKph: dto.paceMinKph,
      paceMaxKph: dto.paceMaxKph,
      maxRiders: dto.maxRiders,
      description: dto.description,
      estimatedDurationMin: dto.estimatedDurationMin,
      creatorId: new Types.ObjectId(creatorId),
    });
    return ride.save();
  }

  async findNearby(query: NearbyQueryDto): Promise<RideDocument[]> {
    const radiusMeters = (query.radiusKm ?? 50) * 1000;

    const filter: Record<string, unknown> = {
      location: {
        $near: {
          $geometry: { type: 'Point', coordinates: [query.lng, query.lat] },
          $maxDistance: radiusMeters,
        },
      },
    };

    if (query.date) {
      const start = new Date(query.date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(query.date);
      end.setHours(23, 59, 59, 999);
      filter['date'] = { $gte: start, $lte: end };
    }

    if (query.type) {
      filter['type'] = query.type;
    }

    return this.rideModel
      .find(filter)
      .populate('creatorId', 'name email')
      .limit(100)
      .exec();
  }

  async findById(id: string): Promise<RideDocument> {
    const ride = await this.rideModel
      .findById(id)
      .populate('creatorId', 'name email')
      .populate('participants', 'name email')
      .exec();
    if (!ride) throw new NotFoundException('Ride not found');
    return ride;
  }

  async findMyRides(userId: string): Promise<{ created: RideDocument[]; joined: RideDocument[] }> {
    const oid = new Types.ObjectId(userId);
    const [created, joined] = await Promise.all([
      this.rideModel.find({ creatorId: oid }).sort({ date: 1 }).exec(),
      this.rideModel
        .find({ participants: oid, creatorId: { $ne: oid } })
        .sort({ date: 1 })
        .exec(),
    ]);
    return { created, joined };
  }

  async joinRide(rideId: string, userId: string): Promise<RideDocument> {
    const ride = await this.rideModel.findById(rideId).exec();
    if (!ride) throw new NotFoundException('Ride not found');

    const oid = new Types.ObjectId(userId);
    // Host counts as the first rider; total after this join would be participants + host + 1.
    if (ride.maxRiders && ride.participants.length + 2 > ride.maxRiders) {
      throw new ForbiddenException('Ride is full');
    }

    await this.rideModel
      .updateOne({ _id: rideId }, { $addToSet: { participants: oid } })
      .exec();

    return this.findById(rideId);
  }

  async leaveRide(rideId: string, userId: string): Promise<RideDocument> {
    const oid = new Types.ObjectId(userId);
    await this.rideModel
      .updateOne({ _id: rideId }, { $pull: { participants: oid } })
      .exec();
    return this.findById(rideId);
  }

  async updateRide(rideId: string, userId: string, dto: UpdateRideDto): Promise<RideDocument> {
    const ride = await this.rideModel.findById(rideId).exec();
    if (!ride) throw new NotFoundException('Ride not found');
    if (ride.creatorId.toString() !== userId) {
      throw new ForbiddenException('Only the creator can edit this ride');
    }

    const update: Record<string, unknown> = {};
    if (dto.title !== undefined) update.title = dto.title;
    if (dto.date !== undefined) update.date = new Date(dto.date);
    if (dto.lat !== undefined && dto.lng !== undefined) {
      update.location = { type: 'Point', coordinates: [dto.lng, dto.lat] };
    }
    if (dto.locationName !== undefined) update.locationName = dto.locationName;
    if (dto.distanceKm !== undefined) update.distanceKm = dto.distanceKm;
    if (dto.type !== undefined) update.type = dto.type;
    if (dto.paceMinKph !== undefined) update.paceMinKph = dto.paceMinKph;
    if (dto.paceMaxKph !== undefined) update.paceMaxKph = dto.paceMaxKph;
    if (dto.maxRiders !== undefined) update.maxRiders = dto.maxRiders;
    if (dto.description !== undefined) update.description = dto.description;
    if (dto.estimatedDurationMin !== undefined) update.estimatedDurationMin = dto.estimatedDurationMin;

    await this.rideModel.updateOne({ _id: rideId }, { $set: update }).exec();
    return this.findById(rideId);
  }

  async completeRide(rideId: string, userId: string, dto: CompleteRideDto): Promise<RideDocument> {
    const ride = await this.rideModel.findById(rideId).exec();
    if (!ride) throw new NotFoundException('Ride not found');
    const isCreator = ride.creatorId.toString() === userId;
    const isParticipant = ride.participants.some((p) => p.toString() === userId);
    if (!isCreator && !isParticipant) {
      throw new ForbiddenException('Only the host or a joined rider can mark this ride as completed');
    }

    const estimatedEnd = new Date(ride.date.getTime() + (ride.estimatedDurationMin ?? 0) * 60000);
    if (new Date() < estimatedEnd) {
      throw new BadRequestException('Ride cannot be marked complete before its estimated end time');
    }

    const actualDistance = dto.actualDistanceKm ?? ride.distanceKm;
    const actualDuration = dto.actualDurationMin ?? ride.estimatedDurationMin;
    const avgSpeed =
      actualDistance && actualDuration
        ? Math.round((actualDistance / (actualDuration / 60)) * 10) / 10
        : undefined;

    const set: Record<string, unknown> = {
      completed: true,
      missed: false,
      actualDistanceKm: actualDistance,
      actualDurationMin: actualDuration,
    };
    if (avgSpeed !== undefined) set.avgSpeedKph = avgSpeed;

    await this.rideModel.updateOne({ _id: rideId }, { $set: set }).exec();
    return this.findById(rideId);
  }

  async markMissed(rideId: string, userId: string): Promise<RideDocument> {
    const ride = await this.rideModel.findById(rideId).exec();
    if (!ride) throw new NotFoundException('Ride not found');
    const isCreator = ride.creatorId.toString() === userId;
    const isParticipant = ride.participants.some((p) => p.toString() === userId);
    if (!isCreator && !isParticipant) {
      throw new ForbiddenException('Only the host or a joined rider can mark this ride as missed');
    }

    const estimatedEnd = new Date(ride.date.getTime() + (ride.estimatedDurationMin ?? 0) * 60000);
    if (new Date() < estimatedEnd) {
      throw new BadRequestException('Ride cannot be marked missed before its estimated end time');
    }

    await this.rideModel
      .updateOne({ _id: rideId }, { $set: { missed: true, completed: false } })
      .exec();
    return this.findById(rideId);
  }

  async deleteRide(rideId: string, userId: string): Promise<void> {
    const ride = await this.rideModel.findById(rideId).exec();
    if (!ride) throw new NotFoundException('Ride not found');
    if (ride.creatorId.toString() !== userId) {
      throw new ForbiddenException('Only the creator can delete this ride');
    }
    await this.rideModel.deleteOne({ _id: rideId }).exec();
  }
}
