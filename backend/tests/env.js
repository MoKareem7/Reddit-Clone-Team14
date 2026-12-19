// Runs before every test file. Fake values only: the tests never read backend/.env
// (app.js does not import dotenv, and MONGODB_URI is never used).
process.env.JWT_SECRET = "test_secret_only_for_tests";
process.env.TOKEN_DAYS = "7";
process.env.NODE_ENV = "test";
process.env.CLIENT_URL = "http://localhost:5173";
