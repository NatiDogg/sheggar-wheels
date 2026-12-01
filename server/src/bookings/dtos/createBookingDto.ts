
import {IsDate, IsNotEmpty} from 'class-validator'
import {Type } from 'class-transformer'
export class CreateBookingDto{

      @IsNotEmpty({message: ' StartDate is required'})
      @Type(()=> Date)
      @IsDate({message: 'Start Date must be a valid  Date'})
      startDate!:Date

      @IsNotEmpty({message: ' EndDate is required'})
      @Type(()=> Date)
      @IsDate({message: 'End Date must be a valid Date'})
      endDate!:Date

     
}