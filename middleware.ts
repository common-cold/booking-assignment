import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import type { JwtPayload } from "./utils/types";

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
    let header = req.headers.authorization;
    if (!header) {
        return res.status(401).json({
            "success": false,
            "data": null,
            "error": "UNAUTHORIZED"
        })
    }

    let token = header.split(" ")[1];
    let decoded: JwtPayload;
    try {
        decoded = jwt.verify(token!, process.env.JWT_SECRET!) as JwtPayload;
    } catch (e) {
        return res.status(401).json({
            "success": false,
            "data": null,
            "error": "UNAUTHORIZED"
        });
    }

    (req as any).userId = decoded.userId;
    (req as any).role = decoded.role;

    next()
}