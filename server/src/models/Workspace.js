import mongoose from 'mongoose'

const workspaceSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  tasks: { type: [mongoose.Schema.Types.Mixed], default: [] },
  projects: { type: [mongoose.Schema.Types.Mixed], default: [] },
  activities: { type: [mongoose.Schema.Types.Mixed], default: [] },
  preferences: { type: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true, versionKey: false, minimize: false })

export default mongoose.model('Workspace', workspaceSchema)
