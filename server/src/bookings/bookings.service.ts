import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateBookingDto } from './dtos/createBookingDto';

@Injectable()
export class BookingsService {

  constructor(private prisma: PrismaService) {}

  // RENTER: Create a booking request
  async createBooking(bookingDetails:CreateBookingDto, carId: string, renterId: string) {

    if (bookingDetails.startDate >= bookingDetails.endDate) {
        throw new BadRequestException(
          'Booking start Date must be strictly before the end time.',
        );
      }
       if (bookingDetails.startDate < new Date()) {
        throw new BadRequestException(
          'Cannot create a booking for a time in the past.',
        );
      }
   
     const car = await this.prisma.car.findFirst({where:{
         id: carId,
         deletedAt: null,
         status: 'APPROVED'
     },include:{bookings: {where:{status: {in: ['PENDING','APPROVED', 'IN_PROGRESS']}}}}})

     if(!car){
        throw new NotFoundException('Car Not Found!')
     }

     if(car.ownerId === renterId){
        throw new ForbiddenException(  'You cannot book your own car.', );
     }

   
     const hasActiveBookings = car.bookings.find((booking)=>{
             return bookingDetails.startDate < booking.endDate && bookingDetails.endDate > booking.startDate
     })

     if(hasActiveBookings){
        throw new ConflictException('This car is already booked for the selected dates. Please choose a different date range.')
     }

     try {
      
       
       
     } catch (error) {
       
     }
      

  }

  // RENTER / OWNER: Get a specific booking
  async getBooking() {}

  // RENTER / OWNER: Get bookings with filtering and pagination
  async getBookings() {}

  // RENTER: Update booking details
  // If already APPROVED, require owner approval again
  async updateBooking() {}

  // OWNER: Approve or reject a booking request
  async reviewBookingRequest() {}

  // RENTER: Cancel a PENDING or APPROVED booking
  async cancelBooking() {}

  // SYSTEM: Handle automatic booking status transitions
  async updateBookingStatus() {}

  

}
