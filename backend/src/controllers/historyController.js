import History from '../models/History.js';

export const getHistory = async (req, res) => {
    try {
        const { benh_nhan } = req.query;
        let query = {};
        if (benh_nhan) {
            query.benh_nhan = benh_nhan;
        }
        const histories = await History.find(query).sort({ ngay: -1 });
        res.json(histories);
    } catch (error) {
        res.status(500).json({ message: "Lỗi server khi lấy lịch sử khám" });
    }
};

export const createHistory = async (req, res) => {
    try {
        const newHistory = new History({
            id_lich_su: req.body.id_lich_su || 'LS' + Math.floor(Math.random() * 100000),
            benh_nhan: req.body.benh_nhan,
            ngay: req.body.ngay || new Date().toISOString().split('T')[0],
            chan_doan: req.body.chan_doan,
            bac_si: req.body.bac_si,
            vitals: req.body.vitals,
            toa_thuoc: req.body.toa_thuoc,
            symptoms: req.body.symptoms
        });
        await newHistory.save();
        res.status(201).json({ message: "Đã lưu lịch sử khám", history: newHistory });
    } catch (error) {
        res.status(500).json({ message: "Lỗi lưu lịch sử khám", error: error.message });
    }
};
