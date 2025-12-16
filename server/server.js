import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { createServer } from "http";
import { Server } from "socket.io";

import connectDB from "./config/db.js";
import gestionSocket from "./config/socket.js";

import userRoutes from "./routes/user.route.js";
import postRoutes from "./routes/post.route.js";
import commentRoutes from "./routes/comment.route.js";
import reportRoutes from "./routes/report.route.js";
import conversationRoutes from "./routes/conversation.route.js";
import messageRoutes from "./routes/message.route.js";
import uploadRoutes from "./routes/upload.route.js";
import adminRoutes from "./routes/admin.route.js";

// --------------------------------------------------
// INIT
// --------------------------------------------------
const app = express();
const serveur = createServer(app);

// --------------------------------------------------
// CORS (EXPRESS 5 SAFE)
// --------------------------------------------------
const allowedOrigins = [
  "http://localhost:5173",
  "https://eclat-social.vercel.app",
  "http://localhost:3000",  // senin backend server adresin olabilir
  "http://127.0.0.1:5173",  // alternatif localhost ip
  "*"                       // geçici çözüm, ama güvenlik açığı oluşturabilir
];

app.use(
  cors({
    origin: (origin, callback) => {
      // Origin yoksa (Aynı Origin, Tarayıcı dışı istekler vb.) izin ver.
      if (!origin) return callback(null, true); 
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      callback(new Error("CORS blocked"));
    },
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization"],
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"], // OPTIONS metodunu da eklediğimizden emin olalım
  })
);

// --------------------------------------------------
// DÜZELTME: OPTIONS isteklerini CORS middleware'ine bırakın. 
// Bu, PathError [TypeError] hatasını engeller.
// --------------------------------------------------
// cors() middleware'i preflight isteklerini otomatik olarak yanıtlar. 
// Eğer hata devam ederse, aşağıdaki satır (genellikle tüm rotaların sonunda) kullanılır:
// app.options('*', cors()); // Yorum satırı yapın, normalde ihtiyacınız olmamalıdır.

// --------------------------------------------------
// SOCKET.IO
// --------------------------------------------------
const io = new Server(serveur, {
  cors: {
    origin: allowedOrigins,
    credentials: true,
  },
});

gestionSocket(io);

app.set("io", io);
app.use((req, res, next) => {
  req.io = io;
  next();
});

// --------------------------------------------------
// MIDDLEWARES
// --------------------------------------------------
app.use(express.json());
app.use(cookieParser());
app.use("/uploads", express.static("uploads"));

// --------------------------------------------------
// ROUTES
// --------------------------------------------------
app.use("/users", userRoutes);
app.use("/posts", postRoutes);
app.use("/comments", commentRoutes);
app.use("/reports", reportRoutes);
app.use("/conversations", conversationRoutes);
app.use("/messages", messageRoutes);
app.use("/upload", uploadRoutes);
app.use("/api/admin", adminRoutes);

// --------------------------------------------------
// HATA DÜZELTME BÖLGESİ
// Bu kısım, tüm rotalardan sonra (en altta) PathError'u çözmek için eklenmelidir
// eğer app.use(cors()) yeterli olmazsa. Ancak mevcut kodunuzda bu satır yoktu, 
// muhtemelen siz eklediniz ve PathError'a neden oldu.
// Eğer PathError devam ederse, bu satırı deneyin ve 50. satırda yaptığınız manüel değişikliği kaldırın:
/*
app.options('*', (req, res, next) => {
    res.sendStatus(200);
});
*/
// --------------------------------------------------

// --------------------------------------------------
// START
// --------------------------------------------------
connectDB();

const PORT = process.env.PORT || 3000;
serveur.listen(PORT, () => {
  console.log(`🚀 eclat-social API running on port ${PORT}`);
});