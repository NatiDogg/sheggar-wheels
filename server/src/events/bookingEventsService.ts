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
@Injectable()
export class BookingEventsService{

     constructor(private eventEmitter:EventEmitter2){}

     emitCreatedBookingEvent(bookingDetails: BookingCreatedEventPayload){

        this.eventEmitter.emit('booking.created', bookingDetails)
     }

     emitUpdatedBookingEvent(bookingDetails: BookingUpdatedEventPayload){

       this.eventEmitter.emit('booking.updated', bookingDetails)
     }
     emitBookingReviewDecision(bookingDetails: any){

     }
}