import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateBookingDto } from './dtos/createBookingDto';
import { Booking, BookingStatus, CarStatus, PaymentStatus, Prisma, Role } from 'prisma/generated/prisma/client';
import { ReviewBookingRequestDto } from './dtos/reviewBookingRequestDto';
import { QueryBookingDto } from './dtos/queryBookingDto';
import { PaginationQueryDto } from 'src/common/pagination/dto/paginationQueryDto';
import { PaginationResponse } from 'src/common/pagination/interface/paginationResponseInterface';
import { UpdateBookingDto } from './dtos/updateBookingDto';
import { BookingEventsService } from 'src/events/bookingEventsService';
import { PaymentsService } from 'src/payments/payments.service';


type BookingFilters = Omit<QueryBookingDto, keyof PaginationQueryDto>;

@Injectable()
export class BookingsService {
  constructor(private prisma: PrismaService, private readonly bookingEventsService:BookingEventsService, private readonly paymentsService:PaymentsService) {}

  // RENTER: Create a booking request

  async createBooking(
    bookingDetails: CreateBookingDto,
    carId: string,
    renterId: string,
  ) {
    if (bookingDetails.startDate >= bookingDetails.endDate) {
      throw new BadRequestException(
        'The booking start date must be earlier than the end date.',
      );
    }

    if (bookingDetails.startDate < new Date()) {
      throw new BadRequestException(
        'You cannot book a car for a date or time in the past.',
      );
    }

    const maxRetries = 3;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const {booking: newlyCreatedBooking, car} = await this.prisma.$transaction(
          async (tx) => {
            const car = await tx.car.findFirst({
              where: {
                id: carId,
                deletedAt: null,
                status: 'APPROVED',
              },
              include: {
                owner:{
                   select:{
                     id: true,
                     email: true,
                      name: true
                   }
                },
                bookings: {
                  where: {
                    status: {
                      in: ['PENDING', 'APPROVED', 'IN_PROGRESS'],
                    },
                  },
                },
              },
            });

            if (!car) {
              throw new NotFoundException('Car not found.');
            }

            if (car.ownerId === renterId) {
              throw new ForbiddenException('You cannot book your own car.');
            }

            const hasActiveBookings = car.bookings.some((booking) => {
              return (
                bookingDetails.startDate < booking.endDate &&
                bookingDetails.endDate > booking.startDate
              );
            });

            if (hasActiveBookings) {
              throw new ConflictException(
                'This car is already booked for the selected dates. Please choose a different date range.',
              );
            }

            const MS_PER_DAY = 1000 * 60 * 60 * 24;

            const days = Math.ceil(
              (bookingDetails.endDate.getTime() -
                bookingDetails.startDate.getTime()) /
                MS_PER_DAY,
            );

            const totalPrice = car.price.mul(days);

            const booking = await tx.booking.create({
              data: {
                startDate: bookingDetails.startDate,
                endDate: bookingDetails.endDate,
                carId: car.id,
                renterId,
                totalPrice,
              },
              include: {
              renter: {
                select: { id: true, email: true, name: true },
              },
            }
            });

            return {booking, car}
          },
          {
            isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
          },
        );

        //emit event that lets the owner that a car has been requsted for a booking
        this.bookingEventsService.emitCreatedBookingEvent({
            bookingId: newlyCreatedBooking.id,
            car: {id: car.id,title: car.make},
            startDate: newlyCreatedBooking.startDate,
            endDate: newlyCreatedBooking.endDate,
            totalPrice: newlyCreatedBooking.totalPrice.toString(),
            owner: {id: car.owner.id, email: car.owner.email, name: car.owner.name},
            status: newlyCreatedBooking.status,
            renter:{id: newlyCreatedBooking.renter.id, name: newlyCreatedBooking.renter.name, email: newlyCreatedBooking.renter.email}
        })

        const { renter: _renter, ...bookingResponse } = newlyCreatedBooking;
        return {
          success: true,
          message: 'Booking Requested Successfully!',
          data: bookingResponse,
        };
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2034'
        ) {
          if (attempt < maxRetries) {
            continue;
          }

          throw new ConflictException(
            'We could not confirm the car availability due to another booking request. Please try again.',
          );
        }

