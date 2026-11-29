import 'reflect-metadata';
import { RideType } from '@prisma/client';
import { validate } from 'class-validator';
import { CreateGuestRideDto } from './create-guest-ride.dto';

describe('CreateGuestRideDto', () => {
  it('requires a guest name and an international-format phone number', async () => {
    const dto = Object.assign(new CreateGuestRideDto(), {
      rideType: RideType.STANDARD,
      pickupLabel: 'Ela Beach',
      riderName: 'Guest Rider',
      riderPhone: '70000003',
    });

    const errors = await validate(dto);

    expect(errors.map((error) => error.property)).toContain('riderPhone');
  });

  it('rejects a guest request without a name or phone', async () => {
    const dto = Object.assign(new CreateGuestRideDto(), {
      rideType: RideType.STANDARD,
      pickupLabel: 'Ela Beach',
    });

    const errors = await validate(dto);

    expect(errors.map((error) => error.property)).toEqual(
      expect.arrayContaining(['riderName', 'riderPhone']),
    );
  });

  it('rejects a whitespace-only name', async () => {
    const dto = Object.assign(new CreateGuestRideDto(), {
      rideType: RideType.STANDARD,
      pickupLabel: 'Ela Beach',
      riderName: '   ',
      riderPhone: '+67570000003',
    });

    const errors = await validate(dto);

    expect(errors.map((error) => error.property)).toContain('riderName');
  });
});
