import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { HealthModule } from './health/health.module';
import { RidesModule } from './rides/rides.module';
import { AuthModule } from './auth/auth.module';
import { BikesModule } from './bikes/bikes.module';

@Module({
  imports: [
    // ConfigModule must be first — other modules depend on ConfigService
    ConfigModule.forRoot({
      isGlobal: true, // available in every module without re-importing
      envFilePath: '.env',
    }),

    // MongoDB Atlas connection — reads MONGODB_URI from .env via ConfigService
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        uri: configService.get<string>('MONGODB_URI'),
        maxPoolSize: 5, // Atlas M0 limit: 500 total; 5 is safe for single instance
        serverSelectionTimeoutMS: 5000, // fail fast if Atlas is unreachable
        socketTimeoutMS: 45000,
      }),
      inject: [ConfigService],
    }),

    HealthModule,
    RidesModule,
    AuthModule,
    BikesModule,
  ],
})
export class AppModule {}
