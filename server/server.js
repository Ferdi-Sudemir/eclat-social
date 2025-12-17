import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { createServer } from 'http';
import { Server } from 'socket.io';
import connectDB from './config/db.js';
import gestionSocket from './config/socket.js';

import userRoutes from './routes/user.route.js';
import postRoutes from './routes/post.route.js';
import commentRoutes from './routes/comment.route.js';
import reportRoutes from './routes/report.route.js';
import conversationRoutes from './routes/conversation.route.js';
import messageRoutes from './routes/message.route.js';
import uploadRoutes from './routes/upload.route.js';
import adminRoutes from "./routes/admin.route.js";

// Initialisation de l'application Express
const app = express();

// Création du serveur HTTP
const serveur = createServer(app);

// Configuration de Socket.IO
const io = new Server(serveur, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"],
    credentials: true,
  },
});

// Initialisation de la logique Socket.IO
gestionSocket(io);

// Configuration de l'application
app.set("io", io);
app.use((req, res, next) => {
  req.io = io;
  next();
});

app.use(cors({ origin: "http://localhost:5173", credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use("/uploads", express.static("uploads"));

// Définition des routes principales
app.use("/users", userRoutes);
app.use("/posts", postRoutes);
app.use("/comments", commentRoutes);
app.use("/reports", reportRoutes);
app.use("/conversations", conversationRoutes);
app.use("/messages", messageRoutes);
app.use("/upload", uploadRoutes);
app.use("/api/admin", adminRoutes);

// Connexion à la base de données et lancement du serveur
connectDB();
serveur.listen(process.env.PORT || 3000, () =>
  console.log(`✅ Serveur démarré sur le port ${process.env.PORT || 3000}`)
);
