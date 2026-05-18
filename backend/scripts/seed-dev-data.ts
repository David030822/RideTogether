import * as bcrypt from 'bcrypt';
import * as fs from 'fs';
import * as path from 'path';
import mongoose, { Types } from 'mongoose';
import { Bike, BikeSchema, BikeType } from '../src/bikes/schemas/bike.schema';
import { Ride, RideSchema, RideType } from '../src/rides/schemas/ride.schema';
import { User, UserSchema } from '../src/auth/schemas/user.schema';

type City = {
  name: string;
  country: string;
  lat: number;
  lng: number;
};

type UserSeed = {
  email: string;
  passwordHash: string;
  googleId: null;
  appleId: null;
  name: string;
  username: string;
  age: number;
  gender: 'male' | 'female' | 'other';
  heightCm: number;
  weightKg: number;
  city: City;
};

const SEED_EMAIL_DOMAIN = 'seed.ridetogether.dev';
const DEFAULT_USER_COUNT = 40;
const DEFAULT_PASSWORD = 'Password123!';

const firstNames = [
  'Alex',
  'Mara',
  'Luca',
  'Sofia',
  'Matei',
  'Elena',
  'Niko',
  'Clara',
  'Andrei',
  'Ines',
  'Jonas',
  'Amelie',
  'Tomas',
  'Freya',
  'Marco',
  'Anika',
  'Hugo',
  'Lena',
  'Oskar',
  'Nadia',
  'Victor',
  'Iris',
  'Radu',
  'Eva',
  'Milan',
  'Greta',
  'Dario',
  'Alina',
  'Noah',
  'Bianca',
  'Emil',
  'Sara',
  'Theo',
  'Mina',
  'Pavel',
  'Laura',
  'Felix',
  'Diana',
  'Ivan',
  'Carmen',
  'Leo',
  'Ada',
  'David',
  'Mia',
  'Vlad',
  'Nora',
  'Paul',
  'Tara',
  'Simon',
  'Olivia',
];

const lastNames = [
  'Popescu',
  'Ionescu',
  'Muller',
  'Schneider',
  'Dubois',
  'Martin',
  'Rossi',
  'Bianchi',
  'Garcia',
  'Fernandez',
  'Novak',
  'Horvath',
  'Kowalski',
  'Nowak',
  'Jensen',
  'Larsen',
  'Van Dijk',
  'De Vries',
  'Silva',
  'Costa',
  'Petrov',
  'Ivanov',
  'Smith',
  'Brown',
  'Nielsen',
  'Virtanen',
];

