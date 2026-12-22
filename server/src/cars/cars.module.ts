import { Module } from '@nestjs/common';
import { CarsService } from './cars.service';
import { CarsController } from './cars.controller';
import { CloudinaryModule } from 'src/common/cloudinary/cloudinary.module';
import { EventsModule } from 'src/events/events.module';

@Module({
  providers: [CarsService],
  controllers: [CarsController],
  imports:[CloudinaryModule,EventsModule]
})
export class CarsModule {}
