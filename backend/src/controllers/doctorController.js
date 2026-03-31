import User from '../models/User.js';
import Appointment from '../models/Appointment.js';
import Medicine from '../models/Medicine.js';
import Prescription from '../models/Prescription.js';
import VitalSigns from '../models/VitalSigns.js';
import mongoose from 'mongoose';

export const getAllDoctors = async (req, res) => {
    try {
        const doctors = await User.find({ role: 'doctor' }, 'name department experience email user');
        res.json(doctors);
    } catch (error) {
        res.status(500).json({ message: "Lỗi khi lấy danh sách bác sĩ", error: error.message });
    }
};

export const getDoctorProfile = async (req, res) => {
    try {
        const user = await User.findOne({ email: req.params.email, role: 'doctor' });
        if (user) {
            res.json(user);
        } else {
            res.status(404).json({ message: "Không tìm thấy bác sĩ" });
        }
    } catch (error) {
        res.status(500).json({ message: "Lỗi server", error: error.message });
    }
};

export const updateDoctorProfile = async (req, res) => {
    try {
        const { email, ...updateData } = req.body;
        const user = await User.findOneAndUpdate({ email, role: 'doctor' }, updateData, { new: true });
        if (user) {
            res.json({ message: "Cập nhật thành công!", user });
        } else {
            res.status(404).json({ message: "Không tìm thấy bác sĩ để cập nhật" });
        }
    } catch (error) {
        res.status(500).json({ message: "Lỗi server khi cập nhật profile bác sĩ", error: error.message });
    }
};

export const getDoctorSchedule = async (req, res) => {
    try {
        const { doctorName } = req.query;
        if (!doctorName) return res.status(400).json({ message: "Thiếu tên bác sĩ" });

        const cleanName = String(doctorName).trim().replace(/^BS\.\s*/i, '');
        const nameRegex = new RegExp(`${cleanName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');

        const appointments = await Appointment.find({ 
            $or: [
                { doctorName: nameRegex },
                { bac_si: nameRegex }
            ]
        }).lean();

        const processedAppointments = appointments.map(apt => {
            let displayStatus = apt.status;

            if (['Đã khám', 'completed'].includes(apt.status)) {
                displayStatus = 'Đã khám';
            } else if (['Đã hủy', 'cancelled'].includes(apt.status)) {
                displayStatus = 'Đã hủy';
            } else {
                const now = new Date();
                const options = { timeZone: 'Asia/Ho_Chi_Minh', hour12: false };
                const todayStr = now.toLocaleDateString('sv-SE', options);
                const timeStr = now.toLocaleTimeString('en-GB', options);
                const [h, m] = timeStr.split(':').map(Number);
                const currentTime = h * 60 + m;

                if (apt.date < todayStr) {
                    displayStatus = 'Đã hủy';
                } else if (apt.date > todayStr) {
                    displayStatus = 'Khám bệnh';
                } else {
                    let isMorning = false;
                    if (apt.timeSlot) {
                        const startHour = parseInt(apt.timeSlot.split(':')[0]);
                        isMorning = startHour < 12;
                    } else {
                        isMorning = apt.session === 'Sáng';
                    }

                    const deadline = isMorning ? 12 * 60 : 21 * 60;

                    if (currentTime > deadline) {
                        displayStatus = 'Đã hủy';
                    } else {
                        displayStatus = 'Khám bệnh';
                    }
                }
            }

            return {
                ...apt,
                displayStatus
            };
        });

        res.json(processedAppointments);
    } catch (error) {
        console.error("Lỗi lấy lịch bác sĩ:", error);
        res.status(500).json({ message: "Lỗi server" });
    }
};

export const getAppointmentById = async (req, res) => {
    try {
        console.log(">>> [DEBUG] getAppointmentById for ID:", req.params.id);
        const appointment = await Appointment.findById(req.params.id);
        if (!appointment) {
            console.warn(">>> [DEBUG] NOT FOUND appointment for ID:", req.params.id);
            return res.status(404).json({ message: "Không tìm thấy lịch hẹn" });
        }
        res.json(appointment);
    } catch (error) {
        console.error(">>> [DEBUG] ERROR in getAppointmentById:", error.message);
        res.status(500).json({ message: "Lỗi khi lấy thông tin lịch hẹn", error: error.message });
    }
};

export const searchMedicines = async (req, res) => {
    try {
        const query = req.query.name;
        let medicines;
        if (!query || query.trim() === "") {
            medicines = await Medicine.find({})
                .select('tenThuoc lieuLuong dang gia ghiChuMacDinh phatDoGoiY')
                .limit(10)
                .lean();
        } else {
            const safeQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            medicines = await Medicine.find({
                tenThuoc: { $regex: safeQuery, $options: 'i' }
            })
                .select('tenThuoc lieuLuong dang gia ghiChuMacDinh phatDoGoiY')
                .limit(10)
                .lean();
        }
        res.json(medicines);
    } catch (err) {
        res.status(500).json({ message: "Lỗi khi truy xuất kho thuốc" });
    }
};

export const savePrescription = async (req, res) => {
    try {
        const newPrescription = new Prescription(req.body);
        const savedData = await newPrescription.save();
        res.status(201).json({
            success: true,
            message: "Lưu đơn thuốc thành công!",
            data: savedData
        });
    } catch (err) {
        res.status(500).json({ success: false, message: "Không thể lưu đơn thuốc." });
    }
};

export const addMedicine = async (req, res) => {
    try {
        const { tenThuoc, gia, lieuLuong, dang } = req.body;
        if (!tenThuoc || !gia) {
            return res.status(400).json({ success: false, message: "Thiếu tên thuốc hoặc giá" });
        }
        const docToInsert = {
            tenThuoc, gia, lieuLuong, dang,
            ghiChuMacDinh: "",
            phatDoGoiY: { sang: 0, trua: 0, chieu: 0, toi: 0 },
            isMedicine: true
        };
        const result = await mongoose.connection.db.collection('Prescription').insertOne(docToInsert);
        res.status(201).json({
            success: true,
            message: "Thêm thuốc mới thành công!",
            medicine: { ...docToInsert, _id: result.insertedId }
        });
    } catch (err) {
        res.status(500).json({ success: false, message: "Lỗi hệ thống: " + (err.message || "Không thể thêm thuốc mới.") });
    }
};

export const getPatientHistory = async (req, res) => {
    try {
        const { patientName } = req.query;
        const history = await Prescription.find({ patientName: new RegExp(patientName, 'i') }).sort({ createdAt: -1 });
        res.json(history);
    } catch (err) {
        res.status(500).json({ message: "Lỗi hệ thống khi lấy lịch sử khám." });
    }
};

export const getVitalsByAppointment = async (req, res) => {
    try {
        const { appointmentId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(appointmentId)) {
            return res.status(400).json({ error: 'Id không hợp lệ' });
        }
        const vitals = await VitalSigns.find({ appointmentId })
            .sort({ createdAt: -1 })
            .limit(1)
            .lean();
        res.json(vitals);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

export const completeAppointment = async (req, res) => {
    try {
        const { id } = req.body;
        const updated = await Appointment.findByIdAndUpdate(id, {
            $set: { status: 'Đã khám', completedAt: new Date() }
        }, { new: true });
        if (!updated) return res.status(404).json({ message: "Không tìm thấy lịch hẹn" });
        res.json({ success: true, message: "Đã hoàn thành buổi khám!", appointment: updated });
    } catch (err) {
        res.status(500).json({ message: "Lỗi khi cập nhật trạng thái lịch hẹn", error: err.message });
    }
};
