export const adminOptions = {
  rootPath: "/admin",
  branding: {
    companyName: "Your App Admin",
    logo: false,
    withMadeWithLove: false,
    favicon: "https://adminjs.co/favicon.ico",
  },
  locale: {
    language: "en",
    translations: {
      labels: {
        loginWelcome: "Welcome to Your App Admin Panel",
      },
    },
  },
  dashboard: {
    handler: async (request, response, context) => {
      return {
        message: "Welcome to your admin dashboard!",
        stats: {
          totalUsers: (await context.database.count("user")) || 0,
          // Add more stats based on your models
        },
      };
    },
    component: false,
  },
  resources: [
    // Example resource configuration
    // Uncomment and modify based on your Prisma models
    /*
    {
      resource: { model: 'user', client: prisma },
      options: {
        properties: {
          password: {
            type: 'password',
            isVisible: {
              list: false,
              filter: false,
              show: false,
              edit: true,
            },
          },
          email: {
            isTitle: true,
          },
        },
        actions: {
          new: {
            before: async (request) => {
              if (request.payload.password) {
                request.payload.password = await bcrypt.hash(request.payload.password, 10);
              }
              return request;
            },
          },
          edit: {
            before: async (request) => {
              if (request.payload.password) {
                request.payload.password = await bcrypt.hash(request.payload.password, 10);
              }
              return request;
            },
          },
        },
      },
    },
    */
  ],
  pages: {
    customPage: {
      label: "Custom Page",
      handler: async (request, response, context) => {
        return {
          text: "This is a custom page in your admin panel",
        };
      },
      component: false,
    },
  },
};
