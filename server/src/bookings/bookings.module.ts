import { Module } from '@nestjs/common';
import { BookingsService } from './bookings.service';
import { BookingsController } from './bookings.controller';
import { BookingSchedulerService } from './bookingScheduler.service';

@Module({
  providers: [BookingsService, BookingSchedulerService],
  controllers: [BookingsController]
})
export class BookingsModule {}
