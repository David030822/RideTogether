import { Controller, Get } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';

@Controller('health')
export class HealthController {
  constructor(@InjectConnection() private connection: Connection) {}

  @Get()
  check() {
    const dbState =
      this.connection.readyState === 1 ? 'connected' : 'disconnected';
    return {
      status: 'ok',
      db: dbState,
      timestamp: new Date().toISOString(),
    };
  }
}