const cities: City[] = [
  { name: 'Bucharest', country: 'Romania', lat: 44.4268, lng: 26.1025 },
  { name: 'Cluj-Napoca', country: 'Romania', lat: 46.7712, lng: 23.6236 },
  { name: 'Brasov', country: 'Romania', lat: 45.6427, lng: 25.5887 },
  { name: 'Budapest', country: 'Hungary', lat: 47.4979, lng: 19.0402 },
  { name: 'Vienna', country: 'Austria', lat: 48.2082, lng: 16.3738 },
  { name: 'Prague', country: 'Czechia', lat: 50.0755, lng: 14.4378 },
  { name: 'Berlin', country: 'Germany', lat: 52.52, lng: 13.405 },
  { name: 'Hamburg', country: 'Germany', lat: 53.5511, lng: 9.9937 },
  { name: 'Cologne', country: 'Germany', lat: 50.9375, lng: 6.9603 },
  { name: 'Frankfurt', country: 'Germany', lat: 50.1109, lng: 8.6821 },
  { name: 'Munich', country: 'Germany', lat: 48.1351, lng: 11.582 },
  { name: 'Amsterdam', country: 'Netherlands', lat: 52.3676, lng: 4.9041 },
  { name: 'Rotterdam', country: 'Netherlands', lat: 51.9244, lng: 4.4777 },
  { name: 'Brussels', country: 'Belgium', lat: 50.8476, lng: 4.3572 },
  { name: 'Antwerp', country: 'Belgium', lat: 51.2194, lng: 4.4025 },
  { name: 'Paris', country: 'France', lat: 48.8566, lng: 2.3522 },
  { name: 'Lyon', country: 'France', lat: 45.764, lng: 4.8357 },
  { name: 'Marseille', country: 'France', lat: 43.2965, lng: 5.3698 },
  { name: 'Nice', country: 'France', lat: 43.7102, lng: 7.262 },
  { name: 'Bordeaux', country: 'France', lat: 44.8378, lng: -0.5792 },
  { name: 'Barcelona', country: 'Spain', lat: 41.3874, lng: 2.1686 },
  { name: 'Madrid', country: 'Spain', lat: 40.4168, lng: -3.7038 },
  { name: 'Valencia', country: 'Spain', lat: 39.4699, lng: -0.3763 },
  { name: 'Seville', country: 'Spain', lat: 37.3891, lng: -5.9845 },
  { name: 'Bilbao', country: 'Spain', lat: 43.263, lng: -2.935 },
  { name: 'Lisbon', country: 'Portugal', lat: 38.7223, lng: -9.1393 },
  { name: 'Porto', country: 'Portugal', lat: 41.1579, lng: -8.6291 },
  { name: 'Milan', country: 'Italy', lat: 45.4642, lng: 9.19 },
  { name: 'Rome', country: 'Italy', lat: 41.9028, lng: 12.4964 },
  { name: 'Turin', country: 'Italy', lat: 45.0703, lng: 7.6869 },
  { name: 'Florence', country: 'Italy', lat: 43.7696, lng: 11.2558 },
  { name: 'Naples', country: 'Italy', lat: 40.8518, lng: 14.2681 },
  { name: 'Zurich', country: 'Switzerland', lat: 47.3769, lng: 8.5417 },
  { name: 'Geneva', country: 'Switzerland', lat: 46.2044, lng: 6.1432 },
  { name: 'Ljubljana', country: 'Slovenia', lat: 46.0569, lng: 14.5058 },
  { name: 'Zagreb', country: 'Croatia', lat: 45.815, lng: 15.9819 },
  { name: 'Bratislava', country: 'Slovakia', lat: 48.1486, lng: 17.1077 },
  { name: 'Warsaw', country: 'Poland', lat: 52.2297, lng: 21.0122 },
  { name: 'Krakow', country: 'Poland', lat: 50.0647, lng: 19.945 },
  { name: 'Copenhagen', country: 'Denmark', lat: 55.6761, lng: 12.5683 },
  { name: 'Stockholm', country: 'Sweden', lat: 59.3293, lng: 18.0686 },
  { name: 'Helsinki', country: 'Finland', lat: 60.1699, lng: 24.9384 },
  { name: 'Oslo', country: 'Norway', lat: 59.9139, lng: 10.7522 },
  { name: 'Tallinn', country: 'Estonia', lat: 59.437, lng: 24.7536 },
  { name: 'Riga', country: 'Latvia', lat: 56.9496, lng: 24.1052 },
  { name: 'Vilnius', country: 'Lithuania', lat: 54.6872, lng: 25.2797 },
  { name: 'Dublin', country: 'Ireland', lat: 53.3498, lng: -6.2603 },
  { name: 'London', country: 'United Kingdom', lat: 51.5072, lng: -0.1276 },
  { name: 'Manchester', country: 'United Kingdom', lat: 53.4808, lng: -2.2426 },
  { name: 'Bristol', country: 'United Kingdom', lat: 51.4545, lng: -2.5879 },
  { name: 'Edinburgh', country: 'United Kingdom', lat: 55.9533, lng: -3.1883 },
  { name: 'Athens', country: 'Greece', lat: 37.9838, lng: 23.7275 },
  { name: 'Sofia', country: 'Bulgaria', lat: 42.6977, lng: 23.3219 },
  { name: 'Belgrade', country: 'Serbia', lat: 44.7866, lng: 20.4489 },
];

