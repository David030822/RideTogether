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
  Request,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { BikesService } from './bikes.service';
import { CreateBikeDto } from './dto/create-bike.dto';
import { UpdateBikeDto } from './dto/update-bike.dto';

@UseGuards(JwtAuthGuard)
@Controller('bikes')
export class BikesController {
  constructor(private readonly bikesService: BikesService) {}

  @Get()
  findMine(@Request() req: { user: { userId: string } }) {
    return this.bikesService.findMine(req.user.userId);
  }

  @Post()
  create(@Request() req: { user: { userId: string } }, @Body() dto: CreateBikeDto) {
    return this.bikesService.create(req.user.userId, dto);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Request() req: { user: { userId: string } }) {
    return this.bikesService.findOne(id, req.user.userId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Request() req: { user: { userId: string } },
    @Body() dto: UpdateBikeDto,
  ) {
    return this.bikesService.update(id, req.user.userId, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string, @Request() req: { user: { userId: string } }) {
    return this.bikesService.remove(id, req.user.userId);
  }
}
