import express from 'express';
import path from 'path';

const app = express();
const port = process.env.PORT || 5000;

const publicDir = path.join(process.cwd(), 'public');
app.use(express.static(publicDir));

app.get('/', (req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

app.listen(port, () => {
  console.log(`Client running: http://localhost:${port}`);
});
