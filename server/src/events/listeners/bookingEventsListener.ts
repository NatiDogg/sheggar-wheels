import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import type { BookingCreatedEventPayload, BookingUpdatedEventPayload } from '../bookingEventsService';

@Injectable()
export class BookingEventsListener {
  private readonly logger = new Logger(BookingEventsListener.name);

  @OnEvent('booking.created', { async: true })
  async handleCreatedBookingEvent(bookingDetails: BookingCreatedEventPayload) {
    try {
      // send emails to owner and renter using bookingDetails
    } catch (error) {
      this.logger.error(
        `Failed to process booking.created notification for booking ${bookingDetails.bookingId} (car ${bookingDetails.car.id})`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  @OnEvent('booking.updated',{async: true})
  async handleUpdatedBookingEvent(bookingDetails:BookingUpdatedEventPayload){
     try {
       // send emails to owner using bookingDetails
     } catch (error) {
      this.logger.error(
        `Failed to process booking.updated notification for booking ${bookingDetails.bookingId} (car ${bookingDetails.car.id})`,
        error instanceof Error ? error.stack : String(error),
      );
     }
  }
}