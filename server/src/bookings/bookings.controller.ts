import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { BookingsService } from './bookings.service';
import { JwtAuthGuard } from 'src/auth/guards/jwtAuthGuard';
import { RolesGuard } from 'src/auth/guards/rolesGuard';
import { Roles } from 'src/auth/decorators/rolesDecorator';
import { Role } from 'prisma/generated/prisma/enums';
import { CreateBookingDto } from './dtos/createBookingDto';
import { CurrentUser } from 'src/auth/decorators/currentUserDecorator';
import { User } from 'prisma/generated/prisma/client';
import { QueryBookingDto } from './dtos/queryBookingDto';
import { UpdateBookingDto } from './dtos/updateBookingDto';
import { ReviewBookingRequestDto } from './dtos/reviewBookingRequestDto';

@Controller('bookings')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BookingsController {

       constructor(private readonly bookingService:BookingsService){}



       @Roles(Role.USER)
       @Post('create/:id')
       async createBookingHandler(@Param('id', ParseUUIDPipe) carId: string,@Body() bookingDetails:CreateBookingDto, @CurrentUser() user: Omit<User, 'password'>){
          return await this.bookingService.createBooking(bookingDetails, carId, user.id )
       }

       
       @Roles(Role.USER, Role.ADMIN)
       @Get(':id')
       async getBookingHandler(@Param('id',ParseUUIDPipe) id: string, @CurrentUser() user:Omit<User, 'password'>){
         return await this.bookingService.getBooking(id, {id: user.id, role: user.role})
       }

  
       @Roles(Role.USER)
       @Get()
       async getBookingsHandler(@Query() queries:QueryBookingDto, @CurrentUser() user: Omit<User, 'password'>){

              const {page,limit, ...query} = queries
         
           return await this.bookingService.getBookings(query, {page,limit}, {id:user.id, role: user.role});
              
       }

       @Roles(Role.USER)
       @Patch(':id')
       async updateBookingHandler(@Param('id', ParseUUIDPipe) bookingId:string, @Body() updateDetails:UpdateBookingDto, @CurrentUser() user:Omit<User, 'password'>){

           return await this.bookingService.updateBooking(bookingId, user.id, updateDetails);
       }

       @Roles(Role.USER)
       @Patch('status/:id')
       async reviewBookingRequestHandler(@Param('id',ParseUUIDPipe) bookingId: string, @Body() updateStatusDetails:ReviewBookingRequestDto, @CurrentUser() user: Omit<User, 'password'> ){
              
             return await this.bookingService.reviewBookingRequest(bookingId,updateStatusDetails,user.id)
       }

        @Roles(Role.USER)
        @Patch('cancel/:id')
        async cancelBookingHandler(@Param('id',ParseUUIDPipe) bookingId: string, @CurrentUser() user: Omit<User, 'password'>){
             return await this.bookingService.cancelBooking(bookingId, user.id) 
        }


       
}
