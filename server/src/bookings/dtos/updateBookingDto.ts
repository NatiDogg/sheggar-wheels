import { PartialType } from "@nestjs/swagger";
import { CreateBookingDto } from "./createBookingDto";


export class UpdateBookingDto extends PartialType(CreateBookingDto){}