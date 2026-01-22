import z from "zod";

export const signupSchema = z.object({
    name: z.string(),
    email: z.email(),
    password: z.string(),
    role: z.enum(["customer", "owner"]).default("customer"),
    phone: z.string().optional()
});

export const signinSchema = z.object({
    email: z.email(),
    password: z.string()
});

export const createHotelSchema = z.object({
    name: z.string(),
    description: z.string(),
    city: z.string(),
    country: z.string(),
    amenities: z.array(z.string()).optional(),
})

export const createRoomSchema = z.object({
    roomNumber: z.string(),
    roomType: z.string(),
    pricePerNight: z.number(),
    maxOccupancy: z.number(),
})