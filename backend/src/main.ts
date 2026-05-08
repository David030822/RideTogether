import { NestFactory, HttpAdapterHost } from '@nestjs/core';
import { Logger, ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import mongoose from 'mongoose';

async function bootstrap() {
  const logger = new Logger('Bootstrap');

  const app = await NestFactory.create(AppModule, {
    logger: ['log', 'error', 'warn', 'debug'],
  });

  app.enableCors({
    origin: true,
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Log every incoming request
  const httpAdapter = app.getHttpAdapter().getInstance() as {
    use: (fn: (req: { method: string; url: string }, res: { on: (event: string, cb: () => void) => void; statusCode: number }, next: () => void) => void) => void;
  };
  httpAdapter.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      const ms = Date.now() - start;
      logger.log(`${req.method} ${req.url} ${res.statusCode} +${ms}ms`);
    });
    next();
  });

  mongoose.connection.on('connected', () => {
    logger.log('MongoDB Atlas connected');
  });
  mongoose.connection.on('error', (err: Error) => {
    logger.error(`MongoDB error: ${err.message}`);
  });

  const port = process.env.PORT ?? 3000;
  await app.listen(port);
  logger.log(`RideTogether API on :${port}`);
}
bootstrap();
