import { Controller, Get, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { CurrentUser } from 'src/auth/decorators/currentUserDecorator';
import { Role, User } from 'prisma/generated/prisma/client';
import { JwtAuthGuard } from 'src/auth/guards/jwtAuthGuard';
import { Roles } from 'src/auth/decorators/rolesDecorator';
import { RolesGuard } from 'src/auth/guards/rolesGuard';

@Controller('payments')
export class PaymentsController {


     constructor(private readonly paymentService:PaymentsService){}



     @Roles(Role.USER)
     @UseGuards(JwtAuthGuard,RolesGuard)
     @Post('initialize/:id')
     async initializePaymentHandler(@Param('id',ParseUUIDPipe) bookingId: string, @CurrentUser() user: Omit<User, 'password'>){
          return await this.paymentService.initializePayment(bookingId, user.id);
     }


     @Roles(Role.USER)
     @UseGuards(JwtAuthGuard,RolesGuard)
     @Get('verify/:id')
     async verifyPaymentHandler(@Param('id', ParseUUIDPipe) bookingId: string, @CurrentUser() user: Omit<User, 'password'>){
        return await this.paymentService.verifyPayment(bookingId, user.id);
     }

}
