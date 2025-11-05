import { db } from "../db/connection.ts";
import { generateToken } from "../utils/jwt.ts";
import { hashPassword, comparePassword } from "../utils/password.ts";

import { eq } from "drizzle-orm";
import type { Request, Response } from "express";
import { users, type NewUser } from "../db/schema.ts";

export const register = async (
  req: Request<any, any, NewUser>,
  res: Response
) => {
  try {
    const { email, username, password } = req.body;
    const hashedPassword = await hashPassword(password);

    const [user] = await db
      .insert(users)
      .values({
        email,
        password: hashedPassword,
        username
      })
      .returning({
        id: users.id,
        email: users.email,
        username: users.username,
        lastName: users.lastName,
        firstName: users.lastName,
        createdAt: users.createdAt
      });

    const token = await generateToken({
      id: user.email,
      email: user.email,
      username: user.username
    });

    res
      .json({
        message: "user created",
        user,
        token
      })
      .status(200);
  } catch (error) {
    console.error("Register error", error);
    res.status(500).json({ error: "failed resgister" });
  }
};

export const login = async (req: Request<any, any, NewUser>, res: Response) => {
  try {
    const { email, password } = req.body;

    const user = await db.query.users.findFirst({
      where: eq(users.email, email)
    });

    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const isValidPassword = await comparePassword(password, user.password);

    if (!isValidPassword) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = await generateToken({
      id: user.id,
      email: user.email,
      username: user.username
    });

    res.status(201).json({
      message: "user logged in",
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
        createdAt: user.createdAt
      },
      token
    });
  } catch (error) {
    console.error("Login error", error);
    res.status(500).json({ error: "failed login" });
  }
};