        throw error;
      }
    }
  }

  // RENTER / OWNER: Get a specific booking
  async getBooking(bookingId: string, user: { id: string; role: Role }) {
    try {
      const whereCondition: Prisma.BookingWhereInput =
        user.role === Role.ADMIN
          ? { id: bookingId }
          : {
              id: bookingId,
              OR: [{ renterId: user.id }, { car: { ownerId: user.id } }],
            };

      const booking = await this.prisma.booking.findFirst({
        where: whereCondition,
      });

      if (!booking) {
        throw new NotFoundException('Booking is not found');
      }

      return {
        success: true,
        message: 'Booking retrieved successfully',
        data: booking,
      };
    } catch (error) {
      throw error;
    }
  }

  // RENTER / OWNER: Get bookings with filtering and pagination
  async getBookings(
    query: BookingFilters,
    pagination: PaginationQueryDto,
    user: { id: string; role: Role },
  ):Promise<PaginationResponse<Booking>> {
    const { search, status, dateFrom, dateTo } = query;

    const { limit = 10, page = 1 } = pagination;

    const skip = (page - 1) * limit;

    const queryCondition: Prisma.BookingWhereInput = {
      ...(search && {
        OR: [
          { car: { make: { contains: search, mode: 'insensitive' as const } } },
          {
            car: { model: { contains: search, mode: 'insensitive' as const } },
          },
          {
            car: {
              description: { contains: search, mode: 'insensitive' as const },
            },
          },
        ],
      }),

      ...(status && {
        status,
      }),

      ...((dateFrom || dateTo) && {
        ...(dateTo && {
          startDate: { lte: dateTo },
        }),
        ...(dateFrom && {
          endDate: { gte: dateFrom },
        }),
      }),
    };

     const whereCondition: Prisma.BookingWhereInput = {
       AND: [
         queryCondition,
         {
           OR: [{ renterId: user.id }, { car: { ownerId: user.id } }],
         },
       ],
     };

     const [bookings, totalItems] = await Promise.all([
           this.prisma.booking.findMany({
             where: whereCondition,
             skip,
             take: limit,
             orderBy: {createdAt: 'desc'}
           }),
           this.prisma.booking.count({
             where: whereCondition
           })
     ])

     const totalPages = Math.ceil(totalItems / limit);

      return {
      success: true,
      message: 'Bookings Retrieved Successfully',
      data: bookings,
      metaData: {
        currentPage: page,
        itemsPerPage: limit,
        totalItems,
        totalPages,
        hasPreviousPage: page > 1,
        hasNextPage: page < totalPages,
      },
    };

     

  }

  // RENTER: Update booking details
  // If already APPROVED, require owner approval again

