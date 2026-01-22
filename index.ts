import { PrismaPg } from "@prisma/adapter-pg";
import express, { json } from "express";
import { Prisma, PrismaClient } from "./db/generated/prisma/client";
import type { CreateHotelArgs, CreateRoomArgs, JwtPayload, LocalRoom, Role, SigninArgs, SignupArgs } from "./utils/types";
import { createHotelSchema, createRoomSchema, signinSchema, signupSchema } from "./utils/zod";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { authMiddleware } from "./middleware";

const app = express();
app.use(json())


const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL!
});
const prisma = new PrismaClient({
    adapter
});


app.post("/api/auth/signup", async(req, res) => {
    const body: SignupArgs = req.body;

    const result = signupSchema.safeParse(body);
    if (!result.success) {
        return res.status(400).json({
            "success": false,
            "data": null,
            "error": "INVALID_REQUEST"
        });
    }

    const existingUser = await prisma.user.findUnique({
        where: {
            email: body.email
        }
    });

    if (existingUser) {
        return res.status(400).json({
            "success": false,
            "data": null,
            "error": "EMAIL_ALREADY_EXISTS"
        });
    }

    const hashedPass = await bcrypt.hash(body.password, 1);

    let role: Role;
    if (!body.role) {
        role = "customer"
    } else {
        role = body.role
    }

    const dbUser = await prisma.user.create({
        data: {
            email: body.email,
            name: body.name,
            password: hashedPass,
            role: role,
            phone: body.phone,
        }
    });

    return res.status(201).json({
        "success": true,
        "data": {
            "id": dbUser.id,
            "name": dbUser.name,
            "email": dbUser.email,
            "role": dbUser.role,
            "phone": dbUser.phone
        },
        "error": null
    })
});

app.post("/api/auth/login", async(req, res) => {
    const body: SigninArgs = req.body;

    const result = signinSchema.safeParse(body);
    if (!result.success) {
        return res.status(400).json({
            "success": false,
            "data": null,
            "error": "INVALID_REQUEST"
        });
    }

    const dbUser = await prisma.user.findUnique({
        where: {
            email: body.email
        }
    });

    if (!dbUser) {
        return res.status(401).json({
            "success": false,
            "data": null,
            "error": "INVALID_CREDENTIALS"
        })
    }

    const matches = await bcrypt.compare(body.password, dbUser.password);

    if (!matches) {
        return res.status(401).json({
            "success": false,
            "data": null,
            "error": "INVALID_CREDENTIALS"
        })
    }

    const payload: JwtPayload = {
        userId: dbUser.id,
        role: dbUser.role
    }

    const token = jwt.sign(JSON.stringify(payload), process.env.JWT_SECRET!);

    return res.status(200).json({
        "success": true,
        "data": {
            "token": token,
            "user": {
                "id": dbUser.id,
                "name": dbUser.name,
                "email": dbUser.email,
                "role": dbUser.role
            }
        },
        "error": null
    });
});

app.post("/api/hotels", authMiddleware, async(req, res) => {
    const userId = (req as any).userId;
    const role = (req as any).role as Role;

    const body: CreateHotelArgs = req.body;

    const result = createHotelSchema.safeParse(body);
    if (!result.success) {
        return res.status(400).json({
            "success": false,
            "data": null,
            "error": "INVALID_REQUEST"
        });
    }

    if (role != "owner") {
        return res.status(400).json({
            "success": false,
            "data": null,
            "error": "FORBIDDEN"
        })
    }

    const dbHotel = await prisma.hotel.create({
        data: {
            owner_id: userId,
            name: body.name,
            description: body.description,
            city: body.city,
            country: body.country,
            amenities: body.amenities,
        }
    });

    return res.status(201).json({
        "success": true,
        "data": {
            "id": dbHotel.id,
            "ownerId": userId,
            "name": dbHotel.name,
            "description": dbHotel.description,
            "city": dbHotel.city,
            "country": dbHotel.country,
            "amenities": dbHotel.amenities,
            "rating": dbHotel.rating,
            "totalReviews": 0
        },
        "error": null
    })
});

