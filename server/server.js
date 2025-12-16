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

// Initialisation de l'application Express
const app = express();

// Création du serveur HTTP
const serveur = createServer(app);

// Configuration de Socket.IO (LOCAL + RENDER OK)
const io = new Server(serveur, {
  cors: {
    origin: true, // ⬅️ localhost + render domain
    methods: ["GET", "POST"],
    credentials: true,
  },
});

// Initialisation de la logique Socket.IO
gestionSocket(io);

// Middleware Socket
app.set("io", io);
app.use((req, res, next) => {
  req.io = io;
  next();
});

// CORS GLOBAL (LOCAL + RENDER OK)
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use("/uploads", express.static("uploads"));

// Routes
app.use("/users", userRoutes);
app.use("/posts", postRoutes);
app.use("/comments", commentRoutes);
app.use("/reports", reportRoutes);
app.use("/conversations", conversationRoutes);
app.use("/messages", messageRoutes);
app.use("/upload", uploadRoutes);
app.use("/api/admin", adminRoutes);

// Database + Server start
connectDB();
const PORT = process.env.PORT || 3000;

serveur.listen(PORT, () => {
  console.log(`🚀 eclat-social API running on port ${PORT}`);
});
