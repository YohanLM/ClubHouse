import request from 'supertest';
import { PrismaClient } from '@prisma/client';
import { createApp } from '../src/api/app';
import { login, type Session } from '../src/services/login';
import { listClubs } from '../src/services/listClubs';
import { createAccount } from '../src/services/createAccount';
import { followClub } from '../src/services/followClub';
import { listFollowedClubs } from '../src/services/listFollowedClubs';
import { getCalendar } from '../src/services/getCalendar';

// The services have their own unit tests: here they are simulated so that
// only the HTTP layer (status codes, sessions, JSON) is tested.
jest.mock('../src/services/createAccount', () => ({ createAccount: jest.fn() }));
jest.mock('../src/services/login', () => ({
  ...jest.requireActual('../src/services/login'),
  login: jest.fn(),
}));
jest.mock('../src/services/listClubs', () => ({ listClubs: jest.fn() }));
jest.mock('../src/services/followClub', () => ({
  ...jest.requireActual('../src/services/followClub'),
  followClub: jest.fn(),
}));
jest.mock('../src/services/listFollowedClubs', () => ({ listFollowedClubs: jest.fn() }));
jest.mock('../src/services/getCalendar', () => ({ getCalendar: jest.fn() }));

const prisma = {} as PrismaClient;

const alice: Session = {
  accountId: 7,
  name: 'Alice Tremblay',
  email: 'alice.tremblay@mail.mcgill.ca',
  role: 'USER',
};

const clubs = [
  { id: 4, name: 'Debate Union', category: 'Academic' },
  { id: 2, name: 'Jazz Society', category: 'Arts' },
];

