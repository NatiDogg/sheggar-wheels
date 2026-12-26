import { Injectable } from "@nestjs/common";
import { EventEmitter2 } from "@nestjs/event-emitter";
import { BookingStatus } from "prisma/generated/prisma/enums";

export interface BookingCreatedEventPayload{
    bookingId: string;
    status: BookingStatus;
    startDate: Date;
    endDate: Date;
    totalPrice: string; 
   

  renter: {
    id: string;
    email: string;
    name: string;
  };

  owner: {
    id: string;
    email: string;
    name: string;
  };

  car: {
    id: string;
    title: string; 
  };
}
export interface BookingUpdatedEventPayload {
  bookingId: string;
  renterId: string;
  car: {id:string, owner: {id: string, email: string}};
  startDate: Date;
  endDate: Date;
  totalPrice: string;
}
export interface BookingReviewDecisionPayload{
     id: string;
    startDate: Date;
    endDate: Date;
    totalPrice: string;
    paymentDeadline: Date | null;
    status: BookingStatus;
    car:{id: string, make: string, carImg: string}
    renter:{ id: string,email: string}
    updatedAt: Date;
    isApproved: boolean;
}
export interface BookingCancelledEventPayload{
    id: string;
    startDate: Date;
    endDate: Date;
    totalPrice: string;
    status: BookingStatus;
    car:{carImg: string, ownerEmail: string}
    renter:{name:string}
}
@Injectable()
export class BookingEventsService{

     constructor(private eventEmitter:EventEmitter2){}

     emitCreatedBookingEvent(bookingDetails: BookingCreatedEventPayload){

        this.eventEmitter.emit('booking.created', bookingDetails)
     }

     emitUpdatedBookingEvent(bookingDetails: BookingUpdatedEventPayload){

       this.eventEmitter.emit('booking.updated', bookingDetails)
     }
     emitBookingReviewDecision(bookingDetails: BookingReviewDecisionPayload){
        this.eventEmitter.emit('booking.reviewed',bookingDetails)
     }
     emitCancelledBookingEvent(bookingDetails:BookingCancelledEventPayload){

       this.eventEmitter.emit('booking.cancelled', bookingDetails)
     }
}