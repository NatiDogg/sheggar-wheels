import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { BookingStatus } from 'prisma/generated/prisma/enums';

export const ReviewableBookingStatus = {
  APPROVED: BookingStatus.APPROVED,
  REJECTED: BookingStatus.REJECTED,
} as const;

export type ReviewableBookingStatus =
  (typeof ReviewableBookingStatus)[keyof typeof ReviewableBookingStatus];

const allowedStatuses = Object.values(ReviewableBookingStatus);

export class ReviewBookingRequestDto {
  @ApiProperty({
    enum: allowedStatuses,
    enumName: 'ReviewableBookingStatus',
    example: BookingStatus.APPROVED,
    description: 'Approval decision for a pending booking',
  })
  @IsEnum(ReviewableBookingStatus, {
    message: `Status must be one of: ${allowedStatuses.join(', ')}`,
  })
  status!: ReviewableBookingStatus;
}