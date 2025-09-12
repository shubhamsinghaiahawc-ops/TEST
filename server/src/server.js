import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { AccessToken, TrackSource } from "livekit-server-sdk";

// --- Load Environment Variables ---
dotenv.config();

// --- Initialize Prisma Client ---
const prisma = new PrismaClient();

// --- Constants ---
const SALT_ROUNDS = 10;
const API_KEY = process.env.LIVEKIT_API_KEY;
const API_SECRET = process.env.LIVEKIT_API_SECRET;
const JWT_SECRET = process.env.JWT_SECRET;

// --- JWT Helper ---
const generateToken = (id) => {
  return jwt.sign({ id }, JWT_SECRET, { expiresIn: "1d" });
};

// --- Middleware ---
const protect = async (req, res, next) => {
  let token;
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    try {
      token = req.headers.authorization.split(" ")[1];
      const decoded = jwt.verify(token, JWT_SECRET);
      const user = await prisma.user.findUnique({
        where: { id: decoded.id },
        include: { roles: { select: { role: { select: { name: true } } } } },
      });
      if (!user) {
        return res.status(401).json({ error: "No user found with this token" });
      }
      const { password, ...userWithoutPassword } = user;
      req.user = {
        ...userWithoutPassword,
        roles: user.roles.map((userRole) => userRole.role),
      };
      next();
    } catch (err) {
      return res.status(401).json({ error: "Not authorized, token failed" });
    }
  }
  if (!token) {
    return res.status(401).json({ error: "Not authorized, no token" });
  }
};

const protectFromQuery = async (req, res, next) => {
  let token;
  if (req.query.token) {
    try {
      token = req.query.token;
      const decoded = jwt.verify(token, JWT_SECRET);
      const user = await prisma.user.findUnique({
        where: { id: decoded.id },
        include: { roles: { select: { role: { select: { name: true } } } } },
      });
      if (!user) {
        return res.status(401).json({ error: "No user found with this token" });
      }
      const { password, ...userWithoutPassword } = user;
      req.user = {
        ...userWithoutPassword,
        roles: user.roles.map((userRole) => userRole.role),
      };
      next();
    } catch (err) {
      return res.status(401).json({ error: "Not authorized, token failed" });
    }
  }
  if (!token) {
    return res.status(401).json({ error: "Not authorized, no token in query" });
  }
};

// --- Controllers ---

const authController = {
  register: async (req, res) => {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ error: "Please provide all required fields." });
    }
    try {
      const existingUser = await prisma.user.findUnique({ where: { email } });
      if (existingUser) {
        return res
          .status(400)
          .json({ error: "User with this email already exists." });
      }
      const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
      const roleName = role || "student";
      const userRole = await prisma.role.findUnique({
        where: { name: roleName },
      });
      if (!userRole) {
        return res.status(400).json({ error: `Role '${roleName}' not found.` });
      }
      const user = await prisma.user.create({
        data: {
          name,
          email,
          password: hashedPassword,
          roles: { create: [{ roleId: userRole.id }] },
        },
        include: { roles: { select: { role: { select: { name: true } } } } },
      });
      const token = generateToken(user.id);
      const { password: _, ...userWithoutPassword } = user;
      const simplifiedUser = {
        ...userWithoutPassword,
        roles: user.roles.map((ur) => ur.role),
      };
      res.status(201).json({ token, user: simplifiedUser });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Server error during registration." });
    }
  },
  login: async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
      return res
        .status(400)
        .json({ error: "Please provide email and password." });
    }
    try {
      const user = await prisma.user.findUnique({
        where: { email },
        include: { roles: { select: { role: { select: { name: true } } } } },
      });
      if (user && (await bcrypt.compare(password, user.password))) {
        const token = generateToken(user.id);
        const { password: _, ...userWithoutPassword } = user;
        const simplifiedUser = {
          ...userWithoutPassword,
          roles: user.roles.map((ur) => ur.role),
        };
        res.json({ token, user: simplifiedUser });
      } else {
        res.status(401).json({ error: "Invalid credentials." });
      }
    } catch (err) {
      res.status(500).json({ error: "Server error during login." });
    }
  },
  getMe: async (req, res) => {
    res.status(200).json(req.user);
  },
};

const livekitController = {
  generateToken: async (req, res) => {
    const user = req.user;
    const { meetingId } = req.body;
    if (!meetingId) {
      return res.status(400).json({ error: "Meeting ID is required." });
    }
    try {
      const participantRecord = await prisma.participant.findUnique({
        where: {
          meetingId_userId: {
            meetingId: meetingId,
            userId: user.id,
          },
        },
        include: {
          meeting: {
            select: { type: true },
          },
        },
      });

      if (!participantRecord) {
        return res
          .status(403)
          .json({ error: "You are not authorized to join this meeting." });
      }

      const meetingType = participantRecord.meeting.type;

      const generatePermissions = (userRoles, type) => {
        const isMainLecturer = userRoles.some(
          (r) => r.name === "main_lecturer"
        );
        const isAdmin = userRoles.some((r) => r.name === "admin");
        if (type === "STANDARD") {
          return {
            canPublish: true,
            canPublishData: true,
            canPublishSources: [TrackSource.CAMERA, TrackSource.MICROPHONE],
          };
        }
        if (type === "LECTURE") {
          if (isMainLecturer || isAdmin) {
            return {
              canPublish: true,
              canPublishData: true,
              canPublishSources: [
                TrackSource.CAMERA,
                TrackSource.MICROPHONE,
                TrackSource.SCREEN_SHARE,
              ],
            };
          }
          return { canPublish: false, canPublishData: true };
        }
        return { canPublish: false };
      };

      const videoGrant = {
        room: meetingId,
        roomJoin: true,
        canSubscribe: true,
        ...generatePermissions(user.roles, meetingType),
      };
      const at = new AccessToken(API_KEY, API_SECRET, {
        identity: user.id,
        name: user.name,
        metadata: JSON.stringify({ roles: user.roles.map((r) => r.name) }),
      });
      at.addGrant(videoGrant);
      const token = await at.toJwt();
      res.json({ token });
    } catch (err) {
      console.error("Error creating token:", err);
      res.status(500).json({ error: err?.message || "Server error" });
    }
  },
  generateTokenFromUrl: async (req, res) => {
    await livekitController.generateToken(req, res);
  },
};

