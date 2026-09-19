const dotenv = require('dotenv');
dotenv.config();
const http = require('http');
const app = require('./app');
const cors = require('cors');
const port = process.env.port || 3000;
const server = http.createServer(app);

app.use(cors);

server.listen(port,()=>{
      console.log(`server is running ${port}`);
});


