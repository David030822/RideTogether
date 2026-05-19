import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RidesService } from './rides.service';
import { CreateRideDto } from './dto/create-ride.dto';
import { UpdateRideDto } from './dto/update-ride.dto';
import { CompleteRideDto } from './dto/complete-ride.dto';
import { NearbyQueryDto } from './dto/nearby-query.dto';

@UseGuards(JwtAuthGuard)
@Controller('rides')
export class RidesController {
  constructor(private readonly ridesService: RidesService) {}

  @Post()
  create(@Request() req: { user: { userId: string } }, @Body() dto: CreateRideDto) {
    return this.ridesService.create(req.user.userId, dto);
  }

  @Get('nearby')
  findNearby(@Query() query: NearbyQueryDto) {
    return this.ridesService.findNearby(query);
  }

  @Get('my')
  findMy(@Request() req: { user: { userId: string } }) {
    return this.ridesService.findMyRides(req.user.userId);
  }

  @Get('buddies')
  findBuddies(@Request() req: { user: { userId: string } }) {
    return this.ridesService.findRideBuddies(req.user.userId);
  }

  @Get('buddies/:buddyId')
  findBuddy(@Param('buddyId') buddyId: string, @Request() req: { user: { userId: string } }) {
    return this.ridesService.findRideBuddy(req.user.userId, buddyId);
  }

  @Get('riders/:riderId')
  findRider(@Param('riderId') riderId: string, @Request() req: { user: { userId: string } }) {
    return this.ridesService.findRiderProfile(req.user.userId, riderId);
  }

  @Get('feedbacks/me')
  findMyFeedbacks(@Request() req: { user: { userId: string } }) {
    return this.ridesService.findMyPublicFeedbacks(req.user.userId);
  }

  @Get('saved')
  findSaved(@Request() req: { user: { userId: string } }) {
    return this.ridesService.findSavedRides(req.user.userId);
  }

  @Get(':id/saved')
  isSaved(@Param('id') id: string, @Request() req: { user: { userId: string } }) {
    return this.ridesService.isRideSaved(req.user.userId, id);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.ridesService.findById(id);
  }

  @Post(':id/save')
  @HttpCode(HttpStatus.OK)
  saveRide(@Param('id') id: string, @Request() req: { user: { userId: string } }) {
    return this.ridesService.saveRide(req.user.userId, id);
  }

  @Delete(':id/save')
  @HttpCode(HttpStatus.OK)
  unsaveRide(@Param('id') id: string, @Request() req: { user: { userId: string } }) {
    return this.ridesService.unsaveRide(req.user.userId, id);
  }

  @Post(':id/join')
  @HttpCode(HttpStatus.OK)
  joinRide(@Param('id') id: string, @Request() req: { user: { userId: string } }) {
    return this.ridesService.joinRide(id, req.user.userId);
  }

  @Delete(':id/join')
  @HttpCode(HttpStatus.OK)
  leaveRide(@Param('id') id: string, @Request() req: { user: { userId: string } }) {
    return this.ridesService.leaveRide(id, req.user.userId);
  }

  @Patch(':id/complete')
  @HttpCode(HttpStatus.OK)
  completeRide(@Param('id') id: string, @Request() req: { user: { userId: string } }, @Body() dto: CompleteRideDto) {
    return this.ridesService.completeRide(id, req.user.userId, dto);
  }

  @Patch(':id/miss')
  @HttpCode(HttpStatus.OK)
  missRide(@Param('id') id: string, @Request() req: { user: { userId: string } }) {
    return this.ridesService.markMissed(id, req.user.userId);
  }

  @Patch(':id')
  updateRide(@Param('id') id: string, @Request() req: { user: { userId: string } }, @Body() dto: UpdateRideDto) {
    return this.ridesService.updateRide(id, req.user.userId, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteRide(@Param('id') id: string, @Request() req: { user: { userId: string } }) {
    return this.ridesService.deleteRide(id, req.user.userId);
  }
}
