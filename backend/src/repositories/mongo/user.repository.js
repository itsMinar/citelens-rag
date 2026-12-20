import { UserModel } from "../../models/User.js";

function toEntity(document) {
  if (!document) return null;
  return {
    id: String(document._id),
    email: document.email,
    passwordHash: document.passwordHash,
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
  };
}

export const mongoUserRepository = {
  async findByEmail(email) {
    const document = await UserModel.findOne({ email }).select("+passwordHash").lean();
    return toEntity(document);
  },

  async findById(id) {
    if (!/^[a-f\d]{24}$/i.test(id)) return null;
    const document = await UserModel.findById(id).lean();
    return toEntity(document);
  },

  async create({ email, passwordHash }) {
    const document = await UserModel.create({ email, passwordHash });
    return toEntity(document.toObject());
  },
};
