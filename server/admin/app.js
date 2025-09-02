import express from "express";
import AdminJS from "adminjs";
import AdminJSExpress from "@adminjs/express";
import { Database, Resource, getModelByName } from "@adminjs/prisma";
import { PrismaClient } from "@prisma/client";
import Connect from "connect-pg-simple";
import session from "express-session";

const PORT = process.env.ADMIN_PORT || 3001;
const prisma = new PrismaClient();

const DEFAULT_ADMIN = {
  email: "admin@example.com",
  password: "password",
};

const authenticate = async (email, password) => {
  if (email === DEFAULT_ADMIN.email && password === DEFAULT_ADMIN.password) {
    return Promise.resolve(DEFAULT_ADMIN);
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
          // This tells AdminJS to use the 'email' field as the title for any linked user.
          titleProperty: "name",
        },
      },
      {
        resource: { model: getModelByName("Meeting"), client: prisma },
        options: {},
      },
      {
        resource: { model: getModelByName("Role"), client: prisma },
        options: {
          // This tells AdminJS to use the 'name' field as the title for any linked role.
          titleProperty: "name",
        },
      },
      {
        resource: { model: getModelByName("UserRole"), client: prisma },
        options: {
          // CORRECTED: Use the relation fields ('user', 'role') instead of the foreign keys.
          // AdminJS will use the `titleProperty` from the related resources to display the correct information.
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
