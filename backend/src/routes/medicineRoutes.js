import express from 'express';
import mongoose from 'mongoose';
const router = express.Router();
import Medicine from '../models/Medicine.js';
import Prescription from '../models/Prescription.js';

router.get('/search', async (req, res) => {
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

        res.status(200).json(medicines);
    } catch (err) {
        console.error("Lỗi logic tìm kiếm thuốc:", err);
        res.status(500).json({ message: "Lỗi hệ thống khi truy xuất kho thuốc" });
    }
});

router.post('/save-prescription', async (req, res) => {
    try {
        const newPrescription = new Prescription(req.body);
        const savedData = await newPrescription.save();
        res.status(201).json({
            success: true,
            message: "Lưu đơn thuốc vào hệ thống thành công!",
            data: savedData
        });
    } catch (err) {
        console.error("Lỗi khi lưu đơn thuốc:", err);
        res.status(500).json({
            success: false,
            message: "Lỗi hệ thống: Không thể lưu đơn thuốc."
        });
    }
});

router.post('/add', async (req, res) => {
    console.log(">>> REQUEST: Thêm thuốc mới:", req.body);
    try {
        const { tenThuoc, gia, lieuLuong, dang } = req.body;
        if (!tenThuoc || !gia) {
            return res.status(400).json({ success: false, message: "Thiếu tên thuốc hoặc giá" });
        }

        const docToInsert = {
            tenThuoc,
            gia,
            lieuLuong,
            dang,
            ghiChuMacDinh: "",
            phatDoGoiY: { sang: 0, trua: 0, chieu: 0, toi: 0 },
            isMedicine: true // Cờ đánh dấu đây là mẫu thuốc
        };

        // Dùng truy cập trực tiếp DB để bỏ qua mọi validation của Mongoose model khác
        const result = await mongoose.connection.db.collection('Prescription').insertOne(docToInsert);

        res.status(201).json({
            success: true,
            message: "Thêm thuốc mới thành công!",
            medicine: { ...docToInsert, _id: result.insertedId }
        });
    } catch (err) {
        console.error("Lỗi khi thêm thuốc mới (Direct DB):", err);
        res.status(500).json({
            success: false,
            message: "Lỗi hệ thống: " + (err.message || "Không thể thêm thuốc mới.")
        });
    }
});

router.get('/history/:patientId', async (req, res) => {
    try {
        const { patientId } = req.params;
        const history = await Prescription.find({ patientId }).sort({ createdAt: -1 });
        res.status(200).json(history);
    } catch (err) {
        console.error("Lỗi khi lấy lịch sử khám:", err);
        res.status(500).json({ message: "Lỗi hệ thống khi lấy lịch sử khám." });
    }
});

export default router;
