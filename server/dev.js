// Local API server (the Vercel build uses api/index.js instead).
require('dotenv').config();
const app = require('./app');
const port = process.env.PORT || 4000;
app.listen(port, () => console.log('Avarik API listening on http://localhost:' + port));
