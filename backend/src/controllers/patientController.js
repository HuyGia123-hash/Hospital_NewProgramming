import User from '../models/User.js';

export const getAllPatients = async (req, res) => {
    try {
        const patients = await User.find({ role: 'patient' }, '-password');
        res.json(patients);
    } catch (error) {
        res.status(500).json({ message: "Lỗi khi lấy danh sách bệnh nhân", error: error.message });
    }
};

export const getPatientProfile = async (req, res) => {
    try {
        const user = await User.findOne({ email: req.params.email, role: 'patient' });
        if (user) {
            res.json(user);
        } else {
            res.status(404).json({ message: "Không tìm thấy bệnh nhân" });
        }
    } catch (error) {
        res.status(500).json({ message: "Lỗi server", error: error.message });
    }
};

export const updatePatientProfile = async (req, res) => {
    try {
        const { email, ...updateData } = req.body;
        const user = await User.findOneAndUpdate({ email, role: 'patient' }, updateData, { new: true });
        if (user) {
            res.json({ message: "Cập nhật thành công!", user });
        } else {
            res.status(404).json({ message: "Không tìm thấy bệnh nhân để cập nhật" });
        }
    } catch (error) {
        res.status(500).json({ message: "Lỗi server khi cập nhật profile bệnh nhân", error: error.message });
    }
};
