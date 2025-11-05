import { z } from "zod";
import { Router } from "express";
import { validateBody, validateParams } from "../middleware/validation.ts";
import { verifyAuthToken } from "../middleware/authentication.ts";
import {
  createHabit,
  deleteHabit,
  getHabitById,
  getHabits,
  markHabitCompleted,
  updateHabit
} from "../controllers/habits-controller.ts";

const habitSchema = z.object({
  name: z.string(),
  description: z.string().optional(),
  frequency: z.string(),
  targetCount: z.number().optional(),
  tagIds: z.array(z.string()).optional()
});

const habitIdParamSchema = z.object({
  id: z.string().uuid()
});

const router = Router();

// Apply authentication middleware to all habit routes
router.use(verifyAuthToken);

router.get("/", getHabits);

router.get("/:id", validateParams(habitIdParamSchema), getHabitById);

router.post("/", validateBody(habitSchema), createHabit);

router.delete("/:id", validateParams(habitIdParamSchema), deleteHabit);

router.put(
  "/:id/completed",
  validateParams(habitIdParamSchema),
  markHabitCompleted
);

router.patch(
  "/:id",
  validateBody(habitSchema),
  validateParams(habitIdParamSchema),
  updateHabit
);

export default router;