const meetingController = {
  createMeeting: async (req, res) => {
    const { name, type, allowedUserIds = [] } = req.body;
    const creatorId = req.user.id;
    if (!name || !type) {
      return res
        .status(400)
        .json({ error: "Meeting name and type are required." });
    }

    const participantIds = new Set(allowedUserIds);
    participantIds.add(creatorId);

    try {
      const newMeeting = await prisma.$transaction(async (tx) => {
        const meeting = await tx.meeting.create({
          data: {
            name,
            type,
            creatorId,
          },
        });

        await tx.participant.createMany({
          data: Array.from(participantIds).map((userId) => ({
            meetingId: meeting.id,
            userId: userId,
          })),
        });
        return meeting;
      });
      res.status(201).json(newMeeting);
    } catch (err) {
      console.error("Error creating meeting:", err);
      res.status(500).json({ error: "Could not create meeting." });
    }
  },
  getAllMeetings: async (req, res) => {
    try {
      const meetings = await prisma.meeting.findMany({
        where: {
          participants: { some: { userId: req.user.id } },
        },
        orderBy: { createdAt: "desc" },
      });
      res.status(200).json(meetings);
    } catch (err) {
      console.error("Error fetching meetings:", err);
      res.status(500).json({ error: "Could not fetch meetings." });
    }
  },

  // --- START: NEW CONTROLLER FUNCTION ---
  addOrCheckParticipant: async (req, res) => {
    const { meetingId } = req.params;
    const { email } = req.body;
    const requestorId = req.user.id;

    if (!email) {
      return res.status(400).json({ error: "User email is required." });
    }

    try {
      // 1. Find the meeting and verify the requestor is the creator
      const meeting = await prisma.meeting.findUnique({
        where: { id: meetingId },
      });

      if (!meeting) {
        return res.status(404).json({ error: "Meeting not found." });
      }

      // Authorization check: Only allow the creator to add participants
      if (meeting.creatorId !== requestorId) {
        return res
          .status(403)
          .json({ error: "Only the meeting creator can add participants." });
      }

      // 2. Find the user to be added by their email
      const userToAdd = await prisma.user.findUnique({
        where: { email },
        select: { id: true }, // Only need the ID
      });

      if (!userToAdd) {
        return res
          .status(404)
          .json({ error: "User with the provided email not found." });
      }

      // 3. Check if the user is already a participant
      const existingParticipant = await prisma.participant.findUnique({
        where: {
          meetingId_userId: {
            meetingId: meetingId,
            userId: userToAdd.id,
          },
        },
      });

      if (existingParticipant) {
        return res.status(200).json({
          success: true,
          message: "Participant already has access to the meeting.",
        });
      }

      // 4. If not, add the new user as a participant
      await prisma.participant.create({
        data: {
          meetingId: meetingId,
          userId: userToAdd.id,
        },
      });

      res.status(201).json({
        success: true,
        message: "Participant successfully added to the meeting.",
      });
    } catch (err) {
      console.error("Error adding participant:", err);
      res.status(500).json({ error: "Could not add participant." });
    }
  },
  // --- END: NEW CONTROLLER FUNCTION ---
};

const userController = {
  getAllUsers: async (req, res) => {
    try {
      const users = await prisma.user.findMany({
        where: {
          AND: [
            { roles: { some: { role: { name: { not: "main_lecturer" } } } } },
            { roles: { some: { role: { name: { not: "admin" } } } } },
            { id: { not: req.user.id } },
          ],
        },
        select: { id: true, name: true, email: true },
      });
      res.status(200).json(users);
    } catch (err) {
      console.error("Error fetching users:", err);
      res.status(500).json({ error: "Could not fetch users." });
    }
  },
};

// --- Express App Setup & Routes ---
const app = express();
app.use(cors({ origin: "http://localhost:5173", credentials: true }));
app.use(express.json());

const authRouter = express.Router();
authRouter.post("/register", authController.register);
authRouter.post("/login", authController.login);
authRouter.get("/me", protect, authController.getMe);
app.use("/api/auth", authRouter);

const livekitRouter = express.Router();
livekitRouter.post("/token", protect, livekitController.generateToken);
livekitRouter.get(
  "/join/:meetingId",
  protectFromQuery,
  livekitController.generateTokenFromUrl
);
app.use("/api/livekit", livekitRouter);

const meetingRouter = express.Router();
meetingRouter.post("/", protect, meetingController.createMeeting);
meetingRouter.get("/", protect, meetingController.getAllMeetings);

meetingRouter.post(
  "/:meetingId/participants",
  protect,
  meetingController.addOrCheckParticipant
);

app.use("/api/meetings", meetingRouter);

const userRouter = express.Router();
userRouter.get("/", protect, userController.getAllUsers);
app.use("/api/users", userRouter);

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`Server is running on port ${port}`));
