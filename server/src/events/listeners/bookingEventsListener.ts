import { Injectable, Logger } from "@nestjs/common";
import {OnEvent} from '@nestjs/event-emitter'
import type { BookingCreatedEventPayload } from "../bookingEventsService";
@Injectable()
export class BookingEventsListener{

    private readonly logger = new Logger(BookingEventsListener.name)

     
    @OnEvent('booking.created',{async: true})
    async handleCreatedBookingEvent(bookingDetails:BookingCreatedEventPayload){

    }

      
     
}