
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { BookingStatus } from 'prisma/generated/prisma/enums';
import { PaginationQueryDto } from 'src/common/pagination/dto/paginationQueryDto';

const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class QueryBookingDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Search bookings by car make or model',
    example: 'Toyota',
    maxLength: 100,
  })
  @IsOptional()
  @Transform(trimString)
  @IsString({ message: 'Search query must be a string' })
  @MaxLength(100, { message: 'Search query must not exceed 100 characters' })
  search?: string;

  @ApiPropertyOptional({
    description: 'Filter bookings by their current status',
    enum: BookingStatus,
    example: BookingStatus.PENDING,
  })
  @IsOptional()
  @IsEnum(BookingStatus, {
    message: 'Invalid booking status',
  })
  status?: BookingStatus;

 

  @ApiPropertyOptional({
    description: 'Earliest rental start date (ISO 8601)',
    example: '2026-12-01T00:00:00.000Z',
  })
  @IsOptional()
  @IsDateString({}, { message: 'startDateFrom must be a valid date' })
  startDateFrom?: string;

  @ApiPropertyOptional({
    description: 'Latest rental start date (ISO 8601)',
    example: '2026-12-31T23:59:59.999Z',
  })
  @IsOptional()
  @IsDateString({}, { message: 'startDateTo must be a valid date' })
  startDateTo?: string;

  @ApiPropertyOptional({
    description: 'Earliest rental end date (ISO 8601)',
    example: '2026-12-01T00:00:00.000Z',
  })
  @IsOptional()
  @IsDateString({}, { message: 'endDateFrom must be a valid date' })
  endDateFrom?: string;

  @ApiPropertyOptional({
    description: 'Latest rental end date (ISO 8601)',
    example: '2026-12-31T23:59:59.999Z',
  })
  @IsOptional()
  @IsDateString({}, { message: 'endDateTo must be a valid date' })
  endDateTo?: string;

 
}
