import bcrypt from "bcryptjs";

// Simple in-memory user store for demo
// In production, you should use your database
const ADMIN_USERS = [
  {
    email: "admin@example.com",
    password: "$2a$10$8qK8GzabHKZ8Nv8XpsF8OOYDXhGR5S1zQWdXN2KH8K0S7Ft/7zFq2", // 'password'
  },
];

export const authConfig = {
  authenticate: async (email, password) => {
    const user = ADMIN_USERS.find((u) => u.email === email);

    if (user && (await bcrypt.compare(password, user.password))) {
      return Promise.resolve({ email: user.email, id: user.email });
    }

    return null;
  },
  cookiePassword:
    process.env.ADMIN_COOKIE_SECRET || "complex-cookie-secret-change-this",
  cookieName: "adminjs",
};

// Helper function to hash passwords (for adding new admin users)
export async function hashPassword(password) {
  return await bcrypt.hash(password, 10);
}
