import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { AuthCommonModule } from './auth-shared-module/auth-shared-module.module';
import { ConfigModule } from '@nestjs/config';
import { validate } from './utils/zodEnvValidator';
import {ThrottlerGuard, ThrottlerModule} from '@nestjs/throttler'
import { APP_GUARD } from '@nestjs/core';
import { UserModule } from './user/user.module';
import { EventsModule } from './events/events.module';
import { CarsModule } from './cars/cars.module';
import { ScheduleModule } from '@nestjs/schedule';

import { BookingsModule } from './bookings/bookings.module';
import { PaymentsModule } from './payments/payments.module';
@Module({
  imports: [

    ConfigModule.forRoot({
       isGlobal: true,
       validate
    }),
    ThrottlerModule.forRoot({
      throttlers: [{ttl: 60000, limit: 50}]
    }),
    ScheduleModule.forRoot(),
    PrismaModule, AuthModule, AuthCommonModule, UserModule, EventsModule, CarsModule,  BookingsModule, PaymentsModule],
  controllers: [AppController],
  providers: [AppService, {
     provide: APP_GUARD,
     useClass: ThrottlerGuard
  }],
})
export class AppModule {}
