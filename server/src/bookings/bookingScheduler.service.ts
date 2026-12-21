import { Injectable, Logger } from "@nestjs/common";
import { BookingsService } from "./bookings.service";
import { Cron, CronExpression } from "@nestjs/schedule";

@Injectable()
export class BookingSchedulerService{
      private readonly logger = new Logger(BookingSchedulerService.name);

      constructor(private readonly bookingsService:BookingsService){}

     @Cron(CronExpression.EVERY_HOUR)
     async expireUnreviewedBookings(){
        this.logger.log('Checking for unreviewed bookings to expire...');

        try {
            await this.bookingsService.expireUnreviewedBookings()
        } catch (error) {
             this.logger.error('Failed to expire unreviewed bookings', error);
        }

     }
}