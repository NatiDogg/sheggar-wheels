import {
    BadGatewayException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, PaymentStatus } from 'prisma/generated/prisma/enums';
import { PrismaService } from 'src/prisma/prisma.service';
import {env} from '../utils/zodEnvValidator'
import { createHmac, randomBytes, timingSafeEqual } from 'crypto';
@Injectable()
export class PaymentsService {
  private readonly MAX_PAYMENT_ATTEMPTS = 3;

  constructor(private prisma: PrismaService,) {}

  async initializePayment(bookingId: string, renterId: string) {
    const now = new Date();

    const booking = await this.prisma.booking.findFirst({
      where: {
        id: bookingId,
        renterId,
        status: BookingStatus.APPROVED,
        paymentDeadline: { gt: now },
      },
      include: {
        payment: true,
        renter: {select: {name: true, email: true}}
      },
    });

    if (!booking) {
      throw new NotFoundException(
        'Booking not found, not approved, or the payment deadline has passed.',
      );
    }

    if (booking.payment?.status === PaymentStatus.COMPLETED) {
      throw new ConflictException('This booking has already been paid.');
    }

    if (
      booking.payment &&
      booking.payment.attemptCount >= this.MAX_PAYMENT_ATTEMPTS
    ) {
      throw new ConflictException(
        'You have reached the maximum number of payment attempts.',
      );
    }

    if (booking.payment?.checkoutUrl) {
       return { checkoutUrl: booking.payment.checkoutUrl };
    }

    const reference = `SW-${randomBytes(8).toString('hex')}`;

    const [firstName, ...rest] = booking.renter.name.trim().split(' ')
    const body = {
      amount: booking.totalPrice.mul(100).toNumber(),
      currency: 'ETB',
      merchant_reference: reference,
      customer: {
        first_name: firstName,
        last_name: rest.join(' ') || firstName,
        email: booking.renter.email,
      },
      return_url: `https://example.com/bookings/${booking.id}`,
    };

    const response = await fetch(
      'https://api.chapa.global/v2/payments/hosted',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.CHAPA_SECRET_KEY}`,
          'Content-Type': 'application/json',
          'Idempotency-Key': reference,
        },
        body: JSON.stringify(body),
      },
    );
    const result = await response.json();
  
    if (!response.ok || result.status !== 'success') {
      throw new BadGatewayException('Could not start the payment. Please try again.');
    }

    const checkoutUrl: string = result.data.checkout_url;

    await this.prisma.payment.upsert({
         where:{bookingId: booking.id},
         create:{
                 bookingId: booking.id,
                 amount: booking.totalPrice,
                  chapaReference: reference,
                  checkoutUrl
         },
         update:{
          amount: booking.totalPrice,
            chapaReference: reference,
             checkoutUrl,
         }
    })

    return { checkoutUrl };

    
  }

  async verifyPayment(bookingId: string, renterId: string) {
  const booking = await this.prisma.booking.findFirst({
    where: { id: bookingId, renterId },
    include: { payment: true },
  });

  if (!booking) {
    throw new NotFoundException('Booking not found.');
  }

  const payment = booking.payment;

  if (!payment?.chapaReference) {
    throw new NotFoundException('No payment has been started for this booking.');
  }

  
  if (payment.status === PaymentStatus.COMPLETED) {
    return { status: payment.status };
  }

 
  const response = await fetch(
    `https://api.chapa.global/v2/payments/${payment.chapaReference}/verify`,
    { headers: { Authorization: `Bearer ${env.CHAPA_SECRET_KEY}` } },
  );
  const result = await response.json();
  console.log(response.status, result);

  if (!response.ok || result.status !== 'success') {
    throw new BadGatewayException('Could not verify the payment. Please try again.');
  }


  const isPaid =
    result.data.status === 'SUCCESS' &&
    result.data.merchant_reference === payment.chapaReference &&
    result.data.currency === 'ETB' &&
    Number(result.data.amount) >= payment.amount.mul(100).toNumber();

  if (!isPaid) {
    const hasFailed = ['FAILED', 'CANCELLED'].includes(result.data.status);

    if (!hasFailed) {
      return { status: payment.status }; // still waiting
    }

    await this.prisma.payment.updateMany({
      where: { id: payment.id, checkoutUrl: { not: null } },
      data: { attemptCount: { increment: 1 }, checkoutUrl: null },
    });
    const current = await this.prisma.payment.findUniqueOrThrow({
      where: { id: payment.id },
    });

    if (current.attemptCount >= this.MAX_PAYMENT_ATTEMPTS) {
      await this.prisma.$transaction([
        this.prisma.payment.update({
          where: { id: payment.id },
          data: { status: PaymentStatus.FAILED },
        }),
        this.prisma.booking.updateMany({
          where: { id: bookingId, status: BookingStatus.APPROVED },
          data: { status: BookingStatus.EXPIRED },
        }),
      ]);

      return { status: PaymentStatus.FAILED };
    }
    return { status: 'FAILED_ATTEMPT' };
  }

  const updated = await this.prisma.payment.update({
    where: { id: payment.id },
    data: { status: PaymentStatus.COMPLETED, paymentDate: new Date() },
  });

  return { status: updated.status };
}
   private isValidSignature(rawBody: Buffer, signature?: string){
        if (!signature) return false;

        const expected = createHmac('sha256', env.CHAPA_WEBHOOK_SECRET).update(rawBody).digest('hex')
        const received = Buffer.from(signature);
        const correct = Buffer.from(expected);

        return received.length === correct.length && timingSafeEqual(received, correct);
   }
}
