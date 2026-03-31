import Review from '../models/Review.js';
import User from '../models/User.js';

export const getReviews = async (req, res) => {
    try {
        const { doctorEmail, doctorName } = req.query;
        let query = {};

        if (doctorEmail) {
            const user = await User.findOne({ email: doctorEmail });
            if (user) {
                const nameRegex = new RegExp(`^${user.name.trim()}$`, 'i');
                query = { $or: [{ doctorEmail }, { bac_si: nameRegex }] };
            } else {
                query = { doctorEmail };
            }
        } else if (doctorName) {
            const nameRegex = new RegExp(`^${doctorName.trim()}$`, 'i');
            query = { $or: [{ doctorName }, { bac_si: nameRegex }] };
        }

        const reviews = await Review.find(query).sort({ createdAt: -1 });

        const mappedReviews = reviews.map(r => {
            const doc = r._doc || r;
            return {
                ...doc,
                rating: doc.rating || doc.sao || 0,
                comment: doc.comment || doc.binh_luan || "Không có bình luận",
                doctorName: doc.doctorName || doc.bac_si || "Bác sĩ",
                reviewerName: "Bệnh nhân ẩn danh",
                createdAt: doc.createdAt || new Date()
            };
        });

        res.json(mappedReviews);
    } catch (error) {
        console.error("Lỗi API reviews:", error);
        res.status(500).json({ message: "Lỗi server khi lấy đánh giá" });
    }
};

export const createReview = async (req, res) => {
    try {
        const newReview = new Review({
            doctorEmail: req.body.doctorEmail,
            doctorName: req.body.doctorName,
            reviewerEmail: req.body.reviewerEmail,
            reviewerName: req.body.reviewerName,
            rating: req.body.rating,
            comment: req.body.comment,
            bac_si: req.body.bac_si || req.body.doctorName,
            sao: req.body.sao || req.body.rating,
            binh_luan: req.body.binh_luan || req.body.comment
        });
        await newReview.save();
        res.status(201).json({ message: "Đã gửi đánh giá thành công", review: newReview });
    } catch (error) {
        res.status(500).json({ message: "Lỗi lưu đánh giá", error: error.message });
    }
};

export const replyReview = async (req, res) => {
    try {
        const { id } = req.params;
        const { reply } = req.body;

        const updatedReview = await Review.findByIdAndUpdate(
            id,
            { reply, repliedAt: new Date() },
            { new: true }
        );

        if (!updatedReview) {
            return res.status(404).json({ message: "Không tìm thấy đánh giá" });
        }

        res.json({ message: "Đã gửi phản hồi thành công", review: updatedReview });
    } catch (error) {
        res.status(500).json({ message: "Lỗi phản hồi đánh giá", error: error.message });
    }
};
