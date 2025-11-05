import { db } from "../db/connection.ts";

import type { Request, Response } from "express";
import { eq, and, desc, inArray } from "drizzle-orm";
import { habitTags, habits, entries } from "../db/schema.ts";
import type { AuthenticatedRequest } from "../middleware/authentication.ts";

type NewHabit = {
  name: string;
  description?: string;
  frequency: string;
  targetCount?: number;
  tagIds?: string[];
};

type UpdateHabit = {
  name?: string;
  description?: string;
  frequency?: string;
  targetCount?: number;
  tagIds?: string[];
};

export const createHabit = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { name, description, frequency, targetCount, tagIds } =
      req.body as NewHabit;

    const result = await db.transaction(async (tx) => {
      const [newHabit] = await tx
        .insert(habits)
        .values({
          name,
          description,
          frequency,
          targetCount,
          userId: req.user.id
        })
        .returning();

      if (tagIds && tagIds.length > 0) {
        const habitTagsValues = tagIds.map((tagId: string) => ({
          habitId: newHabit.id,
          tagId: tagId
        }));

        await tx.insert(habitTags).values(habitTagsValues);
      }

      return newHabit;
    });

    res.status(201).json({ message: "Habit created", habit: result });
  } catch (error) {
    console.error("Error creating habit:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getHabits = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user.id;

    const habitsList = await db.query.habits.findMany({
      where: eq(habits.userId, userId),
      with: {
        habitTags: {
          with: {
            tag: true
          }
        }
      },
      orderBy: [desc(habits.createdAt)]
    });

    const habitWithTags = habitsList.map((habit) => {
      const tags = habit.habitTags.map((ht) => ht.tag);
      return {
        ...habit,
        tags,
        habitTags: undefined
      };
    });

    res.status(200).json({ habits: habitWithTags });
  } catch (error) {
    console.error("Error fetching habits:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getHabitById = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  try {
    const userId = req.user.id;
    const habitId = req.params.id;

    const habit = await db.query.habits.findFirst({
      where: and(eq(habits.id, habitId), eq(habits.userId, userId)),
      with: {
        entries: true,
        habitTags: {
          with: {
            tag: true
          }
        }
      }
    });

    if (!habit) {
      return res.status(404).json({ message: "Habit not found" });
    }

    const habitWithTags = {
      ...habit,
      tags: habit.habitTags.map((ht) => ht.tag),
      habitTags: undefined
    };

    res.status(200).json(habitWithTags);
  } catch (error) {
    console.error("Error fetching habit:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const updateHabit = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = req.params.id;
    const userId = req.user.id;
    const { name, description, frequency, targetCount, tagIds } =
      req.body as UpdateHabit;

    const existingHabit = await db.query.habits.findFirst({
      where: and(eq(habits.id, id), eq(habits.userId, userId))
    });

    if (!existingHabit) {
      return res.status(404).json({ message: "Habit not found" });
    }

    const result = await db.transaction(async (tx) => {
      const [updatedHabit] = await db
        .update(habits)
        .set({
          name: name ?? existingHabit.name,
          description: description ?? existingHabit.description,
          frequency: frequency ?? existingHabit.frequency,
          targetCount: targetCount ?? existingHabit.targetCount,
          updatedAt: new Date()
        })
        .where(and(eq(habits.id, id), eq(habits.userId, userId)))
        .returning();

      if (tagIds) {
        // beacuse is the person decided todo
        await tx.delete(habitTags).where(eq(habitTags.habitId, id));

        if (tagIds.length > 0) {
          const habitTagsValues = tagIds.map((tagId: string) => ({
            habitId: id,
            tagId: tagId
          }));

          await tx.insert(habitTags).values(habitTagsValues);
        }
      }

      return updatedHabit;
    });

    res.status(200).json({ message: "Habit updated", habit: result });
  } catch (error) {
    console.error("Error updating habit:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const deleteHabit = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = req.params.id;
    const userId = req.user.id;

    const deletedCount = await db
      .delete(habits)
      .where(and(eq(habits.id, id), eq(habits.userId, userId)));

    if (deletedCount === 0) {
      return res.status(404).json({ message: "Habit not found" });
    }

    res.status(200).json({ message: "Habit deleted" });
  } catch (error) {
    console.error("Error deleting habit:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const markHabitCompleted = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  try {
    const id = req.params.id;
    const userId = req.user.id;

    const habit = await db.query.habits.findFirst({
      where: and(eq(habits.id, id), eq(habits.userId, userId))
    });

    if (!habit) {
      return res.status(404).json({ message: "Habit not found" });
    }

    await db.insert(entries).values({
      habitId: id,
      completion_date: new Date()
    });

    res.status(200).json({ message: "Habit marked as completed" });
  } catch (error) {
    console.error("Error marking habit as completed:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
