import express from 'express';
const router = express.Router();
import User from '../models/User.js';
import { getAllDoctors } from '../controllers/doctorController.js';

router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });

        if (user && user.password === password) {
            res.json({
                message: "Đăng nhập thành công",
                user: { name: user.name, role: user.role, email: user.email }
            });
        } else {
            res.status(401).json({ message: "Sai tài khoản hoặc mật khẩu" });
        }
    } catch (error) {
        res.status(500).json({ message: "Lỗi server" });
    }
});

router.get('/profile/:email', async (req, res) => {
    try {
        const user = await User.findOne({ email: req.params.email });
        if (user) {
            res.json(user);
        } else {
            res.status(404).json({ message: "Không tìm thấy người dùng" });
        }
    } catch (error) {
        res.status(500).json({ message: "Lỗi server" });
    }
});

router.put('/update-profile', async (req, res) => {
    try {
        const { email, ...updateData } = req.body;
        const user = await User.findOneAndUpdate({ email }, updateData, { new: true });
        if (user) {
            res.json({ message: "Cập nhật thành công!", user });
        } else {
            res.status(404).json({ message: "Không tìm thấy người dùng" });
        }
    } catch (error) {
        res.status(500).json({ message: "Lỗi server khi cập nhật profile" });
    }
});

router.get('/doctors', getAllDoctors);

export default router;
