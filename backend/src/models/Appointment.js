import mongoose from 'mongoose';

const appointmentSchema = new mongoose.Schema({
    id: String,
    patientId: Number,
    patientName: String,
    patientEmail: String,
    patientPhone: String,
    gender: String,
    age: Number,
    address: String,
    cccd: String,
    doctorId: Number,
    doctorName: String,
    bac_si: String,
    department: String,
    khoa: String,
    date: String,
    session: { type: String },
    ca_kham: String,
    timeSlot: String,
    status: { type: String, default: 'Chờ xác nhận' },
    /** patient đặt qua app / walk_in do y tá tạo lịch hẹn */
    appointmentSource: { type: String, enum: ['patient', 'walk_in'], default: 'patient' },
    /** ms — thời điểm y tá tạo lịch hẹn (dùng cho quyền ghi sinh hiệu) */
    nurseWalkInCreatedAt: { type: Number },
    /** ms — thời điểm y tá duyệt lịch (giữ để tương thích dữ liệu cũ) */
    nurseApprovedAt: { type: Number },
    cancelReason: { type: String, default: '' },
    note: { type: String, default: '' },
    receptionistId: Number,
    receptionistName: String,
    completedAt: Date,
    lastVitalSignsId: { type: mongoose.Schema.Types.ObjectId, ref: 'VitalSigns' },
    createdAt: { type: Number, default: () => Math.floor(Date.now() / 1000) }
}, { collection: 'Patient' });

const Appointment = mongoose.model('Appointment', appointmentSchema);
export default Appointment;