const bikeCatalog: Array<{
  brand: string;
  model: string;
  type: BikeType;
  frameMaterial: string;
  groupset: string;
  shifting: string;
  weightKg: number;
}> = [
  {
    brand: 'Trek',
    model: 'Domane AL 4',
    type: 'road',
    frameMaterial: 'Aluminum',
    groupset: 'Shimano Tiagra',
    shifting: 'Mechanical',
    weightKg: 10.2,
  },
  {
    brand: 'Specialized',
    model: 'Roubaix SL8',
    type: 'road',
    frameMaterial: 'Carbon',
    groupset: 'Shimano 105 Di2',
    shifting: 'Electronic',
    weightKg: 8.9,
  },
  {
    brand: 'Canyon',
    model: 'Grail CF SL',
    type: 'gravel',
    frameMaterial: 'Carbon',
    groupset: 'SRAM Rival XPLR',
    shifting: 'Electronic',
    weightKg: 9.3,
  },
  {
    brand: 'Giant',
    model: 'Revolt 1',
    type: 'gravel',
    frameMaterial: 'Aluminum',
    groupset: 'Shimano GRX',
    shifting: 'Mechanical',
    weightKg: 10.1,
  },
  {
    brand: 'Santa Cruz',
    model: 'Chameleon',
    type: 'mtb',
    frameMaterial: 'Aluminum',
    groupset: 'SRAM NX Eagle',
    shifting: 'Mechanical',
    weightKg: 13.8,
  },
  {
    brand: 'Cube',
    model: 'Reaction Hybrid Pro',
    type: 'e-bike',
    frameMaterial: 'Aluminum',
    groupset: 'Shimano Deore',
    shifting: 'Mechanical',
    weightKg: 23.4,
  },
  {
    brand: 'Cannondale',
    model: 'Topstone 2',
    type: 'gravel',
    frameMaterial: 'Aluminum',
    groupset: 'Shimano GRX 400',
    shifting: 'Mechanical',
    weightKg: 10.5,
  },
  {
    brand: 'BMC',
    model: 'Roadmachine Five',
    type: 'road',
    frameMaterial: 'Carbon',
    groupset: 'Shimano 105',
    shifting: 'Mechanical',
    weightKg: 8.7,
  },
  {
    brand: 'Scott',
    model: 'Scale 940',
    type: 'mtb',
    frameMaterial: 'Aluminum',
    groupset: 'SRAM SX Eagle',
    shifting: 'Mechanical',
    weightKg: 12.9,
  },
  {
    brand: 'Orbea',
    model: 'Gain D30',
    type: 'e-bike',
    frameMaterial: 'Aluminum',
    groupset: 'Shimano 105',
    shifting: 'Mechanical',
    weightKg: 14.1,
  },
];

const rideTemplates: Record<RideType, string[]> = {
  ROAD: ['Tempo loop', 'Coffee spin', 'Sunrise road ride', 'Endurance miles'],
  GRAVEL: [
    'Forest gravel loop',
    'Canal path gravel',
    'Mixed surface social',
    'Weekend gravel',
  ],
  MTB: [
    'Trail session',
    'Singletrack laps',
    'Hill repeat ride',
    'Forest trail ride',
  ],
  CASUAL: [
    'Easy city cruise',
    'Park loop',
    'After-work social',
    'Recovery ride',
  ],
};

const descriptions: Record<RideType, string[]> = {
  ROAD: [
    'Steady group ride with a short cafe stop near the end.',
    'Rolling pace, regrouping after each longer climb.',
  ],
  GRAVEL: [
    'Mixed paved and unpaved roads. Wider tires recommended.',
    'Social gravel ride with a few photo stops.',
  ],
  MTB: [
    'Trail ride with a relaxed pace and regrouping at junctions.',
    'Bring water and a spare tube. Some technical sections included.',
  ],
  CASUAL: [
    'No-drop city ride for anyone who wants easy kilometers.',
    'Relaxed route with time for coffee after the ride.',
  ],
};

