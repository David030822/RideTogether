import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Bike, BikeDocument } from '../bikes/schemas/bike.schema';
import { User, UserDocument } from '../auth/schemas/user.schema';
import { Ride, RideDocument } from './schemas/ride.schema';
import { CreateRideDto } from './dto/create-ride.dto';
import { UpdateRideDto } from './dto/update-ride.dto';
import { CompleteRideDto } from './dto/complete-ride.dto';
import { NearbyQueryDto } from './dto/nearby-query.dto';

export type RideBuddyBikeResponse = {
  id: string;
  name: string;
  brand: string;
  model: string;
  type: string;
  image: string | null;
};

export type RideBuddyResponse = {
  id: string;
  name: string;
  username: string | null;
  publicProfile: boolean;
  age: number | null;
  gender: 'male' | 'female' | 'other' | null;
  heightCm: number | null;
  weightKg: number | null;
  ftpWatts: number | null;
  vo2Max: number | null;
  ridesTogether: number;
  kmTogether: number;
  rideCount: number;
  totalKm: number;
  friendshipStatus: 'none' | 'pending_sent' | 'pending_received' | 'friends';
  bike: RideBuddyBikeResponse | null;
  bikes: RideBuddyBikeResponse[];
  feedbacks: RideFeedbackResponse[];
};

export type RideFeedbackResponse = {
  id: string;
  fromUserId: string;
  fromName: string;
  rideTitle: string;
  note: string;
  effort: number | null;
  feeling: number | null;
  createdAt: Date;
};

@Injectable()
export class RidesService {
  constructor(
    @InjectModel(Ride.name) private rideModel: Model<RideDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(Bike.name) private bikeModel: Model<BikeDocument>,
  ) {}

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
    const filter: Record<string, unknown> = {};

