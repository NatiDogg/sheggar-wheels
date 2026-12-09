import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsDate,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  Validate,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
} from 'class-validator';
import { BookingStatus } from 'prisma/generated/prisma/enums';
import { PaginationQueryDto } from 'src/common/pagination/dto/paginationQueryDto';

const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

const parseDate = (value: unknown, endOfDay = false) => {
  if (typeof value !== 'string') return value;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;

  const date = new Date(`${value}T00:00:00.000Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    return value;
  }

  if (endOfDay) {
    date.setUTCHours(23, 59, 59, 999);
  }

  return date;
};

@ValidatorConstraint({ name: 'IsValidDateRange', async: false })
class IsValidDateRange implements ValidatorConstraintInterface {
  validate(dateTo: unknown, args: ValidationArguments) {
    const dateFrom = (args.object as QueryBookingDto).dateFrom;

    if (!(dateFrom instanceof Date) || !(dateTo instanceof Date)) {
      return true;
    }

    return dateFrom.getTime() <= dateTo.getTime();
  }

  defaultMessage() {
    return 'dateFrom must be earlier than or equal to dateTo';
  }
}

export class QueryBookingDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Search bookings by car make, model, or description',
    example: 'Toyota',
    maxLength: 100,
  })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({
    description: 'Filter bookings by their current status',
    enum: BookingStatus,
    example: BookingStatus.PENDING,
  })
  @IsOptional()
  @IsEnum(BookingStatus)
  status?: BookingStatus;

  @ApiPropertyOptional({
    description: 'Beginning of the date range (inclusive)',
    example: '2026-12-10',
    type: String,
  })
  @IsOptional()
  @Transform(({ value }) => parseDate(value))
  @IsDate({ message: 'dateFrom must be a valid YYYY-MM-DD date' })
  dateFrom?: Date;

  @ApiPropertyOptional({
    description: 'End of the date range (inclusive)',
    example: '2026-12-20',
    type: String,
  })
  @IsOptional()
  @Transform(({ value }) => parseDate(value, true))
  @IsDate({ message: 'dateTo must be a valid YYYY-MM-DD date' })
  @Validate(IsValidDateRange)
  dateTo?: Date;
}