describe('HTTP API', () => {

  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    jest.resetAllMocks();
    app = createApp(prisma);
  });

  /** Logs in as Alice and returns the session token. */
  async function loginAsAlice(): Promise<string> {
    jest.mocked(login).mockResolvedValue({ success: true, message: 'Login successful', session: alice });
    const response = await request(app)
      .post('/login')
      .send({ email: alice.email, password: 'Passw0rd!23' });
    return response.body.token;
  }

  describe('POST /accounts', () => {

    const carla = {
      id: 9,
      name: 'Carla Gomez',
      email: 'carla.gomez@mail.mcgill.ca',
      role: 'USER',
      faculty: 'Engineering',
      studyYear: 'U2',
    };

    test('should return 201 with the created account', async () => {

      // Arrange
      jest.mocked(createAccount).mockResolvedValue({ success: true, message: 'Account created', account: carla });

      // Act
      const response = await request(app)
        .post('/accounts')
        .send({
          name: 'Carla Gomez',
          email: 'carla.gomez@mail.mcgill.ca',
          password: 'Passw0rd!23',
          faculty: ' Engineering ',
          studyYear: 'U2',
        });

      // Assert
      expect(response.status).toBe(201);
      expect(response.body).toEqual({ message: 'Account created', account: carla });
      expect(createAccount).toHaveBeenCalledWith(
        {
          name: 'Carla Gomez',
          email: 'carla.gomez@mail.mcgill.ca',
          password: 'Passw0rd!23',
          faculty: 'Engineering',
          studyYear: 'U2',
        },
        prisma,
      );
    });

    test('should send null for empty optional fields', async () => {

      // Arrange
      jest.mocked(createAccount).mockResolvedValue({ success: true, message: 'Account created', account: carla });

      // Act
      await request(app)
        .post('/accounts')
        .send({ name: 'Carla Gomez', email: carla.email, password: 'Passw0rd!23', faculty: '  ' });

      // Assert
      expect(createAccount).toHaveBeenCalledWith(
        expect.objectContaining({ faculty: null, studyYear: null }),
        prisma,
      );
    });

    test('should return 400 with the message when the information is invalid', async () => {

      // Arrange
      jest.mocked(createAccount).mockResolvedValue({ success: false, message: 'Password too weak' });

      // Act
      const response = await request(app)
        .post('/accounts')
        .send({ name: 'Carla Gomez', email: carla.email, password: 'abc' });

      // Assert
      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: 'Password too weak' });
    });

    test('should return 409 when the email is already registered', async () => {

      // Arrange
      jest.mocked(createAccount).mockResolvedValue({ success: false, message: 'Email already registered' });

      // Act
      const response = await request(app)
        .post('/accounts')
        .send({ name: 'Carla Gomez', email: carla.email, password: 'Passw0rd!23' });

      // Assert
      expect(response.status).toBe(409);
      expect(response.body).toEqual({ message: 'Email already registered' });
    });
  });

  describe('POST /login', () => {

    test('should return a token and the session when the credentials are valid', async () => {

      // Arrange
      jest.mocked(login).mockResolvedValue({ success: true, message: 'Login successful', session: alice });

      // Act
      const response = await request(app)
        .post('/login')
        .send({ email: alice.email, password: 'Passw0rd!23' });

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.token).toMatch(/^[0-9a-f]{64}$/);
      expect(response.body.session).toEqual(alice);
      expect(login).toHaveBeenCalledWith({ email: alice.email, password: 'Passw0rd!23' }, prisma);
    });

    test('should return 401 with the message when the credentials are wrong', async () => {

      // Arrange
      jest.mocked(login).mockResolvedValue({ success: false, message: 'Invalid email or password' });

      // Act
      const response = await request(app)
        .post('/login')
        .send({ email: alice.email, password: 'wrong' });

      // Assert
      expect(response.status).toBe(401);
      expect(response.body).toEqual({ message: 'Invalid email or password' });
    });

    test('should return 400 when a required field is missing', async () => {

      // Arrange
      jest.mocked(login).mockResolvedValue({ success: false, message: 'Email is required' });

      // Act
      const response = await request(app).post('/login').send({ password: 'Passw0rd!23' });

      // Assert
      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: 'Email is required' });
      expect(login).toHaveBeenCalledWith({ email: undefined, password: 'Passw0rd!23' }, prisma);
    });

    test('should ignore fields that are not strings', async () => {

      // Arrange
      jest.mocked(login).mockResolvedValue({ success: false, message: 'Email is required' });

      // Act
      await request(app).post('/login').send({ email: 42, password: ['Passw0rd!23'] });

      // Assert
      expect(login).toHaveBeenCalledWith({ email: undefined, password: undefined }, prisma);
    });

    test('should give each login a different token', async () => {

      // Act
      const first = await loginAsAlice();
      const second = await loginAsAlice();

      // Assert
      expect(first).not.toBe(second);
    });
  });

  describe('GET /clubs', () => {

    test('should list the clubs for the logged-in user of the token', async () => {

      // Arrange
      const token = await loginAsAlice();
      jest.mocked(listClubs).mockResolvedValue({ success: true, clubs });

      // Act
      const response = await request(app).get('/clubs').set('Authorization', `Bearer ${token}`);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body).toEqual({ clubs });
      expect(listClubs).toHaveBeenCalledWith({ actorId: alice.accountId }, prisma);
    });

    test('should return 401 Login required when no token is sent', async () => {

      // Arrange
      jest.mocked(listClubs).mockResolvedValue({ success: false, message: 'Login required' });

      // Act
      const response = await request(app).get('/clubs');

      // Assert
      expect(response.status).toBe(401);
      expect(response.body).toEqual({ message: 'Login required' });
      expect(listClubs).toHaveBeenCalledWith({ actorId: null }, prisma);
    });

    test('should treat an unknown token as not logged in', async () => {

      // Arrange
      jest.mocked(listClubs).mockResolvedValue({ success: false, message: 'Login required' });

      // Act
      await request(app).get('/clubs').set('Authorization', 'Bearer not-a-real-token');

      // Assert
      expect(listClubs).toHaveBeenCalledWith({ actorId: null }, prisma);
    });

    test('should only accept the token in a Bearer header', async () => {

      // Arrange
      const token = await loginAsAlice();
      jest.mocked(listClubs).mockResolvedValue({ success: false, message: 'Login required' });

      // Act
      await request(app).get('/clubs').set('Authorization', token);

      // Assert
      expect(listClubs).toHaveBeenCalledWith({ actorId: null }, prisma);
    });
  });

  describe('GET /follows', () => {

    test('should return the ids of the clubs followed by the logged-in user', async () => {

      // Arrange
      const token = await loginAsAlice();
      jest.mocked(listFollowedClubs).mockResolvedValue({ success: true, clubIds: [4, 2] });

      // Act
      const response = await request(app).get('/follows').set('Authorization', `Bearer ${token}`);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body).toEqual({ clubIds: [4, 2] });
      expect(listFollowedClubs).toHaveBeenCalledWith({ actorId: alice.accountId }, prisma);
    });

    test('should return 401 Login required when no token is sent', async () => {

      // Arrange
      jest.mocked(listFollowedClubs).mockResolvedValue({ success: false, message: 'Login required' });

      // Act
      const response = await request(app).get('/follows');

      // Assert
      expect(response.status).toBe(401);
      expect(response.body).toEqual({ message: 'Login required' });
      expect(listFollowedClubs).toHaveBeenCalledWith({ actorId: null }, prisma);
    });
  });

  describe('GET /events/calendar', () => {

    test('should return upcoming events with an optional date range', async () => {
      const token = await loginAsAlice();
      const events = [{ id: 3, title: 'Workshop' }];
      jest.mocked(getCalendar).mockResolvedValue({ success: true, events } as never);

      const response = await request(app)
        .get('/events/calendar?from=2026-11-15&to=2026-11-30')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ events });
      expect(getCalendar).toHaveBeenCalledWith(
        { actorId: alice.accountId, from: '2026-11-15', to: '2026-11-30', includeCancelled: false },
        prisma,
      );
    });

    test.each(['true', 'false'])('passes includeCancelled=%s to the calendar service', async value => {
      const token = await loginAsAlice();
      const events = [{ id: 3, status: 'CANCELLED', cancellationReason: 'Room unavailable' }];
      jest.mocked(getCalendar).mockResolvedValue({ success: true, events } as never);
      const response = await request(app)
        .get('/events/calendar?includeCancelled=' + value)
        .set('Authorization', `Bearer ${token}`);
      expect(response.status).toBe(200);
      expect(response.body).toEqual({ events });
      expect(getCalendar).toHaveBeenCalledWith(
        { actorId: alice.accountId, from: undefined, to: undefined, includeCancelled: value === 'true' },
        prisma,
      );
    });

    test.each([
      [401, 'Login required'],
      [400, 'Invalid date'],
      [400, 'End date must be after start date'],
    ])('should return %i for "%s"', async (status, message) => {
      jest.mocked(getCalendar).mockResolvedValue({ success: false, message } as never);

      const response = await request(app).get('/events/calendar');

      expect(response.status).toBe(status);
      expect(response.body).toEqual({ message });
    });
  });

  describe('POST /clubs/:clubId/follow', () => {

    test.each(['Club followed', 'Club already followed'] as const)(
      'should return 200 with "%s" and the follower count',
      async (message) => {

        // Arrange
        const token = await loginAsAlice();
        jest.mocked(followClub).mockResolvedValue({ success: true, message, clubId: 4, followerCount: 3 });

        // Act
        const response = await request(app)
          .post('/clubs/4/follow')
          .set('Authorization', `Bearer ${token}`);

        // Assert
        expect(response.status).toBe(200);
        expect(response.body).toEqual({ message, clubId: 4, followerCount: 3 });
        expect(followClub).toHaveBeenCalledWith({ actorId: alice.accountId, clubId: 4 }, prisma);
      },
    );

    test.each([
      ['Login required', 401],
      ['Club not found', 404],
      ['Club is inactive', 400],
    ] as const)('should return the message "%s" with status %i', async (message, status) => {

      // Arrange
      jest.mocked(followClub).mockResolvedValue({ success: false, message });

      // Act
      const response = await request(app).post('/clubs/4/follow');

      // Assert
      expect(response.status).toBe(status);
      expect(response.body).toEqual({ message });
    });

    test('should send a null actor when no token is sent', async () => {

      // Arrange
      jest.mocked(followClub).mockResolvedValue({ success: false, message: 'Login required' });

      // Act
      await request(app).post('/clubs/4/follow');

      // Assert
      expect(followClub).toHaveBeenCalledWith({ actorId: null, clubId: 4 }, prisma);
    });

    test.each(['abc', '0', '-1', '1.5', '007', '99999999999999999999'])(
      'should return 404 Club not found for the club id "%s" without calling the service',
      async (clubId) => {

        // Act
        const response = await request(app).post(`/clubs/${clubId}/follow`);

        // Assert
        expect(response.status).toBe(404);
        expect(response.body).toEqual({ message: 'Club not found' });
        expect(followClub).not.toHaveBeenCalled();
      },
    );
  });

  test('should answer the browser preflight request with the CORS headers', async () => {

    // Act
    const response = await request(app)
      .options('/clubs')
      .set('Origin', 'http://localhost:8081')
      .set('Access-Control-Request-Headers', 'authorization');

    // Assert
    expect(response.status).toBe(204);
    expect(response.headers['access-control-allow-origin']).toBe('*');
    expect(response.headers['access-control-allow-headers']).toContain('Authorization');
    expect(listClubs).not.toHaveBeenCalled();
  });

  test('should return 500 without details when a service fails unexpectedly', async () => {

    // Arrange
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.mocked(listClubs).mockRejectedValue(new Error('database is locked'));

    // Act
    const response = await request(app).get('/clubs');

    // Assert
    expect(response.status).toBe(500);
    expect(response.body).toEqual({ message: 'Something went wrong' });
    consoleError.mockRestore();
  });
});
