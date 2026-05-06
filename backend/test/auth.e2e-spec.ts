import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { Connection } from 'mongoose';
import { getConnectionToken } from '@nestjs/mongoose';

describe('Auth (e2e)', () => {
  let app: INestApplication;
  let mongoConnection: Connection;
  let token: string;

  const testEmail = `e2e-test-${Date.now()}@example.com`;
  const testPassword = 'TestPassword123';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();

    mongoConnection = moduleFixture.get<Connection>(getConnectionToken());
  });

  afterAll(async () => {
    // Clean up test users
    await mongoConnection.collection('users').deleteMany({
      email: { $regex: /^e2e-test-/ },
    });
    await app.close();
  });

  // SC-1: POST /auth/register with valid email and password creates user and returns JWT
  it('POST /auth/register with valid email and password creates user and returns JWT', async () => {
    const res = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: testEmail, password: testPassword })
      .expect(201);

    expect(res.body).toHaveProperty('token');
    expect(typeof res.body.token).toBe('string');
    // JWT has 3 parts separated by dots
    expect(res.body.token.split('.').length).toBe(3);
  });

  // SC-2: POST /auth/register with duplicate email returns 409
  it('POST /auth/register with duplicate email returns 409', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: testEmail, password: testPassword })
      .expect(409);
  });

  // SC-3: POST /auth/login with correct credentials returns JWT
  it('POST /auth/login with correct credentials returns JWT', async () => {
    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: testEmail, password: testPassword })
      .expect(200);

    expect(res.body).toHaveProperty('token');
    expect(typeof res.body.token).toBe('string');
    token = res.body.token;
  });

  // SC-4: POST /auth/login with wrong credentials returns 401
  it('POST /auth/login with wrong credentials returns 401', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: testEmail, password: 'WrongPassword999' })
      .expect(401);
  });

  // SC-5a: GET /auth/me with valid Bearer token returns user profile
  it('GET /auth/me with valid Bearer token returns user profile', async () => {
    const res = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(res.body).toHaveProperty('id');
    expect(res.body).toHaveProperty('email');
    expect(res.body).toHaveProperty('name');
    expect(res.body).toHaveProperty('createdAt');
    expect(res.body.email).toBe(testEmail);

    // D-03: sensitive fields must not be exposed
    expect(res.body).not.toHaveProperty('passwordHash');
    expect(res.body).not.toHaveProperty('googleId');
    expect(res.body).not.toHaveProperty('appleId');
    expect(res.body).not.toHaveProperty('__v');
    expect(res.body).not.toHaveProperty('updatedAt');
  });

  // SC-5b: GET /auth/me without token returns 401
  it('GET /auth/me without token returns 401', async () => {
    await request(app.getHttpServer()).get('/auth/me').expect(401);
  });

  // Validation: POST /auth/register with invalid email returns 400
  it('POST /auth/register with invalid email returns 400', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'not-an-email', password: testPassword })
      .expect(400);
  });

  // Validation: POST /auth/register with short password returns 400
  it('POST /auth/register with short password returns 400', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'valid@test.com', password: '123' })
      .expect(400);
  });

  // SC-Phase6-1: POST /auth/google with empty body returns 400
  it('POST /auth/google with empty body returns 400', async () => {
    await request(app.getHttpServer())
      .post('/auth/google')
      .send({})
      .expect(400);
  });

  // SC-Phase6-2: POST /auth/google with non-string idToken returns 400
  it('POST /auth/google with non-string idToken returns 400', async () => {
    await request(app.getHttpServer())
      .post('/auth/google')
      .send({ idToken: 123 })
      .expect(400);
  });

  // SC-Phase6-3: POST /auth/google with invalid idToken returns 401
  it('POST /auth/google with invalid idToken returns 401', async () => {
    await request(app.getHttpServer())
      .post('/auth/google')
      .send({ idToken: 'definitely-not-a-real-google-token' })
      .expect(401);
  });
});
