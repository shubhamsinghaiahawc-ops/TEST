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
  return jwt.sign({ id }, JWT_SECRET, {
    expiresIn: "1d",
  });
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

      // UPDATED: Fetch user and include their roles
      const user = await prisma.user.findUnique({
        where: { id: decoded.id },
        include: {
          roles: {
            select: { name: true }, // Select only the role names
          },
        },
      });

      if (!user) {
        return res.status(401).json({ error: "No user found with this token" });
      }

      // Exclude password from the user object
      const { password, ...userWithoutPassword } = user;
      req.user = userWithoutPassword;

      next();
    } catch (err) {
      return res.status(401).json({ error: "Not authorized, token failed" });
    }
  }

  if (!token) {
    return res.status(401).json({ error: "Not authorized, no token" });
  }
};

// --- Controllers ---

// Auth Controller
const authController = {
  register: async (req, res) => {
    // UPDATED: Destructure new fields
    const { name, email, password, role, class: className, board } = req.body;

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
      const roleName = role || "student"; // Default to student

      // UPDATED: Create user and connect to a role
      const user = await prisma.user.create({
        data: {
          name,
          email,
          password: hashedPassword,
          class: className,
          board,
          roles: {
            connect: { name: roleName }, // This connects the new user to a role from the Role table
          },
        },
        include: {
          roles: { select: { name: true } },
        },
      });

      const token = generateToken(user.id);
      const { password: _, ...userWithoutPassword } = user;

      res.status(201).json({
        token,
        user: userWithoutPassword,
      });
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
      // UPDATED: Include roles on login
      const user = await prisma.user.findUnique({
        where: { email },
        include: {
          roles: {
            select: { name: true },
          },
        },
      });

      if (user && (await bcrypt.compare(password, user.password))) {
        const token = generateToken(user.id);
        const { password: _, ...userWithoutPassword } = user;
        res.json({
          token,
          user: userWithoutPassword,
        });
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

// LiveKit Controller
const livekitController = {
  generateToken: async (req, res) => {
    const user = req.user;
    const { meetingId } = req.body;

    if (!meetingId) {
      return res.status(400).json({ error: "Meeting ID is required." });
    }

    // UPDATED: Logic now checks an array of roles
    const generatePermissions = (userRoles, meetingType) => {
      const isMainLecturer = userRoles.some((r) => r.name === "main_lecturer");
      const isAdmin = userRoles.some((r) => r.name === "admin");

      if (meetingType === "STANDARD") {
        return {
          canPublish: true,
          canPublishData: true,
          canPublishSources: [TrackSource.CAMERA, TrackSource.MICROPHONE],
        };
      }
      if (meetingType === "LECTURE") {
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

    try {
      const meeting = await prisma.meeting.findUnique({
        where: { id: meetingId },
      });
      if (!meeting)
        return res.status(404).json({ error: "Meeting not found." });

      const videoGrant = {
        room: meeting.id,
        roomJoin: true,
        canSubscribe: true,
        ...generatePermissions(user.roles, meeting.type),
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
};

// Meeting Controller
const meetingController = {
  createMeeting: async (req, res) => {
    const { name, type, class: className, subject, board } = req.body;
    const creatorId = req.user.id;

    if (!name || !type)
      return res
        .status(400)
        .json({ error: "Meeting name and type are required." });
    if (type !== "LECTURE" && type !== "STANDARD")
      return res.status(400).json({ error: "Invalid meeting type." });

    try {
      const meeting = await prisma.meeting.create({
        data: { name, type, class: className, subject, board, creatorId },
      });
      res.status(201).json(meeting);
    } catch (err) {
      console.error("Error creating meeting:", err);
      res.status(500).json({ error: "Could not create meeting." });
    }
  },
  getAllMeetings: async (req, res) => {
    try {
      const meetings = await prisma.meeting.findMany({
        orderBy: { createdAt: "desc" },
      });
      res.status(200).json(meetings);
    } catch (err) {
      console.error("Error fetching meetings:", err);
      res.status(500).json({ error: "Could not fetch meetings." });
    }
  },
};

// --- Express App Setup ---
const app = express();
app.use(cors({ origin: "http://localhost:5173", credentials: true }));
app.use(express.json());

// --- Routes ---
const authRouter = express.Router();
authRouter.post("/register", authController.register);
authRouter.post("/login", authController.login);
authRouter.get("/me", protect, authController.getMe);
app.use("/api/auth", authRouter);

const livekitRouter = express.Router();
livekitRouter.post("/token", protect, livekitController.generateToken);
app.use("/api/livekit", livekitRouter);

const meetingRouter = express.Router();
meetingRouter.post("/", protect, meetingController.createMeeting);
meetingRouter.get("/", protect, meetingController.getAllMeetings);
app.use("/api/meetings", meetingRouter);

// --- Start Server ---
const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`✅ Server is running on port ${port}`));
