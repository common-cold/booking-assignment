import { string } from "zod"

export type Role = "customer" | "owner"

export type JwtPayload = {
    userId: string,
    role: Role
}

export type SignupArgs = {
    name: string
    email: string
    password: string
    role: Role
    phone: string
}

export type SigninArgs = {
    email: string
    password: string
}

export type CreateHotelArgs = {
    name: string
    description: string
    city: string
    country: string
    amenities: string[]
}

export type CreateRoomArgs = {
    roomNumber: string,
    roomType: string,
    pricePerNight: number,
    maxOccupancy: number
}

export type BookRoomArgs = {
    roomId: string,
    checkInDate: string,
    checkOutDate: string,
    guests: number
}

export interface LocalRoom {
    id: string;
    roomNumber: string;
    roomType: string;
    pricePerNight: number;
    maxOccupancy: number;
}

 