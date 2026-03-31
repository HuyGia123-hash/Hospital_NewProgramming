import mongoose from 'mongoose';

const historySchema = new mongoose.Schema({
  id_lich_su: { type: String },
  benh_nhan: { type: String, required: true },
  ngay: { type: String, required: true },
  chan_doan: { type: String, required: true },
  bac_si: { type: String, required: true },
  vitals: {
    weight: Number,
    temperature: Number,
    bloodPressure: String,
    heartRate: Number,
    spO2: Number,
    nurseNote: String,
    recordedBy: String,
    recordedAt: Date
  },
  symptoms: String,
  toa_thuoc: [
    {
      tenThuoc: String,
      lieuLuong: String,
      dang: String,
      sang: Number,
      trua: Number,
      chieu: Number,
      toi: Number,
      days: Number,
      ghiChu: String
    }
  ]
}, {
  collection: 'History',
  timestamps: true
});

const History = mongoose.model('History', historySchema);
export default History;