import mongoose from "mongoose";

const connectDB = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("❌ MONGO_URI n’est pas défini dans le fichier .env !");
    }

    const conn = await mongoose.connect(process.env.MONGO_URI, {
      // 🚨 YENİ EKLENEN TIMEOUT AYARLARI 🚨
      serverSelectionTimeoutMS: 20000, // MongoDB sunucusu seçimi için 20 saniye bekle
      socketTimeoutMS: 45000,          // Ağdaki veri alışverişi için 45 saniye bekle
      // 🚨 🚨 🚨 🚨 🚨 🚨 🚨
    });
    console.log(`✅ Base de données connectée : ${conn.connection.host}`);
  } catch (error) {
    console.error("❌ Erreur de connexion à MongoDB :", error.message);
    process.exit(1);
  }
};

export default connectDB;