async updateBooking(
  bookingId: string,
  renterId: string,
  updateBookingDetails: UpdateBookingDto,
) {
  const { endDate, startDate } = updateBookingDetails;

  const nonEditableStatuses: BookingStatus[] = [
    BookingStatus.EXPIRED,
    BookingStatus.CANCELLED,
    BookingStatus.COMPLETED,
    BookingStatus.REJECTED,
    BookingStatus.IN_PROGRESS,
  ];

  const hasDateChange =
    startDate !== undefined || endDate !== undefined;

  const maxRetries = 3;
  const MS_PER_DAY = 1000 * 60 * 60 * 24;

  if (!hasDateChange) {
    throw new BadRequestException(
      'At least one booking date must be provided.',
    );
  }

  // if a payment was started, check whether it was paid
  const existingPayment = await this.prisma.payment.findFirst({
    where: { bookingId, booking: { renterId }, chapaReference: { not: null } },
  });

  if (existingPayment) {
    const { status } = await this.paymentsService.verifyPayment(
      bookingId,
      renterId,
    );

    if (status === PaymentStatus.COMPLETED) {
      throw new BadRequestException(
        'This booking is already paid and can no longer be updated.',
      );
    }
  }

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const updatedBooking = await this.prisma.$transaction(
        async (tx) => {
          const booking = await tx.booking.findUnique({
            where: {
              id: bookingId,
              renterId,
            },
            include: {
              payment: {
                select: {
                  status: true,
                },
              },
            },
          });

          if (!booking) {
            throw new NotFoundException('Booking not found');
          }

          if (
            nonEditableStatuses.includes(booking.status) ||
            booking.payment?.status === PaymentStatus.COMPLETED
          ) {
            throw new BadRequestException(
              'This booking can no longer be updated.',
            );
          }

          const effectiveStart = startDate ?? booking.startDate;
          const effectiveEnd = endDate ?? booking.endDate;

          if (effectiveStart >= effectiveEnd) {
            throw new BadRequestException(
              'The booking start date must be earlier than the end date.',
            );
          }

          if (effectiveStart < new Date()) {
            throw new BadRequestException(
              'You cannot book a car for a date or time in the past.',
            );
          }

          const conflictingBooking = await tx.booking.findFirst({
            where: {
              id: { not: bookingId },
              carId: booking.carId,
              status: {
                in: [
                  BookingStatus.PENDING,
                  BookingStatus.APPROVED,
                  BookingStatus.IN_PROGRESS,
                ],
              },
              startDate: { lt: effectiveEnd },
              endDate: { gt: effectiveStart },
            },
          });

          if (conflictingBooking) {
            throw new ConflictException(
              'Selected dates overlap with an existing booking.',
            );
          }

          const car = await tx.car.findFirst({
            where: {
              id: booking.carId,
              deletedAt: null,
              status: CarStatus.APPROVED,
            },
            select: {
              price: true,
            },
          });

          if (!car) {
            throw new NotFoundException('Car not found.');
          }

          const days = Math.ceil(
            (effectiveEnd.getTime() - effectiveStart.getTime()) /
              MS_PER_DAY,
          );

          const totalPrice = car.price.mul(days);

          // keep the row and attempt count, but use the new price and drop the old link
        if (booking.payment) {
           await tx.payment.update({
           where: { bookingId: booking.id },
           data: { amount: totalPrice, checkoutUrl: null },
           });
          }

          return await tx.booking.update({
            where: {
              id: booking.id,
            },
            data: {
              ...(startDate !== undefined && { startDate }),
              ...(endDate !== undefined && { endDate }),
              status: BookingStatus.PENDING,
              requestedAt: new Date(),
              totalPrice,
              paymentDeadline: null,
            },
            include:{
               car: {select: {id: true, owner:{ select: {id: true, email: true}}}}
            }
          });
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        },
      );

      //emit booking updated event for the owner to approve or reject
      this.bookingEventsService.emitUpdatedBookingEvent({
        bookingId: updatedBooking.id,
        renterId: updatedBooking.renterId,
        car: updatedBooking.car,
        startDate: updatedBooking.startDate,
        endDate: updatedBooking.endDate,
        totalPrice: updatedBooking.totalPrice.toString(),
      });
       const { car, ...bookingResponse } = updatedBooking;

      return {
        success: true,
        message: 'Booking updated successfully!',
        data:  bookingResponse
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2034'
      ) {
        if (attempt < maxRetries) {
          continue;
        }

        throw new ConflictException(
          'We could not confirm the car availability due to another booking request. Please try again.',
        );
      }

      throw error;
    }
  }
}

  
  
  

  // OWNER: Approve or reject a booking request
  async reviewBookingRequest(bookingId: string,statusDto: ReviewBookingRequestDto,ownerId: string) {

    //i give renters up to 24 hours to pay, without allowing their payment deadline to go beyond 2 hours before their rental starts
  try {
    const now = new Date();

    const expirationTime = new Date(
      now.getTime() - 48 * 60 * 60 * 1000,
    );

    const isApproved = statusDto.status === BookingStatus.APPROVED;

    
    const booking = await this.prisma.booking.findFirst({
      where: {
        id: bookingId,
        status: BookingStatus.PENDING,
        requestedAt: {
          gt: expirationTime,
        },
        car: {
          ownerId,
        },
      },
      select: {
        id: true,
        startDate: true,
        car:{select:{id: true, make: true, carImg: true}},
        renter:{
           select:{id: true,email: true}
        }
      },
    });

    if (!booking) {
      throw new NotFoundException(
        'Booking not found, already reviewed, or the request has expired.',
      );
    }

    let paymentDeadline: Date | undefined;

    if (isApproved) {
      const twentyFourHoursFromNow = new Date(
        now.getTime() + 24 * 60 * 60 * 1000,
      );

      const twoHoursBeforeRental = new Date(
        booking.startDate.getTime() - 2 * 60 * 60 * 1000,
      );

      paymentDeadline = new Date(
        Math.min(
          twentyFourHoursFromNow.getTime(),
          twoHoursBeforeRental.getTime(),
        ),
      );

      // Ensuring there is still time for the renter to pay.
      if (paymentDeadline <= now) {
        throw new BadRequestException(
          'Not enough time for the renter to complete payment before the rental starts.',
        );
      }
    }

    // Update only if the booking is still pending.
    const updatedBookings =
      await this.prisma.booking.updateManyAndReturn({
        where: {
          id: bookingId,
          status: BookingStatus.PENDING,
            startDate: booking.startDate,
          requestedAt: {
            gt: expirationTime,
          },
          car: {
            ownerId,
          },
        },
        data: {
          status: statusDto.status,
          ...(isApproved && { paymentDeadline }),
          updatedAt: new Date()
        },
      });

    if (updatedBookings.length === 0) {
      throw new NotFoundException(
        'Booking has already been reviewed or is no longer available.',
      );
    }

    //emit approval or rejection event of the booking to the renter
    this.bookingEventsService.emitBookingReviewDecision({
        id: booking.id,
        car: {id: booking.car.id, make: booking.car.make,carImg: booking.car.carImg},
        startDate:updatedBookings[0].startDate,
        endDate: updatedBookings[0].endDate,
       isApproved,
        paymentDeadline: updatedBookings[0].paymentDeadline,
        renter: {id: booking.renter.id, email: booking.renter.email},
        updatedAt: updatedBookings[0].updatedAt,
        status: updatedBookings[0].status,
        totalPrice: updatedBookings[0].totalPrice.toString()


        
    })
    return {
      success: true,
      message: `Booking ${statusDto.status.toLowerCase()} successfully!`,
      data: updatedBookings[0],
    };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2025') {
        throw new NotFoundException('Booking not found.');
      }
    }

    throw error;
  }
}

  // RENTER: Cancel a PENDING or APPROVED booking
  async cancelBooking(bookingId: string, renterId: string) {

    const existingPayment = await this.prisma.payment.findFirst({
      where: {
        bookingId,
        booking: { renterId },
        chapaReference: { not: null },
      },
    });

    if (existingPayment) {
      const { status } = await this.paymentsService.verifyPayment(
        bookingId,
        renterId,
      );

      if (status === PaymentStatus.COMPLETED) {
        throw new BadRequestException(
          'This booking is already paid and cannot be cancelled here.',
        );
      }
    }
    
    try {

      const cancelledBooking = await this.prisma.booking.update({
        where:{
           id: bookingId,
           renterId: renterId,
           status: {in: [BookingStatus.PENDING, BookingStatus.APPROVED]},
           payment:{
              isNot:{
                 status: PaymentStatus.COMPLETED
              }
           }
        },
        data:{
           status: BookingStatus.CANCELLED
        },
        include:{
           car: {
               select:{
                 id: true,
                 owner:{ select: {email: true}},
                 carImg: true,
                 make: true,
                 model: true,
                 seatingCapacity: true,
                 year: true
               }
           },
           renter:{select: {name: true}}
        }
      })

        // TODO: Emit booking.cancelled event to notify the car owner. 

        this.bookingEventsService.emitCancelledBookingEvent({
          id: cancelledBooking.id,
            startDate: cancelledBooking.startDate,
            endDate: cancelledBooking.endDate,
            renter:{name: cancelledBooking.renter.name},
            car:{carImg: cancelledBooking.car.carImg, ownerEmail: cancelledBooking.car.owner.email},
            status: cancelledBooking.status,
            totalPrice: cancelledBooking.totalPrice.toString()

        });

       const { renter, car, ...bookingResponse } = cancelledBooking;
      return {
         success: true,
         message: " Booking Cancelled Successfully",
         data: bookingResponse
      }

      
    } catch (error) {
     
       if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException('Booking not found or cannot be cancelled');
      }

      throw error;
      
    }



  }

  // SYSTEM: PENDING → EXPIRED
  async expireUnreviewedBookings() {
  const expirationTime = new Date(Date.now() - 48 * 60 * 60 * 1000);

  const expiredBookings = await this.prisma.booking.updateManyAndReturn({
    where: {
      status: BookingStatus.PENDING,
      requestedAt: {
        lte: expirationTime,
      },
    },
    data: {
      status: BookingStatus.EXPIRED,
    },
    select:{
       id: true,
       startDate: true,
       endDate: true,
       renterId: true,
       renter:{
         select:{ email: true}
       }

    }
  });

  for(const booking of expiredBookings){
     //emit the event 
     {/*this.eventEmitter.emit(
      'booking.expired',
      {
        bookingId: booking.id,
        renterId: booking.renterId,
      },
    );*/}
  }

    console.log(`${expiredBookings.length} unreviewed bookings expired.`);

 
}

  // SYSTEM: APPROVED → EXPIRED
 async expireUnpaidBookings() {
  const now = new Date();
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  const skipIds: string[] = [];

  // 1. find overdue bookings where a payment was started
  const toCheck = await this.prisma.booking.findMany({
    where: {
      status: BookingStatus.APPROVED,
      paymentDeadline: { lte: now },
      payment: {
        is: { status: PaymentStatus.PENDING, chapaReference: { not: null } },
      },
    },
    select: { id: true, renterId: true, paymentDeadline: true },
  });

  // 2. ask Chapa if they actually paid
  for (const booking of toCheck) {
    try {
      await this.paymentsService.verifyPayment(booking.id, booking.renterId);
    } catch {
      // Chapa didn't answer: retry on the next run, for up to 1 hour
      if (booking.paymentDeadline! > oneHourAgo) skipIds.push(booking.id);
    }
  }

  // 3. expire the ones that are still unpaid
  const expiredBookings = await this.prisma.booking.updateManyAndReturn({
    where: {
      id: { notIn: skipIds },
      status: BookingStatus.APPROVED,
      paymentDeadline: { lte: now },
      OR: [
        { payment: null },
        { payment: { status: { not: PaymentStatus.COMPLETED } } },
      ],
    },
    data: {
      status: BookingStatus.EXPIRED,
    },
  });

  // later: notify renters that their booking expired
  console.log(`${expiredBookings.length} unpaid bookings expired.`);
}
    // SYSTEM: IN_PROGRESS → COMPLETED
  async completeFinishedBookings(){
     
     const completedBookings = await this.prisma.booking.updateMany({
        where:{
           status: BookingStatus.IN_PROGRESS,
           endDate:{
            lt: new Date()
           }

        },
        data:{
           status: BookingStatus.COMPLETED
        }
     })

      console.log(`${completedBookings.count} in progress bookings completed.`);

      
  }

    // SYSTEM: APPROVED → IN_PROGRESS
  async startPaidBookings(){
     const now = new Date();
      const startedBookings = await this.prisma.booking.updateMany({
         where:{
            status: BookingStatus.APPROVED,
            startDate: {lte: now},
              endDate: { gt: now },
            payment:{
               is:{
                 status: PaymentStatus.COMPLETED
               }
            }

         },
         data:{
           status: BookingStatus.IN_PROGRESS
         }
      })

         return startedBookings.count;
  }
}




//the system must expire pending booking requests after 24 or 48 hours complete it in expireUnreviewedBookings method