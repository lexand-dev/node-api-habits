import { Router } from "express";
import { verifyAuthToken } from "../middleware/authentication.ts";

const router = Router();

router.use(verifyAuthToken);

router.get("/", (req, res) => {
  // Logic to send all habits
  return res.status(201).json({ message: "all users" });
});

router.get("/:id", (req, res) => {
  const id = req.params.id;
  res.status(200).json({ message: `one user ${id}` });
});

router.put("/:id", (req, res) => {
  res.status(200).json({ message: "user updated" });
});

router.delete("/:id", (req, res) => {
  res.status(200).json({ message: "deleted a user" });
});

export default router;
