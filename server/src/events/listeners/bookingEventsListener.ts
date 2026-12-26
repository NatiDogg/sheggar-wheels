import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import type { bookingCancelledEventPayload, BookingCreatedEventPayload, BookingReviewDecisionPayload, BookingUpdatedEventPayload } from '../bookingEventsService';
import e from 'express';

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

  @OnEvent('booking.reviewed',{async: true})
  async handleBookingReviewDecision(bookingDetails:BookingReviewDecisionPayload){
    {/* const paymentUrl =
  `${frontendBaseUrl}/bookings/${booking.id}/pay`;*/}
      try {
        if(bookingDetails.isApproved){
          // Email the renter paymentUrl and booking.paymentDeadline.
        }
        else{
           // Email renter that the request was rejected.
        }
      } catch (error) {
         this.logger.error(
        `Failed to notify renter for booking ${bookingDetails.id}`,
         error instanceof Error ? error.stack : String(error),
         );
      }
  }

  @OnEvent('booking.cancelled',{async: true})
  async handleCancelledBookingEvent(bookingDetails:bookingCancelledEventPayload){
     try {
        // email to owner about this specific booking got cancelled
     } catch (error) {
       this.logger.error(
        `Failed to notify owner for booking cancelled of booking ${bookingDetails.id}`,
         error instanceof Error ? error.stack : String(error),
         );
     }
  }
}