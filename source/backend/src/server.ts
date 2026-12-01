import app from './app';
const PORT = process.env.PORT || 3000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

app.listen(PORT, () => {
  console.log(`Server is running on ${CLIENT_URL}:${PORT}`);
});
