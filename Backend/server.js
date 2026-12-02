
const dns = require("node:dns");

// DNS
dns.setServers(["8.8.8.8", "8.8.4.4"]);

require("dotenv").config();

const app = require("./src/app");
const connectDB = require("./src/config/db");

const PORT = process.env.PORT || 5000;
const RETRY_MS = 15000;

// Keep retrying the database in the background. Until it connects, requests get a 503
// ("Database is temporarily unreachable") instead of the whole API being down.
const connectWithRetry = async () => {
    try {
        await connectDB();
    } catch {
        console.log(`Retrying MongoDB connection in ${RETRY_MS / 1000}s…`);
        setTimeout(connectWithRetry, RETRY_MS);
    }
};

app.listen(PORT, () => {
    console.log(`server running on port ${PORT}`);
});
connectWithRetry();
