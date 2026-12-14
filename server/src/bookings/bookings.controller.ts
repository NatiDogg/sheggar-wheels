import { Body, Controller, Get, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { BookingsService } from './bookings.service';
import { JwtAuthGuard } from 'src/auth/guards/jwtAuthGuard';
import { RolesGuard } from 'src/auth/guards/rolesGuard';
import { Roles } from 'src/auth/decorators/rolesDecorator';
import { Role } from 'prisma/generated/prisma/enums';
import { CreateBookingDto } from './dtos/createBookingDto';
import { CurrentUser } from 'src/auth/decorators/currentUserDecorator';
import { User } from 'prisma/generated/prisma/client';

@Controller('bookings')
export class BookingsController {

       constructor(private readonly bookingService:BookingsService){}



       @Roles(Role.USER)
       @UseGuards(JwtAuthGuard, RolesGuard)
       @Post('create/:id')
       async createBookingHandler(@Param('id', ParseUUIDPipe) carId: string,@Body() bookingDetails:CreateBookingDto, @CurrentUser() user: Omit<User, 'password'>){
          return await this.bookingService.createBooking(bookingDetails, carId, user.id )
       }

       @Get(':id')
       @Roles(Role.USER, Role.ADMIN)
       @UseGuards(JwtAuthGuard)
       async getBookingHandler(@Param('id') id: string, @CurrentUser() user:Omit<User, 'password'>){
         return await this.bookingService.getBooking(id, {id: user.id, role: user.role})
       }

       
}
