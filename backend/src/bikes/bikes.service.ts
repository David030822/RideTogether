import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Bike, BikeDocument } from './schemas/bike.schema';
import { CreateBikeDto } from './dto/create-bike.dto';
import { UpdateBikeDto } from './dto/update-bike.dto';

@Injectable()
export class BikesService {
  constructor(@InjectModel(Bike.name) private bikeModel: Model<BikeDocument>) {}

  async create(ownerId: string, dto: CreateBikeDto): Promise<BikeDocument> {
    const bike = new this.bikeModel({
      ownerId: new Types.ObjectId(ownerId),
      name: dto.name,
      brand: dto.brand,
      model: dto.model,
      type: dto.type,
      frameMaterial: dto.frameMaterial ?? null,
      groupset: dto.groupset ?? null,
      shifting: dto.shifting ?? null,
      weightKg: dto.weightKg ?? null,
      image: dto.image ?? null,
    });
    return bike.save();
  }

  async findMine(ownerId: string): Promise<BikeDocument[]> {
    return this.bikeModel
      .find({ ownerId: new Types.ObjectId(ownerId) })
      .sort({ createdAt: -1 })
      .exec();
  }

  async findOne(id: string, ownerId: string): Promise<BikeDocument> {
    const bike = await this.bikeModel.findById(id).exec();
    if (!bike) throw new NotFoundException('Bike not found');
    if (bike.ownerId.toString() !== ownerId) {
      throw new ForbiddenException('Not your bike');
    }
    return bike;
  }

  async update(id: string, ownerId: string, dto: UpdateBikeDto): Promise<BikeDocument> {
    const bike = await this.findOne(id, ownerId);
    const set: Record<string, unknown> = {};
    if (dto.name !== undefined) set.name = dto.name;
    if (dto.brand !== undefined) set.brand = dto.brand;
    if (dto.model !== undefined) set.model = dto.model;
    if (dto.type !== undefined) set.type = dto.type;
    if (dto.frameMaterial !== undefined) set.frameMaterial = dto.frameMaterial;
    if (dto.groupset !== undefined) set.groupset = dto.groupset;
    if (dto.shifting !== undefined) set.shifting = dto.shifting;
    if (dto.weightKg !== undefined) set.weightKg = dto.weightKg;
    if (dto.image !== undefined) set.image = dto.image;
    await this.bikeModel.updateOne({ _id: bike._id }, { $set: set }).exec();
    return this.findOne(id, ownerId);
  }

  async remove(id: string, ownerId: string): Promise<void> {
    const bike = await this.findOne(id, ownerId);
    await this.bikeModel.deleteOne({ _id: bike._id }).exec();
  }
}
