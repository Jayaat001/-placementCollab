
const dns = require("node:dns");

// DNS
dns.setServers(["8.8.8.8", "8.8.4.4"]);

require("dotenv").config();

const app=require("./src/app");
const connectDB = require("./src/config/db");

const PORT = process.env.PORT || 5000;

const startServer = async()=>{
    try{
        await connectDB();
        app.listen(PORT,()=>{
            console.log(`server running on port ${PORT}`);

        });
    }catch(error){
        console.log("server error",error.message);

    }
};
startServer();