import app from './src/app.js';
import 'dotenv/config';

app.listen(process.env.PORT, () => {
  console.log(`App listening on port ${process.env.PORT}`)
});