    if (query.startDate || query.endDate) {
      const start = query.startDate ? new Date(query.startDate) : new Date();
      start.setHours(0, 0, 0, 0);
      const end = query.endDate ? new Date(query.endDate) : new Date(query.startDate ?? query.endDate!);
      end.setHours(23, 59, 59, 999);
      filter['date'] = { $gte: start, $lte: end };
    } else if (query.date) {
      const start = new Date(query.date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(query.date);
      end.setHours(23, 59, 59, 999);
      filter['date'] = { $gte: start, $lte: end };
    } else if (query.all) {
      filter['date'] = { $gte: new Date() };
    }

    if (query.type) {
      filter['type'] = query.type;
    }

    if (query.all) {
      return this.rideModel
        .find(filter)
        .populate('creatorId', 'name email')
        .sort({ date: 1 })
        .limit(200)
        .exec();
    }

    const radiusMeters = (query.radiusKm ?? 50) * 1000;

    return this.rideModel
      .find({
        ...filter,
        location: {
          $near: {
            $geometry: { type: 'Point', coordinates: [query.lng, query.lat] },
            $maxDistance: radiusMeters,
          },
        },
      })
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

  async findRideBuddies(userId: string): Promise<RideBuddyResponse[]> {
    const stats = await this.getRideBuddyStats(userId);
    const buddyIds = Array.from(stats.keys());
    if (buddyIds.length === 0) return [];

    const objectIds = buddyIds.map((id) => new Types.ObjectId(id));
    const [users, bikes, feedbacks] = await Promise.all([
      this.userModel
        .find({ _id: { $in: objectIds } })
        .select('name username age gender heightCm weightKg ftpWatts vo2Max publicProfile showAge showGender showHeight showWeight showFtp showVo2Max')
        .exec(),
      this.bikeModel
        .find({ ownerId: { $in: objectIds } })
        .sort({ createdAt: -1 })
        .exec(),
      this.findPublicFeedbacksForHosts(buddyIds),
    ]);

    const bikesByOwnerId = new Map<string, BikeDocument[]>();
    for (const bike of bikes) {
      const ownerId = bike.ownerId.toString();
      const ownerBikes = bikesByOwnerId.get(ownerId) ?? [];
      ownerBikes.push(bike);
      bikesByOwnerId.set(ownerId, ownerBikes);
    }

    return users
      .map((user) => {
        const id = user._id.toString();
        const buddyStats = stats.get(id);
        if (!buddyStats) return null;
        return toRiderProfileResponse(user, bikesByOwnerId.get(id) ?? [], buddyStats, feedbacks.get(id) ?? []);
      })
      .filter((buddy): buddy is RideBuddyResponse => buddy !== null)
      .sort((a, b) => {
        if (b.ridesTogether !== a.ridesTogether) return b.ridesTogether - a.ridesTogether;
        if (b.kmTogether !== a.kmTogether) return b.kmTogether - a.kmTogether;
        return a.name.localeCompare(b.name);
      });
  }

  async findRideBuddy(userId: string, buddyId: string): Promise<RideBuddyResponse> {
    if (!Types.ObjectId.isValid(buddyId)) {
      throw new NotFoundException('Ride buddy not found');
    }
    const buddies = await this.findRideBuddies(userId);
    const buddy = buddies.find((item) => item.id === buddyId);
    if (!buddy) {
      throw new NotFoundException('Ride buddy not found');
    }
    return buddy;
  }

  async findRiderProfile(userId: string, riderId: string): Promise<RideBuddyResponse> {
    if (!Types.ObjectId.isValid(riderId)) {
      throw new NotFoundException('Rider not found');
    }

    const [user, bikes, feedbacks, stats, friendshipStatus] = await Promise.all([
      this.userModel
        .findById(riderId)
        .select('name username age gender heightCm weightKg ftpWatts vo2Max publicProfile showAge showGender showHeight showWeight showFtp showVo2Max')
        .exec(),
      this.bikeModel.find({ ownerId: new Types.ObjectId(riderId) }).sort({ createdAt: -1 }).exec(),
      this.findPublicFeedbacksForHosts([riderId]),
      this.getRideBuddyStats(userId),
      this.getFriendshipStatus(userId, riderId),
    ]);

    if (!user) {
      throw new NotFoundException('Rider not found');
    }

    const riderStats = await this.getRiderStats(riderId);

    return toRiderProfileResponse(user, bikes, stats.get(riderId), feedbacks.get(riderId) ?? [], riderStats, friendshipStatus);
  }

  async findMyPublicFeedbacks(userId: string): Promise<RideFeedbackResponse[]> {
    const feedbacks = await this.findPublicFeedbacksForHosts([userId]);
    return feedbacks.get(userId) ?? [];
  }

  async findSavedRides(userId: string): Promise<RideDocument[]> {
    const user = await this.userModel.findById(userId).select('savedRideIds').exec();
    if (!user || !user.savedRideIds || user.savedRideIds.length === 0) return [];
    return this.rideModel
      .find({ _id: { $in: user.savedRideIds } })
      .populate('creatorId', 'name email')
      .sort({ date: 1 })
      .exec();
  }

  async isRideSaved(userId: string, rideId: string): Promise<{ saved: boolean }> {
    if (!Types.ObjectId.isValid(rideId)) {
      throw new NotFoundException('Ride not found');
    }
    const user = await this.userModel.findOne({ _id: userId, savedRideIds: new Types.ObjectId(rideId) }).select('_id').exec();
    return { saved: Boolean(user) };
  }

  async saveRide(userId: string, rideId: string): Promise<{ saved: true }> {
    if (!Types.ObjectId.isValid(rideId)) {
      throw new NotFoundException('Ride not found');
    }
    const ride = await this.rideModel.findById(rideId).select('_id').exec();
    if (!ride) throw new NotFoundException('Ride not found');
    await this.userModel.updateOne({ _id: userId }, { $addToSet: { savedRideIds: new Types.ObjectId(rideId) } }).exec();
    return { saved: true };
  }

  async unsaveRide(userId: string, rideId: string): Promise<{ saved: false }> {
    if (!Types.ObjectId.isValid(rideId)) {
      throw new NotFoundException('Ride not found');
    }
    await this.userModel.updateOne({ _id: userId }, { $pull: { savedRideIds: new Types.ObjectId(rideId) } }).exec();
    return { saved: false };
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
      completedBy: new Types.ObjectId(userId),
    };
    if (avgSpeed !== undefined) set.avgSpeedKph = avgSpeed;
    if (dto.effort !== undefined) set.effort = dto.effort;
    if (dto.feeling !== undefined) set.feeling = dto.feeling;
    const note = dto.notes?.trim();
    if (note) set.completionNote = note;

    const update: Record<string, unknown> = { $set: set };
    if (note && !isCreator) {
      update['$push'] = {
        feedbacks: {
          fromUserId: new Types.ObjectId(userId),
          hostId: ride.creatorId,
          note,
          effort: dto.effort,
          feeling: dto.feeling,
          createdAt: new Date(),
        },
      };
    }

    await this.rideModel.updateOne({ _id: rideId }, update).exec();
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

  private async getRideBuddyStats(userId: string): Promise<Map<string, { ridesTogether: number; kmTogether: number }>> {
    const oid = new Types.ObjectId(userId);
    const rides = await this.rideModel
      .find({
        completed: true,
        $or: [{ creatorId: oid }, { participants: oid }],
      })
      .select('creatorId participants distanceKm actualDistanceKm')
      .exec();

    const stats = new Map<string, { ridesTogether: number; kmTogether: number }>();
    for (const ride of rides) {
      const riderIds = new Set<string>([
        ride.creatorId.toString(),
        ...ride.participants.map((participant) => participant.toString()),
      ]);
      if (!riderIds.has(userId)) continue;

      const kmTogether = ride.actualDistanceKm ?? ride.distanceKm ?? 0;
      for (const riderId of riderIds) {
        if (riderId === userId) continue;
        const current = stats.get(riderId) ?? { ridesTogether: 0, kmTogether: 0 };
        current.ridesTogether += 1;
        current.kmTogether += kmTogether;
        stats.set(riderId, current);
      }
    }

    return stats;
  }

  private async getRiderStats(userId: string): Promise<{ rideCount: number; totalKm: number }> {
    const oid = new Types.ObjectId(userId);
    const rides = await this.rideModel
      .find({
        completed: true,
        $or: [{ creatorId: oid }, { participants: oid }],
      })
      .select('distanceKm actualDistanceKm')
      .exec();

    const totalKm = rides.reduce((sum, ride) => sum + (ride.actualDistanceKm ?? ride.distanceKm ?? 0), 0);
    return { rideCount: rides.length, totalKm: Math.round(totalKm) };
  }

  private async getFriendshipStatus(
    userId: string,
    riderId: string,
  ): Promise<'none' | 'pending_sent' | 'pending_received' | 'friends'> {
    const [user, rider] = await Promise.all([
      this.userModel.findById(userId).select('friendIds friendRequestIds').exec(),
      this.userModel.findById(riderId).select('friendIds friendRequestIds').exec(),
    ]);
    if (!user || !rider) return 'none';
    if (hasObjectId(user.friendIds, riderId)) return 'friends';
    if (hasObjectId(user.friendRequestIds, riderId)) return 'pending_received';
    if (hasObjectId(rider.friendRequestIds, userId)) return 'pending_sent';
    return 'none';
  }

  private async findPublicFeedbacksForHosts(hostIds: string[]): Promise<Map<string, RideFeedbackResponse[]>> {
    const objectIds = hostIds.map((id) => new Types.ObjectId(id));
    const rides = await this.rideModel
      .find({ 'feedbacks.hostId': { $in: objectIds } })
      .select('title feedbacks')
      .populate('feedbacks.fromUserId', 'name')
      .sort({ updatedAt: -1 })
      .exec();

    const fromUserIds = new Set<string>();
    for (const ride of rides) {
      for (const feedback of ride.feedbacks ?? []) {
        const fromUser = getUserRefInfo(feedback.fromUserId);
        if (fromUser.id && Types.ObjectId.isValid(fromUser.id)) {
          fromUserIds.add(fromUser.id);
        }
      }
    }

    const fromUsers = fromUserIds.size
      ? await this.userModel
          .find({ _id: { $in: Array.from(fromUserIds).map((id) => new Types.ObjectId(id)) } })
          .select('name')
          .exec()
      : [];
    const fromNameById = new Map(fromUsers.map((user) => [user._id.toString(), user.name]));

    const feedbacksByHost = new Map<string, RideFeedbackResponse[]>();
    for (const ride of rides) {
      for (const feedback of ride.feedbacks ?? []) {
        const hostId = feedback.hostId.toString();
        if (!hostIds.includes(hostId)) continue;
        const fromUser = getUserRefInfo(feedback.fromUserId);
        const list = feedbacksByHost.get(hostId) ?? [];
        list.push({
          id: `${ride._id.toString()}-${fromUser.id || 'unknown'}-${feedback.createdAt.getTime()}`,
          fromUserId: fromUser.id,
          fromName: fromUser.name ?? fromNameById.get(fromUser.id) ?? 'Unknown rider',
          rideTitle: ride.title,
          note: feedback.note,
          effort: feedback.effort ?? null,
          feeling: feedback.feeling ?? null,
          createdAt: feedback.createdAt,
        });
        feedbacksByHost.set(hostId, list);
      }
    }

    for (const [hostId, list] of feedbacksByHost) {
      feedbacksByHost.set(
        hostId,
        list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
      );
    }

    return feedbacksByHost;
  }
}

function toRideBuddyBike(bike: BikeDocument): RideBuddyBikeResponse {
  return {
    id: bike._id.toString(),
    name: bike.name,
    brand: bike.brand,
    model: bike.model,
    type: bike.type,
    image: bike.image,
  };
}

function toRiderProfileResponse(
  user: UserDocument,
  bikes: BikeDocument[] = [],
  stats?: { ridesTogether: number; kmTogether: number },
  feedbacks: RideFeedbackResponse[] = [],
  riderStats: { rideCount: number; totalKm: number } = { rideCount: 0, totalKm: 0 },
  friendshipStatus: 'none' | 'pending_sent' | 'pending_received' | 'friends' = 'none',
): RideBuddyResponse {
  const publicProfile = user.publicProfile ?? true;
  const bikeResponses = bikes.map(toRideBuddyBike);
  return {
    id: user._id.toString(),
    name: user.name,
    username: user.username ?? null,
    publicProfile,
    age: publicProfile && (user.showAge ?? true) ? user.age : null,
    gender: publicProfile && (user.showGender ?? true) ? user.gender : null,
    heightCm: publicProfile && (user.showHeight ?? true) ? user.heightCm : null,
    weightKg: publicProfile && (user.showWeight ?? true) ? user.weightKg : null,
    ftpWatts: publicProfile && (user.showFtp ?? true) ? user.ftpWatts : null,
    vo2Max: publicProfile && (user.showVo2Max ?? true) ? user.vo2Max : null,
    ridesTogether: stats?.ridesTogether ?? 0,
    kmTogether: Math.round(stats?.kmTogether ?? 0),
    rideCount: riderStats.rideCount,
    totalKm: riderStats.totalKm,
    friendshipStatus,
    bike: bikeResponses[0] ?? null,
    bikes: bikeResponses,
    feedbacks: publicProfile ? feedbacks : [],
  };
}

function hasObjectId(ids: Types.ObjectId[] | undefined, id: string): boolean {
  return Boolean(ids?.some((value) => value.toString() === id));
}

function getUserRefInfo(value: unknown): { id: string; name: string | null } {
  if (value instanceof Types.ObjectId) {
    return { id: value.toString(), name: null };
  }

  if (typeof value === 'string') {
    return { id: value, name: null };
  }

  if (!value || typeof value !== 'object') {
    return { id: '', name: null };
  }

  const ref = value as {
    _id?: unknown;
    id?: unknown;
    name?: unknown;
    toString?: () => string;
  };
  const id =
    stringifyObjectId(ref._id) ??
    (typeof ref.id === 'string' ? ref.id : null) ??
    stringifyObjectId(ref);
  const name = typeof ref.name === 'string' && ref.name.trim() ? ref.name.trim() : null;

  return { id: id ?? '', name };
}

function stringifyObjectId(value: unknown): string | null {
  if (value instanceof Types.ObjectId) {
    return value.toString();
  }

  if (typeof value === 'string') {
    return value;
  }

  if (value && typeof value === 'object' && 'toString' in value) {
    const stringValue = (value as { toString: () => string }).toString();
    return stringValue && stringValue !== '[object Object]' ? stringValue : null;
  }

  return null;
}
