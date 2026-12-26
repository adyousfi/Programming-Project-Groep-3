import { configDotenv } from "dotenv";
import { Sequelize } from "sequelize";
configDotenv();
 
//initialising the connection with the database
//MySQL
// A4 Secrets management: database settings have their own names (USER is set by macOS and Linux)
const required = ['DB_NAME', 'DB_USER'];
if (process.env.NODE_ENV === 'production') required.push('DB_PASSWORD'); // empty only in local development
const missing = required.filter((name) => !process.env[name]?.trim());
if (missing.length > 0) {
  throw new Error(`Configuration error: ${missing.join(', ')} missing or blank. Set it in .env (see .env.example).`);
}
const sequelize = new Sequelize(process.env.DB_NAME, process.env.DB_USER, process.env.DB_PASSWORD, {
  host: 'localhost',
  dialect: 'mysql'
});
 
//making the connection with the database
const run = async () => {
  if (!sequelize) {
    console.error('No database configuration selected.');
    return;
  }
 
  try {
    await sequelize.authenticate();
    console.log('Connection has been established successfully.');
 
    //drops all the tables
    await sequelize.sync({ force: false });
    console.log('Tables have been reset and created successfully!');
    // //doesn't drop the tables
    //await sequelize.sync({ alter: true });
 
  } catch (error) {
    console.error('Unable to connect to the database or create tables:', error);
  }
 
  // finally {
  //   setTimeout(async () => {
  //     await sequelize.close();
  //     console.log('Database connection closed safely.');
  //   }, 500);
  // }
};
 
export {sequelize, run};