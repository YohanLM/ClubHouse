// Demo data (T093, T108): the follows and RSVPs must respect the rules of the
// services and leave every ID_020 scenario possible in the sprint demo.
import type { PrismaClient } from '@prisma/client';
import {
  DEMO_ACCOUNTS,
  DEMO_CLUBS,
  DEMO_EVENTS,
  DEMO_FOLLOWS,
  DEMO_RSVPS,
  seedDemoData,
} from '../prisma/demoData';
import { followClub } from '../src/services/followClub';
import { rsvpToEvent } from '../src/services/rsvpToEvent';

jest.mock('bcryptjs', () => ({ __esModule: true, default: { hash: async () => 'hash' } }));
jest.mock('../src/services/followClub', () => ({ followClub: jest.fn() }));
jest.mock('../src/services/rsvpToEvent', () => ({ rsvpToEvent: jest.fn() }));

const ALICE = 'alice.tremblay@mail.mcgill.ca';
const emails = DEMO_ACCOUNTS.map(account => account.email);

function findEvent(clubName: string, title: string) {
  return DEMO_EVENTS.find(event => event.clubName === clubName && event.title === title);
}

function attendees(title: string) {
  return DEMO_RSVPS.filter(r => r.title === title && r.response === 'ATTENDING').map(r => r.email);
}

describe('demo follows', () => {
  test.each(DEMO_FOLLOWS)('$email can follow $clubName', ({ email, clubName }) => {
    expect(emails).toContain(email);
    expect(DEMO_CLUBS.find(club => club.name === clubName)?.status).toBe('ACTIVE');
  });

  test('has no duplicates', () => {
    const keys = DEMO_FOLLOWS.map(f => `${f.email}/${f.clubName}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  test('Alice follows Debate Union only', () => {
    expect(DEMO_FOLLOWS.filter(f => f.email === ALICE).map(f => f.clubName)).toEqual(['Debate Union']);
  });
});

describe('demo RSVPs', () => {
  test.each(DEMO_RSVPS)('$email can RSVP to $title', ({ email, clubName, title }) => {
    const event = findEvent(clubName, title);
    expect(emails).toContain(email);
    expect(event?.status).toBe('SCHEDULED');
    expect(event?.inDays).toBeGreaterThanOrEqual(0);
  });

  test('has no duplicates', () => {
    const keys = DEMO_RSVPS.map(r => `${r.email}/${r.clubName}/${r.title}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  test('never exceeds a capacity', () => {
    for (const event of DEMO_EVENTS) {
      expect(attendees(event.title).length).toBeLessThanOrEqual(event.capacity ?? Infinity);
    }
  });

  test('Robotics Workshop has no RSVP (Normal Flow)', () => {
    expect(DEMO_RSVPS.filter(r => r.title === 'Robotics Workshop')).toEqual([]);
  });

  test('Alice is the only attendee of Debate Finals (Alternate Flow)', () => {
    expect(attendees('Debate Finals')).toEqual([ALICE]);
  });

  test('Arduino Hack Night is full without Alice (Error Flow)', () => {
    expect(attendees('Arduino Hack Night')).toHaveLength(
      findEvent('Robotics Club', 'Arduino Hack Night')!.capacity!,
    );
    expect(attendees('Arduino Hack Night')).not.toContain(ALICE);
  });
});

describe('seedDemoData', () => {
  function fakePrisma(existingRsvp: object | null = null) {
    let id = 0;
    return {
      account: { upsert: async (args: { create: { email: string } }) => ({ id: ++id, email: args.create.email }) },
      club: { upsert: async (args: { create: { name: string } }) => ({ id: ++id, name: args.create.name }) },
      event: { findFirst: async () => null, create: async () => ({ id: ++id }) },
      rSVP: { findUnique: async () => existingRsvp },
    } as unknown as PrismaClient;
  }

  beforeEach(() => {
    jest.resetAllMocks();
    jest.mocked(followClub).mockResolvedValue({ success: true, message: 'Club followed', clubId: 1, followerCount: 1 });
    jest.mocked(rsvpToEvent).mockResolvedValue({ success: true, message: 'RSVP saved', eventId: 1, response: 'ATTENDING', attendeeCount: 1 });
  });

  test('adds every follow and RSVP, with the seed date as the current date', async () => {
    const summary = await seedDemoData(fakePrisma(), '2026-11-30');

    expect(summary.followsCreated).toBe(DEMO_FOLLOWS.length);
    expect(summary.rsvpsCreated).toBe(DEMO_RSVPS.length);
    const [input, , clock] = jest.mocked(rsvpToEvent).mock.calls[0];
    expect(input).toEqual({
      // Ids are given in order: accounts, clubs, then events
      actorId: emails.indexOf(ALICE) + 1,
      eventId: DEMO_ACCOUNTS.length + DEMO_CLUBS.length
        + DEMO_EVENTS.findIndex(event => event.title === 'Debate Finals') + 1,
      response: 'ATTENDING',
    });
    expect(clock!().toISOString()).toBe('2026-11-30T17:00:00.000Z');
  });

  test('keeps existing RSVPs and does not count existing follows', async () => {
    jest.mocked(followClub).mockResolvedValue({ success: true, message: 'Club already followed', clubId: 1, followerCount: 1 });

    const summary = await seedDemoData(fakePrisma({ response: 'NOT_ATTENDING' }), '2026-11-30');

    expect(summary).toMatchObject({ followsCreated: 0, rsvpsCreated: 0 });
    expect(rsvpToEvent).not.toHaveBeenCalled();
  });

  test('leaves out the follows and RSVPs the services reject', async () => {
    jest.mocked(followClub).mockResolvedValue({ success: false, message: 'Club is inactive' });
    jest.mocked(rsvpToEvent).mockResolvedValue({ success: false, message: 'Event is full' });

    const summary = await seedDemoData(fakePrisma(), '2026-11-30');

    expect(summary).toMatchObject({ followsCreated: 0, rsvpsCreated: 0 });
  });
});
