import app from './app.js';
import connectDb from './config/db.js';

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDb();
  app.listen(PORT, () => {
    console.log(`Server running on port${PORT}` );
  });
};

startServer();
