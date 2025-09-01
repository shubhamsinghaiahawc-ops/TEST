const { Sequelize } = require("sequelize");
const dotenv = require("dotenv");

dotenv.config();

const sequelize = new Sequelize(process.env.DATABASE_URL, {
  dialect: "postgres",
  logging: false,
});

const db = {};

db.Sequelize = Sequelize;
db.sequelize = sequelize;

// Import and initialize models
db.User = require("./user.model.js")(sequelize);
db.Meeting = require("./meeting.model.js")(sequelize);

// Define Associations
db.User.hasMany(db.Meeting, { foreignKey: "creatorId", allowNull: false });
db.Meeting.belongsTo(db.User, { foreignKey: "creatorId", allowNull: false });

module.exports = db;
