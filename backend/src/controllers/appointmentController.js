import Appointment from '../models/Appointment.js';

const pad2 = (n) => String(n).padStart(2, '0');
const toLocalDateString = (d) =>
    `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

export const getAppointments = async (req, res) => {
    try {
        const { patientName } = req.query;
        let query = patientName ? { patientName } : {};
        const appointments = await Appointment.find(query).sort({ createdAt: -1 });
        res.json(appointments);
    } catch (error) {
        res.status(500).json({ message: "Lỗi server" });
    }
};

export const getAvailability = async (req, res) => {
    try {
        const { date, doctorName } = req.query;
        if (!date) return res.status(400).json({ message: "Thiếu thông tin (date)" });

        if (!doctorName || doctorName === "undefined" || doctorName === "") {
            return res.json({ bookedCounts: {} });
        }

        const cleanName = String(doctorName).trim().replace(/^BS\.\s*/i, '').toLowerCase();
        
        // Truy vấn tất cả lịch của ngày đó để chúng ta tự lọc trong JS cho chắc chắn 100%
        const appointments = await Appointment.find({ 
            date, 
            status: { $in: ['Đã duyệt', 'Đã khám', 'completed', 'approved', 'Chờ xác nhận'] } 
        }).lean();

        const bookedCounts = {};
        let matchingCount = 0;

        appointments.forEach(apt => {
            const aptDoc = String(apt.doctorName || apt.bac_si || "").trim().replace(/^BS\.\s*/i, '').toLowerCase();
            
            // So sánh chuỗi chính xác sau khi đã chuẩn hóa
            if (aptDoc === cleanName) {
                const slot = apt.timeSlot || apt.ca_kham;
                if (slot) {
                    const key = String(slot).trim();
                    bookedCounts[key] = (bookedCounts[key] || 0) + 1;
                    matchingCount++;
                }
            }
        });

        res.json({ 
            bookedCounts, 
            debug: {
                requestedDoctor: cleanName,
                totalInDate: appointments.length,
                matched: matchingCount
            }
        });
    } catch (error) {
        console.error("Lỗi getAvailability:", error);
        res.status(500).json({ message: "Lỗi server" });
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
        });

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
                    console.log(`[DEBUG] Future apt found: ${apt.date} > ${todayStr}. Setting Khám bệnh.`);
                    displayStatus = 'Khám bệnh';
                } else {
                    console.log(`[DEBUG] Today apt found: ${apt.date} === ${todayStr}. Checking deadline.`);
                    // Lịch hôm nay
                    let isMorning = false;
                    if (apt.timeSlot) {
                        const startHour = parseInt(apt.timeSlot.split(':')[0]);
                        isMorning = startHour < 12;
                    } else {
                        isMorning = apt.session === 'Sáng';
                    }

                    // Nới lỏng deadline: Sáng đến 12h, Chiều đến 21h
                    const deadline = isMorning ? 12 * 60 : 21 * 60;

                    if (currentTime > deadline) {
                        displayStatus = 'Đã hủy';
                    } else {
                        displayStatus = 'Khám bệnh';
                    }
                }
            }

            return {
                ...apt._doc,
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
        const appointment = await Appointment.findById(req.params.id);
        if (!appointment) return res.status(404).json({ message: "Không tìm thấy lịch hẹn" });
        res.json(appointment);
    } catch (error) {
        console.error("Lỗi lấy chi tiết lịch hẹn:", error);
        res.status(500).json({ message: "Lỗi server" });
    }
};

export const completeAppointment = async (req, res) => {
    try {
        const { patientName, date } = req.body;
        const appointment = await Appointment.findOneAndUpdate(
            { patientName: patientName, date: date, status: { $ne: 'cancelled' } },
            { status: 'completed' },
            { new: true }
        );

        if (!appointment) {
            return res.status(404).json({ message: 'Không tìm thấy lịch hẹn nào để hoàn thành' });
        }

        res.json({ message: 'Đã cập nhật trạng thái lịch hẹn thành khám xong', appointment });
    } catch (error) {
        console.error("Lỗi khi hoàn thành lịch hẹn:", error);
        res.status(500).json({ message: 'Lỗi server khi hoàn thành lịch hẹn' });
    }
};

export const cancelAppointment = async (req, res) => {
    try {
        const appointmentId = req.params.id;
        const { cancelReason } = req.body || {};

        if (!cancelReason || typeof cancelReason !== 'string' || !cancelReason.trim()) {
            return res.status(400).json({ message: 'Thiếu lý do huỷ lịch' });
        }

        const appointment = await Appointment.findById(appointmentId).lean();
        if (!appointment) {
            return res.status(404).json({ message: 'Không tìm thấy lịch hẹn' });
        }

        if (['completed', 'Đã khám'].includes(appointment.status)) {
            return res.status(400).json({ message: 'Không thể hủy lịch đã khám xong' });
        }

        const updatedAppointment = await Appointment.findByIdAndUpdate(
            appointmentId,
            { status: 'cancelled', cancelReason: cancelReason.trim() },
            { new: true }
        );

        if (!updatedAppointment) {
            return res.status(404).json({ message: 'Không tìm thấy lịch hẹn' });
        }

        res.json({ message: 'Huỷ lịch khám thành công', appointment: updatedAppointment });
    } catch (error) {
        console.error("Lỗi khi huỷ lịch hẹn:", error);
        res.status(500).json({ message: 'Lỗi server khi huỷ lịch hẹn' });
    }
};

export const deleteAppointment = async (req, res) => {
    try {
        const appointmentId = req.params.id;
        const cancelReason =
            (req.body &&
                typeof req.body.cancelReason === 'string' &&
                req.body.cancelReason.trim()) ||
            'Bệnh nhân huỷ lịch đặt nhầm';

        const appointment = await Appointment.findById(appointmentId).lean();
        if (!appointment) {
            return res.status(404).json({ message: 'Không tìm thấy lịch hẹn' });
        }

        if (['completed', 'Đã khám'].includes(appointment.status)) {
            return res.status(400).json({ message: 'Không thể hủy lịch đã khám xong' });
        }

        const updatedAppointment = await Appointment.findByIdAndUpdate(
            appointmentId,
            { status: 'cancelled', cancelReason },
            { new: true }
        );

        if (!updatedAppointment) {
            return res.status(404).json({ message: 'Không tìm thấy lịch hẹn' });
        }

        res.json({ message: 'Đã xóa/hủy lịch hẹn', appointment: updatedAppointment });
    } catch (error) {
        console.error('Lỗi khi xóa lịch hẹn:', error);
        res.status(500).json({ message: 'Lỗi server khi xóa lịch hẹn' });
    }
};

export const createAppointment = async (req, res) => {
    try {
        const { doctorName, date, timeSlot } = req.body;

        if (!doctorName || !date || !timeSlot) {
            return res.status(400).json({ message: 'Thiếu thông tin bắt buộc' });
        }

        if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date))) {
            return res.status(400).json({ message: 'date không hợp lệ' });
        }

        const todayStr = toLocalDateString(new Date());
        if (String(date) < todayStr) {
            return res.status(400).json({ message: 'Không cho chọn ngày trong quá khứ' });
        }

        const cleanName = String(doctorName).trim().replace(/^BS\.\s*/i, '');
        const nameRegex = new RegExp(`${cleanName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
        const count = await Appointment.countDocuments({ 
            date: date, 
            status: { $in: ['Đã duyệt', 'Đã khám', 'completed', 'approved', 'Chờ xác nhận'] },
            $or: [
                { doctorName: nameRegex },
                { bac_si: nameRegex }
            ],
            timeSlot: timeSlot.trim()
        });
        
        if (count >= 1) {
            return res.status(400).json({ message: "Khung giờ này của bác sĩ đã có lịch rồi, vui lòng chọn khung giờ khác" });
        }

        const newApt = new Appointment(req.body);
        newApt.appointmentSource = 'patient';
        newApt.status = 'Đã duyệt';
        newApt.createdAt = Math.floor(Date.now() / 1000);
        await newApt.save();
        res.status(201).json({ message: "Đặt lịch thành công", appointment: newApt });
    } catch (error) {
        res.status(500).json({ message: "Lỗi server" });
    }
};
