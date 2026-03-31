import Appointment from '../models/Appointment.js';

const startAutoCancelTask = () => {
    console.log("Auto-cancel task started (checking every minute)...");
    setInterval(async () => {
        const now = new Date();
        const hour = now.getHours();
        const minute = now.getMinutes();
        const todayStr = now.toISOString().split('T')[0];

        if (hour === 12 && minute === 0) {
            try {
                const result = await Appointment.updateMany(
                    {
                        date: todayStr,
                        session: { $in: ['Sáng', 'morning'] },
                        status: { $in: ['Chờ xác nhận', 'Chưa khám được', 'pending', 'Đã duyệt', 'approved'] },
                    },
                    { status: 'Đã hủy', cancelReason: 'Tự động hủy do quá giờ khám sáng (12:00)' }
                );
                if (result.modifiedCount > 0) console.log(`Auto-cancelled ${result.modifiedCount} morning appointments.`);
            } catch (err) {
                console.error("Error in morning auto-cancel:", err);
            }
        }

        if (hour === 21 && minute === 0) {
            try {
                const result = await Appointment.updateMany(
                    {
                        date: todayStr,
                        session: { $in: ['Chiều', 'afternoon'] },
                        status: { $in: ['Chờ xác nhận', 'Chưa khám được', 'pending', 'Đã duyệt', 'approved'] },
                    },
                    { status: 'Đã hủy', cancelReason: 'Tự động hủy do quá giờ khám chiều (21:00)' }
                );
                if (result.modifiedCount > 0) console.log(`Auto-cancelled ${result.modifiedCount} afternoon appointments.`);
            } catch (err) {
                console.error("Error in afternoon auto-cancel:", err);
            }
        }
        
        if (hour === 0 && minute === 1) {
            try {
                const result = await Appointment.updateMany(
                    { date: { $lt: todayStr }, status: { $in: ['Chờ xác nhận', 'Chưa khám được', 'Đang khám', 'pending', 'approved', 'Đã duyệt'] } },
                    { status: 'Đã hủy', cancelReason: 'Tự động hủy do quá ngày hẹn' }
                );
                if (result.modifiedCount > 0) console.log(`Auto-cleaned ${result.modifiedCount} old appointments.`);
            } catch (err) {
                console.error("Error in midnight cleanup:", err);
            }
        }
    }, 60000); 
};

export default startAutoCancelTask;
