import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class BookingsService {

  constructor(private prisma: PrismaService) {}

  // RENTER: Create a booking request
  async createBooking() {}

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
