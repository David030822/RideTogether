import { Test, TestingModule } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import { HealthController } from './health.controller';

describe('HealthController', () => {
  let controller: HealthController;
  let mockConnection: { readyState: number };

  beforeEach(async () => {
    mockConnection = { readyState: 0 };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: getConnectionToken(),
          useValue: mockConnection,
        },
      ],
    }).compile();

    controller = module.get<HealthController>(HealthController);
  });

  it('returns status ok in every response', () => {
    const result = controller.check();
    expect(result.status).toBe('ok');
  });

  it('returns db as "connected" when mongoose readyState is 1', () => {
    mockConnection.readyState = 1;
    const result = controller.check();
    expect(result.db).toBe('connected');
  });

  it('returns db as "disconnected" when mongoose readyState is 0', () => {
    mockConnection.readyState = 0;
    const result = controller.check();
    expect(result.db).toBe('disconnected');
  });

  it('returns db as "disconnected" when mongoose readyState is 2 (connecting)', () => {
    mockConnection.readyState = 2;
    const result = controller.check();
    expect(result.db).toBe('disconnected');
  });

  it('returns a valid ISO 8601 timestamp', () => {
    const before = new Date();
    const result = controller.check();
    const after = new Date();

    const ts = new Date(result.timestamp);
    expect(result.timestamp).toBe(ts.toISOString());
    expect(ts.getTime()).toBeGreaterThanOrEqual(before.getTime());
    expect(ts.getTime()).toBeLessThanOrEqual(after.getTime());
  });

  it('response matches the full required shape { status, db, timestamp }', () => {
    mockConnection.readyState = 1;
    const result = controller.check();
    expect(result).toMatchObject({
      status: 'ok',
      db: 'connected',
    });
    expect(typeof result.timestamp).toBe('string');
    expect(result.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
  });
});
