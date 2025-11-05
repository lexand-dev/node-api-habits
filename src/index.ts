import express from "express";
import cors from "cors";
import morgan from "morgan";
import helmet from "helmet";
import { env } from "../env.ts";

import authRoutes from "./routes/auth-routes.ts";
import userRoutes from "./routes/user-routes.ts";
import habitRoutes from "./routes/habit-routes.ts";
import { errorHandler } from "./middleware/errorHandler.ts";

const PORT = env.PORT || 3000;

const app = express();

// Middlewares
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));

// Ping
app.get("/health", (req, res) => {
  return res.json({
    server: "server is stable"
  });
});

app.use(errorHandler);

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/habits", habitRoutes);

app.listen(PORT, () => {
  console.log(`server is running in port ${PORT} !!`);
});
