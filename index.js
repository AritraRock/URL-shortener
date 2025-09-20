import "dotenv/config"
import express from "express"
import userRouter from "./routes/user.router.js"
import urlRouter from "./routes/url.router.js"
import { authenticationMiddleware } from "./middlewares/auth.middleware.js"
const app = express()

const PORT = process.env.PORT ?? 8000;
app.use(express.json())
app.use(authenticationMiddleware);

app.get("/", (_,res)=> res.json({message: "Server is running..."}))

app.use('/user', userRouter);
app.use(urlRouter)

app.listen(PORT, ()=> console.log(`Server is up and running in port: ${PORT}`))