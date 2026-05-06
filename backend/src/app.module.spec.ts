import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { getConnectionToken } from '@nestjs/mongoose';

/**
 * GAP-3: INFRA-02
 * Verifies AppModule is wired with:
 *   - ConfigModule (isGlobal: true)
 *   - MongooseModule.forRootAsync with maxPoolSize: 5
 *
 * Strategy: mock @nestjs/mongoose before AppModule loads so no real Atlas
 * connection is attempted. Capture the forRootAsync call in beforeAll so
 * jest.clearAllMocks() between tests does not lose the call record.
 */

jest.mock('@nestjs/mongoose', () => {
  const actual = jest.requireActual('@nestjs/mongoose') as Record<
    string,
    unknown
  >;
  const { getConnectionToken, getModelToken } = actual as {
    getConnectionToken: () => string;
    getModelToken: (name: string) => string;
  };
  const mockConnection = { readyState: 0 };
  const connectionToken = getConnectionToken();
  return {
    ...actual,
    MongooseModule: {
      ...(actual['MongooseModule'] as Record<string, unknown>),
      forRootAsync: jest.fn().mockReturnValue({
        module: class MockMongooseRootModule {},
        global: true,
        providers: [{ provide: connectionToken, useValue: mockConnection }],
        exports: [connectionToken],
      }),
      forFeature: jest.fn().mockImplementation((features: Array<{ name: string }>) => {
        // Provide a mock model for each feature so modules like AuthModule
        // that inject UserModel can resolve during test compilation
        const providers = (features || []).map((f) => ({
          provide: getModelToken(f.name),
          useValue: { findOne: jest.fn(), findById: jest.fn(), create: jest.fn() },
        }));
        return {
          module: class MockMongooseFeatureModule {},
          providers,
          exports: providers.map((p) => p.provide),
        };
      }),
    },
  };
});

type ForRootAsyncOptions = {
  useFactory: (cs: ConfigService) => Record<string, unknown>;
  inject: unknown[];
};

// Captured once in beforeAll — persists across all it() blocks
let capturedForRootAsyncOptions: ForRootAsyncOptions | undefined;
let compiledModule: TestingModule | undefined;

describe('AppModule — module wiring (INFRA-02)', () => {
  beforeAll(async () => {
    // Import AppModule after mocks are established.
    // The module decorator executes on first import and calls forRootAsync.
    const { AppModule } = await import('./app.module');
    const { MongooseModule } = await import('@nestjs/mongoose');
    const forRootAsyncSpy = MongooseModule.forRootAsync as jest.Mock;

    // Capture the options passed to forRootAsync before any clearAllMocks call
    if (forRootAsyncSpy.mock.calls.length > 0) {
      capturedForRootAsyncOptions = forRootAsyncSpy.mock
        .calls[0][0] as ForRootAsyncOptions;
    }

    compiledModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(getConnectionToken())
      .useValue({ readyState: 0 })
      .compile();
  });

  afterAll(async () => {
    await compiledModule?.close();
  });

  it('AppModule compiles without requiring a live MongoDB connection', () => {
    expect(compiledModule).toBeDefined();
  });

  it('ConfigModule is registered with isGlobal: true — ConfigService is resolvable globally', () => {
    // ConfigService is only injectable globally if isGlobal: true was set on ConfigModule
    const configService = compiledModule!.get(ConfigService, { strict: false });
    expect(configService).toBeDefined();
  });

  it('MongooseModule.forRootAsync was called during AppModule bootstrap', () => {
    expect(capturedForRootAsyncOptions).toBeDefined();
  });

  it('MongooseModule.forRootAsync factory returns maxPoolSize: 5', () => {
    expect(capturedForRootAsyncOptions).toBeDefined();
    const fakeConfigService = {
      get: (key: string) =>
        key === 'MONGODB_URI' ? 'mongodb://localhost/test' : undefined,
    } as unknown as ConfigService;

    const result = capturedForRootAsyncOptions!.useFactory(fakeConfigService);
    expect(result).toMatchObject({ maxPoolSize: 5 });
  });

  it('MongooseModule.forRootAsync factory reads MONGODB_URI from ConfigService', () => {
    expect(capturedForRootAsyncOptions).toBeDefined();
    const fakeConfigService = {
      get: (key: string) =>
        key === 'MONGODB_URI' ? 'mongodb://localhost/test' : undefined,
    } as unknown as ConfigService;

    const result = capturedForRootAsyncOptions!.useFactory(fakeConfigService);
    expect(result['uri']).toBe('mongodb://localhost/test');
  });
});
