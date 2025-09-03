import express from "express";
import AdminJS from "adminjs";
import AdminJSExpress from "@adminjs/express";
import { Database, Resource, getModelByName } from "@adminjs/prisma";
import { PrismaClient } from "@prisma/client";
import Connect from "connect-pg-simple";
import session from "express-session";
import bcrypt from "bcrypt"; // Import bcrypt

const PORT = process.env.ADMIN_PORT || 3001;
const prisma = new PrismaClient();

// CORRECTED: This function now fetches roles correctly
const authenticate = async (email, password) => {
  // The Prisma query now correctly fetches the nested role name
  const user = await prisma.user.findUnique({
    where: { email },
    include: {
      roles: {
        // This is the UserRole[] relation
        select: {
          role: {
            // This is the Role relation within UserRole
            select: {
              name: true,
            },
          },
        },
      },
    },
  });

  if (user) {
    const isPasswordCorrect = await bcrypt.compare(password, user.password);
    // The check now looks at the nested role name
    const isAdmin = user.roles.some(
      (userRole) => userRole.role.name === "admin"
    );

    if (isPasswordCorrect && isAdmin) {
      // Return a plain object, excluding the password
      const { password: _, ...adminUser } = user;
      return adminUser;
    }
  }

  return null;
};

// Register Prisma adapter
AdminJS.registerAdapter({ Database, Resource });

const run = async () => {
  const app = express();

  // Attach Prisma models
  const admin = new AdminJS({
    resources: [
      {
        resource: { model: getModelByName("User"), client: prisma },
        options: {
          titleProperty: "email",
        },
      },
      {
        resource: { model: getModelByName("Meeting"), client: prisma },
        options: {},
      },
      {
        resource: { model: getModelByName("Role"), client: prisma },
        options: {
          titleProperty: "name",
        },
      },
      {
        resource: { model: getModelByName("UserRole"), client: prisma },
        options: {
          listProperties: ["id", "user", "role", "assignedAt"],
        },
      },
    ],
    rootPath: "/admin",
  });

  const ConnectSession = Connect(session);

  const sessionStore = new ConnectSession({
    conObject: {
      connectionString:
        process.env.DATABASE_URL ||
        "postgres://adminjs:mypassword@localhost:5432/adminjs",
      ssl:
        process.env.NODE_ENV === "production"
          ? { rejectUnauthorized: false }
          : false,
    },
    tableName: "session",
    createTableIfMissing: true,
  });

  const adminRouter = AdminJSExpress.buildAuthenticatedRouter(
    admin,
    {
      authenticate,
      cookieName: "adminjs",
      cookiePassword: "sessionsecret",
    },
    null,
    {
      store: sessionStore,
      resave: true,
      saveUninitialized: true,
      secret: "sessionsecret",
      cookie: {
        httpOnly: process.env.NODE_ENV === "production",
        secure: process.env.NODE_ENV === "production",
      },
      name: "adminjs",
    }
  );

  app.use(admin.options.rootPath, adminRouter);

  app.listen(PORT, () => {
    console.log(
      `AdminJS running at http://localhost:${PORT}${admin.options.rootPath}`
    );
  });
};

run().catch((err) => {
  console.error(err);
  prisma.$disconnect();
});
