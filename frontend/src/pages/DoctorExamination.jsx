import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { useParams, useNavigate } from 'react-router-dom';
import doctorService from '../services/doctorService';

const DoctorExamination = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const doctorName = localStorage.getItem("userName");

    const [appointment, setAppointment] = useState(null);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [suggestions, setSuggestions] = useState([]);
    const [selectedMed, setSelectedMed] = useState(null);
    const [dosage, setDosage] = useState({ sang: 0, trua: 0, chieu: 0, toi: 0 });
    const [days, setDays] = useState(1);
    const [symptoms, setSymptoms] = useState('');
    const [diagnosis, setDiagnosis] = useState('');
    const [medicines, setMedicines] = useState([]);
    const [nurseSigns, setNurseSigns] = useState(null);
    const [followUpDate, setFollowUpDate] = useState('');
    const [showFollowUp, setShowFollowUp] = useState(false);

    const [isAddMedModalOpen, setIsAddMedModalOpen] = useState(false);
    const [newMedForm, setNewMedForm] = useState({ tenThuoc: '', gia: 0, lieuLuong: '', dang: 'Viên' });

    const [showSuggestions, setShowSuggestions] = useState(false);

    useEffect(() => {
        const fetchAppointmentData = async () => {
            try {
                setLoading(true);
                const data = await doctorService.getAppointmentById(id);
                setAppointment(data);

                const vitalsData = await doctorService.getVitals(id);
                if (vitalsData && vitalsData.length > 0) {
                    setNurseSigns(vitalsData[0]);
                }
            } catch (err) {
                console.error("Lỗi lấy dữ liệu khám chi tiết:", err);
                const errorMsg = err.response?.data?.message || err.message || "Không tìm thấy thông tin lượt khám!";
                toast.error(errorMsg);
                console.log(">>> [DEBUG] Điều hướng về /doctor do lỗi:", errorMsg);
                navigate('/doctor');
            } finally {
                setLoading(false);
            }
        };
        fetchAppointmentData();
    }, [id, navigate]);

    useEffect(() => {
        const delayDebounceFn = setTimeout(() => {
            fetchMedicines(searchTerm);
        }, 300);
        return () => clearTimeout(delayDebounceFn);
    }, [searchTerm]);

    const fetchMedicines = async (name) => {
        try {
            const data = await doctorService.searchMedicines(name);
            setSuggestions(data);
        } catch (error) {
            console.error(error);
        }
    };

    const handleSelectMedicine = (med) => {
        setSelectedMed(med);
        setSearchTerm(med.tenThuoc);
        setSuggestions([]);
        setDosage({
            sang: med.phatDoGoiY?.sang || 0,
            trua: med.phatDoGoiY?.trua || 0,
            chieu: med.phatDoGoiY?.chieu || 0,
            toi: med.phatDoGoiY?.toi || 0
        });
    };

    const handleAddMedicine = () => {
        if (!selectedMed) return;
        const dailyTotal = (parseInt(dosage.sang) || 0) + (parseInt(dosage.trua) || 0) + (parseInt(dosage.chieu) || 0) + (parseInt(dosage.toi) || 0);
        const totalQuantity = (dailyTotal || 1) * days;
        const newMedicine = {
            tenThuoc: selectedMed.tenThuoc,
            lieuLuong: selectedMed.lieuLuong || "",
            dang: selectedMed.dang || "",
            sang: dosage.sang,
            trua: dosage.trua,
            chieu: dosage.chieu,
            toi: dosage.toi,
            days: days,
            ghiChu: "",
            totalPrice: totalQuantity * (selectedMed.gia || 0)
        };
        setMedicines([...medicines, newMedicine]);
        setSelectedMed(null);
        setSearchTerm('');
        setDosage({ sang: 0, trua: 0, chieu: 0, toi: 0 });
        setDays(1);
    };

    const handleCreateNewMed = async () => {
        if (!newMedForm.tenThuoc || !newMedForm.gia) {
            return toast.error("Vui lòng nhập tên thuốc và giá!");
        }
        try {
            const data = await doctorService.addMedicine(newMedForm);
            toast.success("Đã thêm thuốc mới vào danh mục!");
            handleSelectMedicine(data.medicine);
            setIsAddMedModalOpen(false);
            setNewMedForm({ tenThuoc: '', gia: 0, lieuLuong: '', dang: 'Viên' });
        } catch (error) {
            console.error(error);
            toast.error(error.response?.data?.message || "Không thể thêm thuốc mới.");
        }
    };

    const handleMedicineNoteChange = (index, value) => {
        const updated = [...medicines];
        updated[index].ghiChu = value;
        setMedicines(updated);
    };

    const removeMedicine = (index) => {
        const updatedMedicines = [...medicines];
        updatedMedicines.splice(index, 1);
        setMedicines(updatedMedicines);
    };

    const savePrescription = async () => {
        if (!diagnosis) return toast.error("Vui lòng nhập chẩn đoán trước khi lưu!");

        try {
            const vitalsData = await doctorService.getVitals(id);
            const latestVitals = (vitalsData && vitalsData.length > 0) ? vitalsData[0] : nurseSigns;

            const prescriptionData = {
                patientId: appointment.patientId || "BN001",
                patientName: appointment.patientName,
                nurseSigns: latestVitals ? {
                    weight: latestVitals.weight,
                    temperature: latestVitals.temperature,
                    bloodPressure: latestVitals.bloodPressure,
                    heartRate: latestVitals.heartRate,
                    spO2: latestVitals.spO2,
                    note: latestVitals.note
                } : null,
                symptoms,
                diagnosis,
                medicines,
                totalOrderPrice: medicines.reduce((sum, m) => sum + m.totalPrice, 0),
                followUpDate: showFollowUp ? followUpDate : null
            };

            const res = await doctorService.savePrescription(prescriptionData);
            if (res.success) {
                await doctorService.completeAppointment(id);
                toast.success("Lưu kết quả khám và hoàn tất thành công!");
                navigate('/doctor');
            }
        } catch (error) {
            console.error("Lỗi khi lưu dữ liệu:", error);
            toast.error("Không thể lưu kết quả khám!");
        }
    };

    if (loading) return <div className="p-10 text-center text-slate-500">Đang tải...</div>;
    if (!appointment) return <div className="p-10 text-center text-red-500">Lỗi: Không tìm thấy lượt khám.</div>;

    return (
        <div className="max-w-7xl mx-auto p-4 bg-white min-h-screen font-sans text-slate-800">
            <div className="flex justify-between items-center bg-white border-b border-slate-300 pb-4 mb-6">
                <button
                    onClick={() => navigate('/doctor')}
                    className="border border-slate-300 px-3 py-1.5 rounded hover:bg-slate-50 text-sm font-bold"
                >
                    ← THOÁT
                </button>
                <div className="text-right">
                    <h1 className="text-xl font-bold">{appointment.patientName}</h1>
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Khám bệnh & Kê đơn</span>
                </div>
            </div>

            <div className="flex flex-col gap-6">
                <div className="bg-slate-50 border border-slate-200 rounded p-4">
                    <div className="mb-4 flex items-center justify-between">
                        <h2 className="font-bold text-xs uppercase text-slate-500 tracking-wider">Thông tin lâm sàng</h2>
                        {nurseSigns && (
                            <div className="flex gap-4 text-[11px] font-bold">
                                <span>Cân nặng: {nurseSigns.weight}kg</span>
                                <span className="text-orange-600">Nhiệt độ: {nurseSigns.temperature}°C</span>
                                <span>Huyết áp: {nurseSigns.bloodPressure}</span>
                                <span className="text-red-600">Mạch: {nurseSigns.heartRate}</span>
                                <span className="text-sky-600">SpO2: {nurseSigns.spO2}%</span>
                            </div>
                        )}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Triệu chứng của bệnh nhân</label>
                            <textarea
                                className="w-full border border-slate-300 p-2 rounded h-24 text-sm outline-none focus:border-slate-500"
                                value={symptoms}
                                onChange={(e) => setSymptoms(e.target.value)}
                                placeholder="Nhập triệu chứng..."
                            />
                        </div>
                        <div>
                            <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Chẩn đoán của bác sĩ (*)</label>
                            <textarea
                                className="w-full border border-slate-300 p-2 rounded h-24 text-sm outline-none focus:border-slate-500 font-medium"
                                value={diagnosis}
                                onChange={(e) => setDiagnosis(e.target.value)}
                                placeholder="Nhập chẩn đoán kết luận..."
                            />
                        </div>
                    </div>
                </div>

                <div className="bg-white border border-slate-300 rounded p-4">
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="font-bold text-xs uppercase text-slate-500 tracking-wider">Tìm thuốc & Liều dùng</h2>
                        <button
                            onClick={() => setIsAddMedModalOpen(true)}
                            className="text-[10px] font-black text-sky-600 uppercase bg-sky-50 px-3 py-1.5 rounded-lg border border-sky-100 hover:bg-sky-100 transition-all flex items-center gap-1"
                        >
                            <span className="text-sm">+</span> Thêm thuốc mới vào kho
                        </button>
                    </div>
                    <div className="flex flex-col md:flex-row gap-4">
                        <div className="flex-1 relative">
                            <input
                                type="text"
                                className="w-full border border-slate-300 p-2 rounded text-sm font-bold outline-none focus:border-sky-500"
                                placeholder="Gõ tên thuốc để tìm..."
                                value={searchTerm}
                                onChange={(e) => {
                                    setSearchTerm(e.target.value);
                                    setShowSuggestions(true);
                                }}
                                onFocus={() => {
                                    if (searchTerm.length >= 2) fetchMedicines(searchTerm);
                                    setShowSuggestions(true);
                                }}
                                onClick={() => {
                                    if (searchTerm.length === 0) fetchMedicines('');
                                    setShowSuggestions(true);
                                }}
                                onBlur={() => {
                                    setTimeout(() => setShowSuggestions(false), 200);
                                }}
                            />
                            {showSuggestions && suggestions.length > 0 && (
                                <ul className="absolute z-50 left-0 right-0 top-full mt-1 bg-white border border-slate-300 shadow-xl max-h-48 overflow-y-auto rounded text-slate-800">
                                    {suggestions.map((med) => (
                                        <li key={med._id} className="p-2 hover:bg-slate-100 cursor-pointer border-b border-slate-50 flex justify-between items-center" onClick={() => handleSelectMedicine(med)}>
                                            <span className="text-sm font-bold">{med.tenThuoc} <small className="text-slate-400 font-normal">({med.lieuLuong} - {med.dang})</small></span>
                                            <span className="text-xs font-bold text-emerald-600">{med.gia.toLocaleString()}đ</span>
                                        </li>
                                    ))}
                                    <li
                                        className="p-3 bg-sky-50 text-sky-600 text-xs font-bold text-center cursor-pointer hover:bg-sky-100"
                                        onClick={() => {
                                            setNewMedForm({ ...newMedForm, tenThuoc: searchTerm });
                                            setIsAddMedModalOpen(true);
                                            setSuggestions([]);
                                        }}
                                    >
                                        + KHÔNG TÌM THẤY? THÊM THUỐC MỚI TẠI ĐÂY
                                    </li>
                                </ul>
                            )}
                        </div>

                        {selectedMed && (
                            <div className="flex flex-wrap items-end gap-2 bg-slate-50 p-2 rounded border border-slate-200">
                                {['sang', 'trua', 'chieu', 'toi'].map(buoi => (
                                    <div key={buoi} className="w-16">
                                        <label className="text-[9px] uppercase font-bold text-slate-400 block text-center">{buoi}</label>
                                        <input
                                            type="text"
                                            inputMode="numeric"
                                            className="w-full border border-slate-300 p-1 rounded text-center text-sm font-bold"
                                            value={dosage[buoi] === 0 ? "" : dosage[buoi]}
                                            placeholder="0"
                                            onChange={(e) => {
                                                const val = e.target.value.replace(/\D/g, "");
                                                setDosage({ ...dosage, [buoi]: val === "" ? 0 : parseInt(val, 10) });
                                            }}
                                        />
                                    </div>
                                ))}
                                <div className="w-16">
                                    <label className="text-[9px] uppercase font-bold text-slate-400 block text-center">Ngày</label>
                                    <input
                                        type="text"
                                        inputMode="numeric"
                                        className="w-full border border-slate-300 p-1 rounded text-center text-sm font-bold"
                                        value={days === 0 ? "" : days}
                                        placeholder="0"
                                        onChange={(e) => {
                                            const val = e.target.value.replace(/\D/g, "");
                                            setDays(val === "" ? 0 : parseInt(val, 10));
                                        }}
                                    />
                                </div>
                                <button onClick={handleAddMedicine} className="bg-slate-700 text-white px-4 py-1.5 rounded text-xs font-bold hover:bg-slate-600 transition-colors uppercase">Thêm</button>
                            </div>
                        )}
                    </div>
                </div>

                <div className="border border-slate-300 rounded overflow-hidden">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-100 border-b border-slate-300 font-bold text-[10px] text-slate-500 uppercase">
                            <tr>
                                <th className="p-2 border-r border-slate-200">Tên thuốc</th>
                                <th className="p-2 border-r border-slate-200 text-center">Liều</th>
                                <th className="p-2 border-r border-slate-200 text-center">Sáng</th>
                                <th className="p-2 border-r border-slate-200 text-center">Trưa</th>
                                <th className="p-2 border-r border-slate-200 text-center">Chiều</th>
                                <th className="p-2 border-r border-slate-200 text-center">Tối</th>
                                <th className="p-2 border-r border-slate-200 text-center">Ngày</th>
                                <th className="p-2 border-r border-slate-200 w-1/3">Dặn dò của bác sĩ</th>
                                <th className="p-2 text-right">Thành tiền</th>
                                <th className="p-2"></th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                            {medicines.length === 0 ? (
                                <tr><td colSpan="10" className="p-8 text-center text-slate-400 italic">Chưa có thông tin thuốc</td></tr>
                            ) : (
                                medicines.map((med, idx) => (
                                    <tr key={idx}>
                                        <td className="p-2 font-bold border-r border-slate-200">{med.tenThuoc} <br /><span className="text-[10px] text-slate-400 uppercase">{med.dang}</span></td>
                                        <td className="p-2 text-center border-r border-slate-200 text-xs">{med.lieuLuong}</td>
                                        <td className="p-2 text-center border-r border-slate-200 font-bold">{med.sang}</td>
                                        <td className="p-2 text-center border-r border-slate-200 font-bold">{med.trua}</td>
                                        <td className="p-2 text-center border-r border-slate-200 font-bold">{med.chieu}</td>
                                        <td className="p-2 text-center border-r border-slate-200 font-bold">{med.toi}</td>
                                        <td className="p-2 text-center border-r border-slate-200 font-bold">{med.days}</td>
                                        <td className="p-2 border-r border-slate-200">
                                            <input
                                                type="text"
                                                className="w-full border-b border-slate-200 p-1 text-xs outline-none focus:border-slate-500"
                                                placeholder="Bác sĩ ghi chú..."
                                                value={med.ghiChu}
                                                onChange={(e) => handleMedicineNoteChange(idx, e.target.value)}
                                            />
                                        </td>
                                        <td className="p-2 text-right font-bold border-r border-slate-200">{med.totalPrice.toLocaleString()}đ</td>
                                        <td className="p-2 text-center">
                                            <button onClick={() => removeMedicine(idx)} className="text-slate-300 hover:text-red-500 font-bold px-2">×</button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                        {medicines.length > 0 && (
                            <tfoot className="bg-slate-50 border-t border-slate-300 font-bold">
                                <tr>
                                    <td colSpan="8" className="p-3 text-right text-xs uppercase text-slate-400">Tổng cộng:</td>
                                    <td className="p-3 text-right text-lg text-slate-800">{medicines.reduce((sum, item) => sum + item.totalPrice, 0).toLocaleString()}đ</td>
                                    <td></td>
                                </tr>
                            </tfoot>
                        )}
                    </table>
                </div>

                <div className="flex flex-col md:flex-row justify-between items-center gap-4 border-t border-slate-200 pt-6">
                    <div className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            id="followUp"
                            className="w-4 h-4 accent-slate-700 pointer-cursor"
                            checked={showFollowUp}
                            onChange={(e) => setShowFollowUp(e.target.checked)}
                        />
                        <label htmlFor="followUp" className="text-sm font-bold text-slate-600 uppercase cursor-pointer">Hẹn ngày tái khám</label>
                        {showFollowUp && (
                            <input
                                type="date"
                                className="border border-slate-300 p-1 rounded text-sm ml-2 font-bold outline-none focus:border-slate-500"
                                value={followUpDate}
                                onChange={(e) => setFollowUpDate(e.target.value)}
                            />
                        )}
                    </div>

                    <button
                        onClick={savePrescription}
                        className="bg-emerald-600 text-white px-10 py-3 rounded font-bold hover:bg-emerald-700 transition shadow-sm uppercase text-sm tracking-widest"
                    >
                        Khám bệnh hoàn tất
                    </button>
                </div>
            </div>

            {isAddMedModalOpen && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[100] flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-200">
                        <div className="p-6 border-b border-slate-100 bg-slate-50">
                            <h3 className="text-lg font-bold text-slate-800">Thêm thuốc mới vào danh mục</h3>
                            <p className="text-xs text-slate-400 mt-1 uppercase font-bold tracking-tighter">Nhập thông tin thuốc để sử dụng lần sau</p>
                        </div>
                        <div className="p-6 space-y-4">
                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase block mb-1">Tên thuốc (*)</label>
                                <input
                                    type="text"
                                    className="w-full border border-slate-200 p-3 rounded-2xl text-sm font-bold outline-none focus:border-sky-500 bg-slate-50"
                                    value={newMedForm.tenThuoc}
                                    onChange={(e) => setNewMedForm({ ...newMedForm, tenThuoc: e.target.value })}
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-[10px] font-black text-slate-400 uppercase block mb-1">Giá thuốc (VNĐ) (*)</label>
                                    <input
                                        type="text"
                                        inputMode="numeric"
                                        className="w-full border border-slate-200 p-3 rounded-2xl text-sm font-bold outline-none focus:border-sky-500 bg-slate-50"
                                        value={newMedForm.gia === 0 ? "" : newMedForm.gia}
                                        placeholder="0"
                                        onChange={(e) => {
                                            const val = e.target.value.replace(/\D/g, ""); // Chỉ cho phép nhập số
                                            setNewMedForm({ ...newMedForm, gia: val === "" ? 0 : parseInt(val, 10) });
                                        }}
                                    />
                                </div>
                                <div>
                                    <label className="text-[10px] font-black text-slate-400 uppercase block mb-1">Đơn vị (Dạng)</label>
                                    <select
                                        className="w-full border border-slate-200 p-3 rounded-2xl text-sm font-bold outline-none focus:border-sky-500 bg-slate-50"
                                        value={newMedForm.dang}
                                        onChange={(e) => setNewMedForm({ ...newMedForm, dang: e.target.value })}
                                    >
                                        <option value="Viên">Viên</option>
                                        <option value="Ống">Ống</option>
                                        <option value="Chai">Chai</option>
                                        <option value="Gói">Gói</option>
                                        <option value="Tuýp">Tuýp</option>
                                    </select>
                                </div>
                            </div>
                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase block mb-1">Hàm lượng (Ví dụ: 500mg)</label>
                                <input
                                    type="text"
                                    className="w-full border border-slate-200 p-3 rounded-2xl text-sm font-bold outline-none focus:border-sky-500 bg-slate-50"
                                    value={newMedForm.lieuLuong}
                                    onChange={(e) => setNewMedForm({ ...newMedForm, lieuLuong: e.target.value })}
                                />
                            </div>
                        </div>
                        <div className="p-6 bg-slate-50 flex gap-3">
                            <button
                                onClick={() => setIsAddMedModalOpen(false)}
                                className="flex-1 px-4 py-3 border border-slate-200 rounded-2xl text-sm font-bold text-slate-500 hover:bg-slate-100 transition-all uppercase"
                            >
                                Hủy bỏ
                            </button>
                            <button
                                onClick={handleCreateNewMed}
                                className="flex-1 px-4 py-3 bg-sky-600 text-white rounded-2xl text-sm font-bold hover:bg-sky-700 transition-all shadow-lg active:scale-95 uppercase"
                            >
                                Lưu vào hệ thống
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DoctorExamination;