function loadEnvFile(): void {
  const envPath = path.resolve(__dirname, '../.env');
  if (!fs.existsSync(envPath)) return;

  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    const equalsIndex = trimmed.indexOf('=');
    if (equalsIndex === -1) continue;

    const key = trimmed.slice(0, equalsIndex).trim();
    const value = trimmed
      .slice(equalsIndex + 1)
      .trim()
      .replace(/^['"]|['"]$/g, '');
    if (key && process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

function getNumberArg(name: string, defaultValue: number): number {
  const arg = process.argv.find((value) => value.startsWith(`--${name}=`));
  if (!arg) return defaultValue;

  const value = Number(arg.split('=')[1]);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`--${name} must be a positive integer`);
  }
  return value;
}

function hasFlag(name: string): boolean {
  return process.argv.includes(`--${name}`);
}

function sample<T>(items: T[], index: number): T {
  return items[index % items.length];
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFloat(min: number, max: number, decimals = 1): number {
  const factor = 10 ** decimals;
  return Math.round((Math.random() * (max - min) + min) * factor) / factor;
}

function jitter(value: number, amount: number): number {
  return (
    Math.round((value + (Math.random() * amount * 2 - amount)) * 1_000_000) /
    1_000_000
  );
}

function slug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '');
}

function createPlannedRideDate(): Date {
  const now = new Date();
  const daysFromNow = randomInt(0, 6);
  const hour = sample([6, 7, 8, 12, 17, 18, 19], randomInt(0, 99));
  const minute = sample([0, 15, 30, 45], randomInt(0, 99));
  const date = new Date(now);
  date.setDate(now.getDate() + daysFromNow);
  date.setHours(hour, minute, 0, 0);

  if (date <= now) {
    date.setDate(date.getDate() + 1);
  }
  return date;
}

function buildUsers(userCount: number, passwordHash: string): UserSeed[] {
  return Array.from({ length: userCount }, (_, index) => {
    const firstName = sample(firstNames, index);
    const lastName = sample(lastNames, index * 3);
    const city = sample(cities, index * 5);
    const name = `${firstName} ${lastName}`;
    const username = `${slug(firstName)}.${slug(lastName)}.${index + 1}`;
    const gender = sample(
      ['female', 'male', 'other'] as const,
      index + city.name.length,
    );
    const heightBase =
      gender === 'female' ? 164 : gender === 'male' ? 178 : 171;
    const weightBase = gender === 'female' ? 61 : gender === 'male' ? 76 : 68;

    return {
      email: `${username}@${SEED_EMAIL_DOMAIN}`,
      passwordHash,
      googleId: null,
      appleId: null,
      name,
      username,
      age: randomInt(21, 58),
      gender,
      heightCm: randomInt(heightBase - 9, heightBase + 11),
      weightKg: randomInt(weightBase - 10, weightBase + 13),
      city,
    };
  });
}

function buildBike(userId: Types.ObjectId, user: UserSeed, index: number) {
  const bike = sample(bikeCatalog, index * 7);
  return {
    ownerId: userId,
    name: `${user.name.split(' ')[0]}'s ${bike.type === 'e-bike' ? 'E-bike' : bike.type.toUpperCase()}`,
    brand: bike.brand,
    model: bike.model,
    type: bike.type,
    frameMaterial: bike.frameMaterial,
    groupset: bike.groupset,
    shifting: bike.shifting,
    weightKg: randomFloat(bike.weightKg - 0.4, bike.weightKg + 0.6),
    image: null,
  };
}

function buildRide(
  userId: Types.ObjectId,
  user: UserSeed,
  allUserIds: Types.ObjectId[],
  forcedType?: RideType,
  forcedCity?: City,
) {
  const city = forcedCity ?? user.city;
  const type =
    forcedType ??
    sample(['ROAD', 'GRAVEL', 'MTB', 'CASUAL'] as RideType[], randomInt(0, 99));
  const distanceKm =
    type === 'MTB'
      ? randomFloat(18, 45)
      : type === 'CASUAL'
        ? randomFloat(12, 32)
        : type === 'GRAVEL'
          ? randomFloat(35, 90)
          : randomFloat(45, 120);
  const paceMinKph =
    type === 'MTB'
      ? randomInt(10, 15)
      : type === 'CASUAL'
        ? randomInt(13, 18)
        : type === 'GRAVEL'
          ? randomInt(18, 23)
          : randomInt(24, 29);
  const maxRiders = randomInt(4, 12);
  const participantCount = randomInt(0, Math.min(4, maxRiders - 1));
  const participantPool = allUserIds.filter(
    (id) => id.toString() !== userId.toString(),
  );
  const participants = new Set<string>();
  while (
    participants.size < participantCount &&
    participants.size < participantPool.length
  ) {
    participants.add(
      sample(
        participantPool,
        randomInt(0, participantPool.length - 1),
      ).toString(),
    );
  }

  return {
    title: `${sample(rideTemplates[type], randomInt(0, 99))} in ${city.name}`,
    date: createPlannedRideDate(),
    location: {
      type: 'Point',
      coordinates: [jitter(city.lng, 0.08), jitter(city.lat, 0.05)],
    },
    locationName: `${city.name}, ${city.country}`,
    distanceKm,
    type,
    paceMinKph,
    paceMaxKph: paceMinKph + randomInt(3, 7),
    maxRiders,
    description: sample(descriptions[type], randomInt(0, 99)),
    creatorId: userId,
    participants: Array.from(participants).map((id) => new Types.ObjectId(id)),
    estimatedDurationMin: Math.round((distanceKm / (paceMinKph + 2)) * 60),
    completed: false,
    missed: false,
  };
}

function buildBaselineCityRides(
  userSeeds: UserSeed[],
  userIds: Types.ObjectId[],
) {
  const types: RideType[] = ['ROAD', 'GRAVEL', 'MTB', 'CASUAL'];
  return cities.flatMap((city, cityIndex) =>
    types.map((type, typeIndex) => {
      const userIndex = (cityIndex + typeIndex) % userSeeds.length;
      return buildRide(
        userIds[userIndex],
        userSeeds[userIndex],
        userIds,
        type,
        city,
      );
    }),
  );
}

async function main(): Promise<void> {
  loadEnvFile();

  const userCount = getNumberArg('users', DEFAULT_USER_COUNT);
  if (userCount < 25 || userCount > 50) {
    throw new Error('--users must be between 25 and 50 for this seed script');
  }

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error(
      'MONGODB_URI is not set. Add it to backend/.env or export it before running the script.',
    );
  }

  await mongoose.connect(mongoUri, {
    maxPoolSize: 5,
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
  });

  const dbName = mongoose.connection.db?.databaseName;
  if (dbName !== 'test' && !hasFlag('allow-non-test-db')) {
    throw new Error(
      `Refusing to seed database "${dbName}". Re-run with --allow-non-test-db if that is intentional.`,
    );
  }

  const UserModel = mongoose.model(User.name, UserSchema);
  const BikeModel = mongoose.model(Bike.name, BikeSchema);
  const RideModel = mongoose.model(Ride.name, RideSchema);

  const existingSeedUsers = await UserModel.find({
    email: new RegExp(`@${SEED_EMAIL_DOMAIN}$`),
  })
    .select('_id')
    .lean()
    .exec();
  const existingSeedUserIds = existingSeedUsers.map((user) => user._id);

  if (existingSeedUserIds.length > 0) {
    await Promise.all([
      BikeModel.deleteMany({ ownerId: { $in: existingSeedUserIds } }).exec(),
      RideModel.deleteMany({
        $or: [
          { creatorId: { $in: existingSeedUserIds } },
          { participants: { $in: existingSeedUserIds } },
        ],
      }).exec(),
    ]);
    await UserModel.deleteMany({ _id: { $in: existingSeedUserIds } }).exec();
  }

  const passwordHash = await bcrypt.hash(DEFAULT_PASSWORD, 12);
  const userSeeds = buildUsers(userCount, passwordHash);
  const createdUsers = await UserModel.insertMany(userSeeds, { ordered: true });
  const userIds = createdUsers.map((user) => user._id as Types.ObjectId);

  const bikes = createdUsers.map((user, index) =>
    buildBike(user._id as Types.ObjectId, userSeeds[index], index),
  );
  const rideDocuments = createdUsers.flatMap((user, index) => {
    const ridesForUser = randomInt(2, 3);
    return Array.from({ length: ridesForUser }, () =>
      buildRide(user._id as Types.ObjectId, userSeeds[index], userIds),
    );
  });
  rideDocuments.push(...buildBaselineCityRides(userSeeds, userIds));

  await Promise.all([
    BikeModel.insertMany(bikes, { ordered: true }),
    RideModel.insertMany(rideDocuments, { ordered: true }),
  ]);

  await RideModel.syncIndexes();

  console.log(`Seeded database "${dbName}"`);
  console.log(`Users: ${createdUsers.length}`);
  console.log(`Bikes: ${bikes.length}`);
  console.log(`Rides: ${rideDocuments.length}`);
  console.log(`Seed login: ${createdUsers[0].email} / ${DEFAULT_PASSWORD}`);
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
