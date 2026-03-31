import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';

const PatientHistory = () => {
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showReviewModal, setShowReviewModal] = useState(false);
    const [selectedDoc, setSelectedDoc] = useState(null);
    const [reviewingRecordId, setReviewingRecordId] = useState(null);
    const [rating, setRating] = useState(5);
    const [comment, setComment] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const [reviewedIds, setReviewedIds] = useState(() => {
        try { return JSON.parse(localStorage.getItem("reviewedAppointments")) || []; }
        catch { return []; }
    });

    const patientName = localStorage.getItem("userName") || "";
    const userEmail = localStorage.getItem("userEmail") || "";

    useEffect(() => {
        const fetchHistory = async () => {
            try {
                const res = await axios.get(`http://localhost:5000/api/patients/history?benh_nhan=${encodeURIComponent(patientName)}`);
                setHistory(res.data);
            } catch (error) {
                console.error("Lỗi khi lấy lịch sử khám:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchHistory();
    }, [patientName]);

    const handleOpenReview = (record) => {
        setSelectedDoc(record.bac_si);
        setReviewingRecordId(record._id);
        setShowReviewModal(true);
        setRating(5);
        setComment("");
    };

    const handleSubmitReview = async () => {
        if (!comment.trim()) {
            toast.error("Vui lòng nhập bình luận.");
            return;
        }

        try {
            setSubmitting(true);
            await axios.post('http://localhost:5000/api/patients/reviews', {
                doctorName: selectedDoc,
                bac_si: selectedDoc,
                reviewerName: patientName,
                reviewerEmail: userEmail,
                rating: rating,
                sao: rating,
                comment: comment,
                binh_luan: comment
            });

            if (reviewingRecordId) {
                const newReviewed = [...reviewedIds, reviewingRecordId];
                setReviewedIds(newReviewed);
                localStorage.setItem("reviewedAppointments", JSON.stringify(newReviewed));
            }

            toast.success("Cảm ơn bạn đã đánh giá!");
            setShowReviewModal(false);
        } catch (error) {
            console.error("Lỗi gửi đánh giá:", error);
            toast.error("Không thể gửi đánh giá lúc này.");
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <div className="p-8 text-center text-slate-500">Đang tải lịch sử khám...</div>;

    return (
        <div className="max-w-4xl mx-auto p-6">
            <div className="mb-8 border-b border-slate-200 pb-4">
                <h1 className="text-2xl font-bold text-slate-800 uppercase tracking-tight">Lịch sử khám bệnh cá nhân</h1>
                <p className="text-slate-500 text-sm mt-1">Thông tin chi tiết các lần thăm khám và điều trị của bạn.</p>
            </div>

            {history.length === 0 ? (
                <div className="text-center py-16 bg-white border border-dashed border-slate-300 rounded-lg">
                    <p className="text-slate-400 italic">Hiện tại chưa có dữ liệu lịch sử khám bệnh.</p>
                </div>
            ) : (
                <div className="space-y-8">
                    {history.map((record, index) => (
                        <div key={record._id || index} className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
                            <div className="bg-slate-50 px-4 py-3 flex justify-between items-center border-b border-slate-200">
                                <div className="flex items-center gap-3">
                                    <span className="text-sm font-bold text-slate-700">NGÀY KHÁM: {record.ngay}</span>
                                    <span className="h-4 w-px bg-slate-300"></span>
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs text-slate-500">BS: {record.bac_si}</span>
                                        {reviewedIds.includes(record._id) ? (
                                            <span className="text-[10px] bg-slate-200 text-slate-500 px-2 py-0.5 rounded font-bold uppercase cursor-not-allowed">
                                                Đã đánh giá
                                            </span>
                                        ) : (
                                            <button
                                                onClick={() => handleOpenReview(record)}
                                                className="text-[10px] bg-blue-600 text-white px-2 py-0.5 rounded hover:bg-blue-700 transition-colors font-bold uppercase"
                                            >
                                                Đánh giá
                                            </button>
                                        )}
                                    </div>
                                </div>
                                <span className="text-[10px] font-mono text-slate-400 bg-white px-2 py-0.5 border border-slate-200 rounded">ID: {record._id?.substring(record._id.length - 8).toUpperCase()}</span>
                            </div>

                            <div className="p-5">
                                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                    <div className="lg:col-span-1 border-r border-slate-100 pr-4">
                                        <h4 className="text-[11px] font-bold text-blue-600 uppercase mb-3 border-b border-blue-50 pb-1">1. Chỉ số sinh tồn (Y tá)</h4>
                                        {record.vitals ? (
                                            <div className="grid grid-cols-2 gap-y-3 gap-x-2 text-xs">
                                                <div className="flex flex-col"><span className="text-slate-400 text-[10px]">Nhiệt độ</span><span className="font-semibold">{record.vitals.temperature}°C</span></div>
                                                <div className="flex flex-col"><span className="text-slate-400 text-[10px]">Huyết áp</span><span className="font-semibold">{record.vitals.bloodPressure}</span></div>
                                                <div className="flex flex-col"><span className="text-slate-400 text-[10px]">Mạch</span><span className="font-semibold">{record.vitals.heartRate} bpm</span></div>
                                                <div className="flex flex-col"><span className="text-slate-400 text-[10px]">Cân nặng</span><span className="font-semibold">{record.vitals.weight} kg</span></div>
                                                <div className="flex flex-col col-span-2"><span className="text-slate-400 text-[10px]">SpO2</span><span className="font-semibold">{record.vitals.spO2}%</span></div>
                                                {record.vitals.nurseNote && (
                                                    <div className="col-span-2 mt-1">
                                                        <span className="text-slate-400 text-[10px]">Ghi chú:</span>
                                                        <p className="italic text-slate-600 leading-tight">"{record.vitals.nurseNote}"</p>
                                                    </div>
                                                )}
                                            </div>
                                        ) : (
                                            <p className="text-[10px] text-slate-400 italic">Không có dữ liệu y tá ghi lại.</p>
                                        )}
                                    </div>

                                    <div className="lg:col-span-2 space-y-5">
                                        <div>
                                            <h4 className="text-[11px] font-bold text-slate-700 uppercase mb-2 border-b border-slate-100 pb-1">2. Kết luận từ Bác sĩ</h4>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                    <p className="text-[10px] text-slate-400 font-bold uppercase mb-0.5">Triệu chứng:</p>
                                                    <p className="text-xs text-slate-700 leading-relaxed">{record.symptoms || "N/A"}</p>
                                                </div>
                                                <div>
                                                    <p className="text-[10px] text-slate-400 font-bold uppercase mb-0.5">Chẩn đoán:</p>
                                                    <p className="text-xs font-bold text-slate-900 leading-relaxed">{record.chan_doan}</p>
                                                </div>
                                            </div>
                                        </div>

                                        {record.toa_thuoc && record.toa_thuoc.length > 0 && (
                                            <div>
                                                <h4 className="text-[11px] font-bold text-slate-700 uppercase mb-2 border-b border-slate-100 pb-1">3. Toa thuốc được cấp</h4>
                                                <div className="overflow-x-auto">
                                                    <table className="w-full text-left text-xs border border-slate-200">
                                                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold">
                                                            <tr>
                                                                <th className="px-3 py-2 border-r border-slate-200">Tên thuốc</th>
                                                                <th className="px-3 py-2 border-r border-slate-200 text-center">Liều dùng (S-T-C-T)</th>
                                                                <th className="px-3 py-2 border-r border-slate-200 text-center">Ngày</th>
                                                                <th className="px-3 py-2">Ghi chú</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody className="divide-y divide-slate-100">
                                                            {record.toa_thuoc.map((med, midx) => (
                                                                <tr key={midx} className="hover:bg-slate-50/50">
                                                                    <td className="px-3 py-2 font-bold text-slate-800 border-r border-slate-200">{med.tenThuoc}</td>
                                                                    <td className="px-3 py-2 text-center border-r border-slate-200 font-mono text-[10px]">
                                                                        {med.sang} - {med.trua} - {med.chieu} - {med.toi}
                                                                    </td>
                                                                    <td className="px-3 py-2 text-center border-r border-slate-200">{med.days}</td>
                                                                    <td className="px-3 py-2 text-slate-500 italic text-[11px]">{med.ghiChu || "-"}</td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {showReviewModal && (
                <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-lg shadow-xl max-w-md w-full overflow-hidden border border-slate-200">
                        <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex justify-between items-center">
                            <h2 className="font-bold text-slate-800">Đánh giá Bác sĩ</h2>
                            <button onClick={() => setShowReviewModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
                        </div>
                        <div className="p-6">
                            <p className="text-sm text-slate-600 mb-4">Bạn đang đánh giá bác sĩ: <span className="font-bold text-slate-800">{selectedDoc}</span></p>

                            <div className="mb-6">
                                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-3">Mức độ hài lòng (1-5 sao):</label>
                                <div className="flex gap-2">
                                    {[1, 2, 3, 4, 5].map((num) => (
                                        <button
                                            key={num}
                                            onClick={() => setRating(num)}
                                            className="focus:outline-none transition-transform hover:scale-110 active:scale-90"
                                            title={`${num} Sao`}
                                        >
                                            <svg
                                                xmlns="http://www.w3.org/2000/svg"
                                                className={`w-10 h-10 transition-colors ${rating >= num ? 'text-amber-400 drop-shadow-sm' : 'text-slate-200'}`}
                                                viewBox="0 0 24 24"
                                                fill="currentColor"
                                            >
                                                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                                            </svg>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="mb-6">
                                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-2">Nhận xét của bạn:</label>
                                <textarea
                                    value={comment}
                                    onChange={(e) => setComment(e.target.value)}
                                    className="w-full p-3 border border-slate-300 rounded focus:border-blue-500 outline-none text-sm min-h-[100px] shadow-sm resize-none"
                                    placeholder="Chia sẻ trải nghiệm khám bệnh của bạn..."
                                ></textarea>
                            </div>

                            <div className="flex gap-3">
                                <button
                                    onClick={() => setShowReviewModal(false)}
                                    className="flex-1 py-2 border border-slate-300 rounded font-bold text-sm text-slate-600 hover:bg-slate-50 transition-colors"
                                >
                                    Hủy bỏ
                                </button>
                                <button
                                    onClick={handleSubmitReview}
                                    disabled={submitting}
                                    className={`flex-1 py-2 bg-blue-600 text-white rounded font-bold text-sm hover:bg-blue-700 transition-colors shadow-sm ${submitting ? 'opacity-50 cursor-not-allowed' : ''}`}
                                >
                                    {submitting ? "Đang gửi..." : "Gửi đánh giá"}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PatientHistory;
