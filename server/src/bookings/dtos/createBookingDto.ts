
import {IsDate, IsNotEmpty, IsNumber, IsPositive, Max} from 'class-validator'
import {Type } from 'class-transformer'
export class CreateBookingDto{

      @IsNotEmpty({message: ' StartDate is required'})
      @Type(()=> Date)
      @IsDate({message: 'Start Date must be a valid ISO Date'})
      startDate!:Date

      @IsNotEmpty({message: ' EndDate is required'})
      @Type(()=> Date)
      @IsDate({message: 'End Date must be a valid ISO Date'})
      endDate!:Date

      @IsNotEmpty({ message: 'Price is required' })
        @Type(() => Number)
        @IsNumber(
          { maxDecimalPlaces: 2 },
          { message: 'Price must be a valid number with up to 2 decimal places' },
        )
        @IsPositive({ message: 'Price must be greater than 0' })
        @Max(99999999.99, { message: 'Price is too large' })
        totalPrice!: number;
}