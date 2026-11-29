import { IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { CreateRideDto } from './create-ride.dto';

export class CreateGuestRideDto extends CreateRideDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  @Matches(/\S/, { message: 'riderName must not be blank' })
  riderName: string;

  @IsString()
  @Matches(/^\+[1-9]\d{7,14}$/, {
    message:
      'riderPhone must use international format, for example +67570000000',
  })
  riderPhone: string;
}
