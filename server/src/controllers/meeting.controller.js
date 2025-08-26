import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

// @desc    Create a new meeting
// @route   POST /api/meetings
// @access  Private
export const createMeeting = async (req, res) => {
  const { name, type, class: className, subject, board } = req.body;
  const creatorId = req.user.id; // From our `protect` middleware

  if (!name || !type) {
    return res
      .status(400)
      .json({ error: "Meeting name and type are required." });
  }

  // Validate the meeting type
  if (type !== "LECTURE" && type !== "STANDARD") {
    return res.status(400).json({ error: "Invalid meeting type." });
  }

  try {
    const meeting = await prisma.meeting.create({
      data: {
        name,
        type,
        class: className, // `class` is a reserved keyword, so we rename it
        subject,
        board,
        creatorId,
      },
    });

    res.status(201).json(meeting);
  } catch (err) {
    console.error("Error creating meeting:", err);
    res.status(500).json({ error: "Could not create meeting." });
  }
};

export const getAllMeetings = async (req, res) => {
  try {
    const meetings = await prisma.meeting.findMany({
      orderBy: {
        createdAt: "desc", // Show newest meetings first
      },
    });
    res.status(200).json(meetings);
  } catch (err) {
    console.error("Error fetching meetings:", err);
    res.status(500).json({ error: "Could not fetch meetings." });
  }
};
