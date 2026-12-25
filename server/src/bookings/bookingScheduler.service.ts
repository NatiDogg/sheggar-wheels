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
             this.logger.error('Failed to expire unreviewed bookings', error instanceof Error ? error.stack : String(error));
        }

     }
      @Cron(CronExpression.EVERY_HOUR)
      async completeFinishedBookings(){
      this.logger.log('Checking for bookings ready for completion...');
         try {
            await this.bookingsService.completeFinishedBookings()
         } catch (error) {
             this.logger.error('Failed to complete in progress bookings', error instanceof Error ? error.stack : String(error));
         }
      }
      @Cron(CronExpression.EVERY_HOUR)
      async expireUnpaidBookings(){

          this.logger.log('Checking for approved bookings with expired payment deadlines...');
          try {
            await this.bookingsService.expireUnpaidBookings()
          } catch (error) {
              this.logger.error('Failed to expire unpaid bookings', error instanceof Error ? error.stack : String(error));
          }
      }
      
      @Cron(CronExpression.EVERY_HOUR)
      async startPaidBookings(){
          this.logger.log('Checking for paid bookings ready to start...');
          try {
            const count = await this.bookingsService.startPaidBookings();
            this.logger.log(`${count} approved bookings moved to IN_PROGRESS.`);
          } catch (error) {
             this.logger.error('Failed to start paid bookings', error instanceof Error ? error.stack : String(error));
          }
      }
}