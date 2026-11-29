import 'dotenv/config';
import {
  AdminRole,
  DriverStatus,
  PrismaClient,
  ServiceStatus,
  ServiceZoneKind,
  VehicleStatus,
} from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { Pool } from 'pg';

const TEST_SERVICE_ZONE_ID = 'cmqxhlo8900009kripxj67urd';
const TEST_DRIVER_ID = 'cmqxiib050000dcrih388jp0a';
const TEST_RIDER_PHONE = '+67570000001';
const TEST_RIDER_EMAIL = 'local.rider@example.test';
const TEST_DRIVER_PHONE = '+67570000002';
const TEST_DRIVER_EMAIL = 'local.driver@example.test';
const TEST_ADMIN_EMAIL = 'local.admin@example.test';
const PASSWORD_HASH_ROUNDS = 12;

function assertLocalSeedTarget(connectionString: string): void {
  if (process.env.NODE_ENV !== 'development') {
    throw new Error('Local seed requires NODE_ENV=development.');
  }

  if (process.env.JOYRIDE_ALLOW_LOCAL_SEED !== '1') {
    throw new Error('Set JOYRIDE_ALLOW_LOCAL_SEED=1 to confirm local seeding.');
  }

  let databaseUrl: URL;
  try {
    databaseUrl = new URL(connectionString);
  } catch {
    throw new Error('DATABASE_URL must be a valid PostgreSQL connection URL.');
  }

  const hostname = databaseUrl.hostname.replace(/^\[|\]$/g, '').toLowerCase();

  if (!['postgres:', 'postgresql:'].includes(databaseUrl.protocol)) {
    throw new Error('Local seed requires a PostgreSQL connection URL.');
  }

  if (!['localhost', '127.0.0.1', '::1'].includes(hostname)) {
    throw new Error('Local seed refuses non-loopback database hosts.');
  }
}

function createTestPassword(): string {
  return randomBytes(24).toString('hex');
}

async function main() {
  const connectionString = process.env.DATABASE_URL?.trim();

  if (!connectionString) {
    throw new Error('DATABASE_URL is missing.');
  }

  assertLocalSeedTarget(connectionString);

  const pool = new Pool({ connectionString });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  try {
    const riderPassword = createTestPassword();
    const driverPassword = createTestPassword();
    const adminPassword = createTestPassword();
    const [riderPasswordHash, driverPasswordHash, adminPasswordHash] =
      await Promise.all([
        bcrypt.hash(riderPassword, PASSWORD_HASH_ROUNDS),
        bcrypt.hash(driverPassword, PASSWORD_HASH_ROUNDS),
        bcrypt.hash(adminPassword, PASSWORD_HASH_ROUNDS),
      ]);

    const serviceZone = await prisma.serviceZone.upsert({
      where: { id: TEST_SERVICE_ZONE_ID },
      update: {
        name: 'Port Moresby Test Zone',
        kind: ServiceZoneKind.CITY,
        zoneKind: ServiceZoneKind.CITY,
        isAirportZone: false,
        isHotelZone: false,
        isPeripheryBuffer: false,
        status: ServiceStatus.ACTIVE,
        serviceStatus: ServiceStatus.ACTIVE,
        centerLatitude: -9.4438,
        centerLongitude: 147.1803,
        coverageRadiusKm: 15,
      },
      create: {
        id: TEST_SERVICE_ZONE_ID,
        name: 'Port Moresby Test Zone',
        kind: ServiceZoneKind.CITY,
        zoneKind: ServiceZoneKind.CITY,
        isAirportZone: false,
        isHotelZone: false,
        isPeripheryBuffer: false,
        status: ServiceStatus.ACTIVE,
        serviceStatus: ServiceStatus.ACTIVE,
        centerLatitude: -9.4438,
        centerLongitude: 147.1803,
        coverageRadiusKm: 15,
      },
    });

    const rider = await prisma.riderAccount.upsert({
      where: { phone: TEST_RIDER_PHONE },
      update: {
        fullName: 'Local Test Rider',
        email: TEST_RIDER_EMAIL,
        passwordHash: riderPasswordHash,
        isActive: true,
        tokenVersion: { increment: 1 },
      },
      create: {
        fullName: 'Local Test Rider',
        phone: TEST_RIDER_PHONE,
        email: TEST_RIDER_EMAIL,
        passwordHash: riderPasswordHash,
      },
    });

    const driver = await prisma.driver.upsert({
      where: { id: TEST_DRIVER_ID },
      update: {
        fullName: 'Local Test Driver',
        phone: TEST_DRIVER_PHONE,
        email: TEST_DRIVER_EMAIL,
        licenseNumber: 'PNG-TEST-002',
        status: DriverStatus.APPROVED,
        approvedAt: new Date(),
        isOnline: false,
        isAvailable: false,
        passwordHash: driverPasswordHash,
        isAuthActive: true,
        tokenVersion: { increment: 1 },
        serviceZoneId: serviceZone.id,
      },
      create: {
        id: TEST_DRIVER_ID,
        fullName: 'Local Test Driver',
        phone: TEST_DRIVER_PHONE,
        email: TEST_DRIVER_EMAIL,
        licenseNumber: 'PNG-TEST-002',
        status: DriverStatus.APPROVED,
        approvedAt: new Date(),
        passwordHash: driverPasswordHash,
        isAuthActive: true,
        serviceZoneId: serviceZone.id,
      },
    });

    const vehicle = await prisma.vehicle.upsert({
      where: { plateNumber: 'PMV-002' },
      update: {
        make: 'Toyota',
        model: 'HiAce',
        color: 'White',
        seatCount: 10,
        status: VehicleStatus.ACTIVE,
        driverId: driver.id,
      },
      create: {
        plateNumber: 'PMV-002',
        make: 'Toyota',
        model: 'HiAce',
        color: 'White',
        seatCount: 10,
        status: VehicleStatus.ACTIVE,
        driverId: driver.id,
      },
    });

    const admin = await prisma.adminAccount.upsert({
      where: { email: TEST_ADMIN_EMAIL },
      update: {
        fullName: 'Local Test Admin',
        passwordHash: adminPasswordHash,
        role: AdminRole.SUPER_ADMIN,
        isActive: true,
        tokenVersion: { increment: 1 },
      },
      create: {
        email: TEST_ADMIN_EMAIL,
        fullName: 'Local Test Admin',
        passwordHash: adminPasswordHash,
        role: AdminRole.SUPER_ADMIN,
      },
    });

    console.log('Local auth seed completed successfully.');
    console.log(`Service zone: ${serviceZone.id}`);
    console.log(`Vehicle: ${vehicle.id}`);
    console.log('Rider login:');
    console.log(`  phone: ${rider.phone}`);
    console.log(`  password: ${riderPassword}`);
    console.log('Driver login:');
    console.log(`  phone: ${driver.phone}`);
    console.log(`  password: ${driverPassword}`);
    console.log('Admin login:');
    console.log(`  email: ${admin.email}`);
    console.log(`  password: ${adminPassword}`);
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error('Local auth seed failed.');

  if (error instanceof Error) {
    console.error(error.message);
  } else {
    console.error(error);
  }

  process.exit(1);
});