app.post("/api/hotels/:hotelId/rooms", authMiddleware, async(req, res) => {
    const userId = (req as any).userId;
    const role = (req as any).role as Role;

    const body: CreateRoomArgs = req.body;
    const hotelId = req.params["hotelId"];

    const result = createRoomSchema.safeParse(body);
    if (!result.success) {
        return res.status(400).json({
            "success": false,
            "data": null,
            "error": "INVALID_REQUEST"
        });
    }

    if (role != "owner") {
        return res.status(400).json({
            "success": false,
            "data": null,
            "error": "FORBIDDEN"
        })
    }

    const existingHotel = await prisma.hotel.findUnique({
        where: {
            id: hotelId
        }
    });

    if (!existingHotel) {
        return res.status(400).json({
            "success": false,
            "data": null,
            "error": "HOTEL_NOT_FOUND"
        })
    }

    if (existingHotel.owner_id != userId) {
        return res.status(400).json({
            "success": false,
            "data": null,
            "error": "FORBIDDEN"
        })
    }

    const existingRoom = await prisma.room.findFirst({
        where: {
            hotel_id: existingHotel.id,
            room_number: Number.parseInt(body.roomNumber)
        }
    });

    if (existingRoom) {
        return res.status(400).json({
            "success": false,
            "data": null,
            "error": "ROOM_ALREADY_EXISTS"
        })
    }

    const dbRoom = await prisma.room.create({
        data: {
            hotel_id: hotelId,
            room_number: Number.parseInt(body.roomNumber),
            room_type: body.roomType,
            price_per_night: body.pricePerNight,
            max_occupancy: body.maxOccupancy,
        }
    });

    return res.status(201).json({
        "success": true,
        "data": {
            "id": dbRoom.id,
            "hotelId": dbRoom.hotel_id,
            "roomNumber": dbRoom.room_number.toString(),
            "roomType": dbRoom.room_type,
            "pricePerNight": dbRoom.price_per_night,
            "maxOccupancy": dbRoom.max_occupancy,
        },
        "error": null
    })
});

app.get("/api/hotels/:hotelId", authMiddleware, async(req, res) => {
    const userId = (req as any).userId;
    const role = (req as any).role as Role;

    const hotelId = req.params["hotelId"];

    const existingHotel = await prisma.hotel.findUnique({
        where: {
            id: hotelId
        }
    });

    if (!existingHotel) {
        return res.status(404).json({
            "success": false,
            "data": null,
            "error": "HOTEL_NOT_FOUND"
        })
    }

    const existingRooms = await prisma.room.findMany({
        where: {
            hotel_id: existingHotel.id
        }
    });

    let rooms: LocalRoom[] = [];
    if (!existingRooms || existingRooms.length == 0) {
        rooms = [];
    } else {
        existingRooms.map(r => {
            rooms.push({
                id: r.id,
                roomNumber: r.room_number.toString(),
                roomType: r.room_type,
                pricePerNight: parseFloat(r.price_per_night.toString()),
                maxOccupancy: r.max_occupancy 
            })
        })
    }

    let existingReviews = await prisma.review.findMany({
        where: {
            hotel_id: hotelId
        }
    });

    let reviewCount;
    if (!existingReviews || existingReviews.length == 0) {
        reviewCount = 0;
    } else {
        reviewCount = existingReviews.length;
    }


    return res.status(201).json({
        "success": true,
        "data": {
            "id": existingHotel.id,
            "ownerId": existingHotel.owner_id,
            "name": existingHotel.name,
            "description": existingHotel.description,
            "city": existingHotel.city,
            "country": existingHotel.country,
            "amenities": existingHotel.amenities,
            "rating": existingHotel.rating,
            "totalReviews": reviewCount,
            "rooms": rooms
        },
        "error": null
    })
});


app.post("/api/bookings", authMiddleware, async(req, res) => {

});


app.listen(3000);