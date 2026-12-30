import { Module } from '@nestjs/common';
import { BookingsService } from './bookings.service';
import { BookingsController } from './bookings.controller';
import { BookingSchedulerService } from './bookingScheduler.service';
import { EventsModule } from 'src/events/events.module';
import { PaymentsModule } from 'src/payments/payments.module';

@Module({
  imports:[EventsModule,PaymentsModule],
  providers: [BookingsService, BookingSchedulerService],
  controllers: [BookingsController]
})
export class BookingsModule {}
