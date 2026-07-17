// models/GroupReport.js
import mongoose from 'mongoose'

const groupReportSchema = new mongoose.Schema({
  groupId: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', required: true },
  reporterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  reason: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
})

export default mongoose.model('GroupReport', groupReportSchema)
