import mongoose from "mongoose";
import bcrypt from "bcrypt";

// Schéma pour les notifications de l'utilisateur
const notificationSchema = new mongoose.Schema(
  {
    type: { type: String, required: true },
    read: { type: Boolean, default: false },
    from: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    meta: {
      postId: { type: mongoose.Schema.Types.ObjectId, ref: "Post" },
      commentId: { type: mongoose.Schema.Types.ObjectId, ref: "Comment" },
      message: { type: String },
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// Schéma principal pour les utilisateurs
const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, index: true },  
    fullName: { type: String, required: true },
    email: { type: String, required: true, unique: true, index: true },  
    password: { type: String, required: true },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    isBanned: { type: Boolean, default: false },
    isSuspended: { type: Boolean, default: false },
    suspendUntil: { type: Date, default: null },
    profileImg: { type: String, default: "" },
    coverImg: { type: String, default: "" },
    bio: { type: String, default: "" },
    link: { type: String, default: "" },
    followers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", default: [] }],
    following: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", default: [] }],
    posts: [{ type: mongoose.Schema.Types.ObjectId, ref: "Post", default: [] }],
    comments: [{ type: mongoose.Schema.Types.ObjectId, ref: "Comment", default: [] }],
    messages: [{ type: mongoose.Schema.Types.ObjectId, ref: "Message", default: [] }],
    reports: [{ type: mongoose.Schema.Types.ObjectId, ref: "Report", default: [] }],
    conversations: [{ type: mongoose.Schema.Types.ObjectId, ref: "Conversation", default: [] }],
    bookmarks: [{ type: mongoose.Schema.Types.ObjectId, ref: "Post", default: [] }],
    notifications: [notificationSchema],
  },
  { timestamps: true }  
);

// Middleware pour le hachage du mot de passe avant la sauvegarde
userSchema.pre("save", async function () {
  if (this.isModified("password")) {
    this.password = await bcrypt.hash(this.password, 10);
  }
});

// Middleware pour le hachage du mot de passe lors de la mise à jour
userSchema.pre("findOneAndUpdate", async function () {
  let update = this.getUpdate();
  if (update.password) {
    const hashed = await bcrypt.hash(update.password, 10);
    this.setUpdate({ ...update, password: hashed });
  }
});

// Méthode pour comparer les mots de passe
userSchema.methods.comparePassword = async function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

// Méthode pour ajouter une notification (güvenli – duplicate check ile)
userSchema.methods.addNotification = async function (notifData) {
  const { type, from, meta = {} } = notifData;
  if (from && this._id.toString() === from.toString()) return null;  // Auto-notification önle

  const alreadyExists = this.notifications.some((n) => {
    const sameType = n.type === type;
    const sameFrom = (n.from && from) ? n.from.toString() === from.toString() : (!n.from && !from);
    const sameMeta = metaEqual(n.meta || {}, meta || {});
    return sameType && sameFrom && sameMeta;
  });

  if (alreadyExists) return null;

  this.notifications = this.notifications || [];
  this.notifications.unshift({
    type,
    from: from || null,
    meta: meta || {},
    read: false,
    createdAt: new Date(),
  });

  if (this.notifications.length > 200) {
    this.notifications = this.notifications.slice(0, 200);
  }

  await this.save();

  return this.notifications[0];  // Yeni eklenen
};

export default mongoose.model("User", userSchema);