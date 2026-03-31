import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import axios from 'axios';

const pad2 = (n) => String(n).padStart(2, '0');
const toLocalDateString = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

const SLOT_DEFS = [
  { slot: '07:00 - 08:00', session: 'morning' },
  { slot: '09:00 - 10:00', session: 'morning' },
  { slot: '13:00 - 15:00', session: 'evening' },
  { slot: '16:00 - 18:00', session: 'evening' },
];

const validateVitalsFront = (v) => {
  const errors = [];
  const temperature = Number(v.temperature);
  if (Number.isNaN(temperature) || temperature < 35 || temperature > 42) {
    errors.push('Nhiệt độ phải trong khoảng 35 - 42 °C');
  }

  const bloodPressure = String(v.bloodPressure || '').trim();
  const m = bloodPressure.match(/^(\d{2,3})\s*\/\s*(\d{2,3})$/);
  if (!m) {
    errors.push('Huyết áp phải theo dạng "Systolic/Diastolic" ví dụ "120/80"');
  } else {
    const systolic = Number(m[1]);
    const diastolic = Number(m[2]);
    if (Number.isNaN(systolic) || systolic < 70 || systolic > 250) errors.push('Systolic phải 70 - 250 mmHg');
    if (Number.isNaN(diastolic) || diastolic < 40 || diastolic > 150) errors.push('Diastolic phải 40 - 150 mmHg');
  }

  const heartRate = Number(v.heartRate);
  if (Number.isNaN(heartRate) || heartRate < 30 || heartRate > 220) errors.push('Mạch phải 30 - 220 lần/phút');

  const weight = Number(v.weight);
  if (Number.isNaN(weight) || weight < 0 || weight > 300) errors.push('Cân nặng phải 0 - 300 kg');

  const spO2 = Number(v.spO2);
  if (Number.isNaN(spO2) || spO2 < 50 || spO2 > 100) errors.push('SpO2 phải 50 - 100 %');

  return errors;
};

const NurseVitals = () => {
  const todayStr = useMemo(() => toLocalDateString(new Date()), []);

  const [tab, setTab] = useState('list');

  const [walkin, setWalkin] = useState({
    name: '',
    gender: 'Nam',
    age: '',
    email: '',
    password: '',
    address: '',
    phone: '',
    cccd: '',
    date: todayStr,
    timeSlot: SLOT_DEFS[0].slot,
    department: '',
    doctorName: '',
  });

  const [walkinBusy, setWalkinBusy] = useState(false);
  const [doctors, setDoctors] = useState([]);
  const [recentAppointments, setRecentAppointments] = useState([]);
  const [recentLoading, setRecentLoading] = useState(false);

  const [searchName, setSearchName] = useState('');
  const [searchDate, setSearchDate] = useState(todayStr);
  const [searchResults, setSearchResults] = useState([]);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [vitalsHistory, setVitalsHistory] = useState([]);
  const [vitalsEligibility, setVitalsEligibility] = useState(null);
  const [vitalsEligLoading, setVitalsEligLoading] = useState(false);
  const [savingVitals, setSavingVitals] = useState(false);

  const [vitals, setVitals] = useState({
    temperature: '',
    bloodPressure: '',
    heartRate: '',
    weight: '',
    spO2: '',
    note: '',
  });

  const resetVitals = () =>
    setVitals({
      temperature: '',
      bloodPressure: '',
      heartRate: '',
      weight: '',
      spO2: '',
      note: '',
    });

  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const res = await axios.get('http://localhost:5000/api/auth/doctors');
        setDoctors(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        console.error('Không thể tải danh sách bác sĩ:', err);
      }
    };
    fetchDoctors();
  }, []);

  const uniqueDepartments = Array.from(
    new Set((doctors || []).map((d) => d.department).filter(Boolean))
  );

  const filteredDoctors = walkin.department
    ? doctors.filter((d) => d.department === walkin.department)
    : [];

  const fetchRecentAppointments = async () => {
    try {
      setRecentLoading(true);
      const res = await axios.get('http://localhost:5000/api/nurse/appointments/recent', {
        params: { limit: 80 },
      });
      setRecentAppointments(res.data?.results || []);
    } catch (err) {
      console.error('Không thể lấy lịch gần đây:', err);
    } finally {
      setRecentLoading(false);
    }
  };

  useEffect(() => {
    fetchRecentAppointments();
  }, []);

  const fetchHistoryByAppointment = async (appointmentId) => {
    if (!appointmentId) return;
    try {
      const res = await axios.get(
        `http://localhost:5000/api/vitals/history/by-appointment/${appointmentId}`
      );
      setVitalsHistory(res.data || []);
    } catch (err) {
      console.error('Không thể lấy history:', err);
    }
  };

  const fetchVitalsEligibility = async (appointmentId) => {
    if (!appointmentId) {
      setVitalsEligibility(null);
      return;
    }
    try {
      setVitalsEligLoading(true);
      const res = await axios.get(
        `http://localhost:5000/api/nurse/appointments/${appointmentId}/vitals-eligibility`
      );
      setVitalsEligibility(res.data);
    } catch (err) {
      setVitalsEligibility({
        success: false,
        allowed: false,
        message: err.response?.data?.error || 'Không kiểm tra được điều kiện ghi sinh hiệu',
      });
    } finally {
      setVitalsEligLoading(false);
    }
  };

  const handleWalkinSubmit = async (e) => {
    e.preventDefault();
    setWalkinBusy(true);
    try {
      const trimmedName = String(walkin.name || '').trim();
      const trimmedEmail = String(walkin.email || '').trim();
      const phoneDigits = String(walkin.phone || '').trim();
      const cccdDigits = String(walkin.cccd || '').trim();

      if (!trimmedName || !/^[\p{L}\s]+$/u.test(trimmedName)) {
        toast.error('Tên chỉ được chứa chữ (không có số/ký tự khác);.');
        return;
      }
      if (!/^\d{10}$/.test(phoneDigits)) {
        toast.info('Số điện thoại phải đủ 10 số và chỉ gồm chữ số.');
        return;
      }
      if (!/^\d{10}$/.test(cccdDigits)) {
        toast.info('CCCD phải đủ 10 số và chỉ gồm chữ số.');
        return;
      }
      if (!/^[^\s@]+@gmail\.com$/i.test(trimmedEmail)) {
        toast.info('Email phải có đuôi @gmail.com');
        return;
      }

      const payload = { ...walkin };
      const res = await axios.post('http://localhost:5000/api/nurse/walk-in-booking', payload);
      if (res.data?.success) {
        if (res.data.alreadyHasAppointment) {
          toast.info(
            res.data.message ||
                'Bệnh nhân đã có lịch trong ngày. Hãy ghi sinh hiệu đúng khung giờ.'
          );
          fetchRecentAppointments();
          return;
        }
        const appointment = res.data.appointment;
        setSelectedAppointment(appointment);
        setTab('vitals');
        resetVitals();
        fetchHistoryByAppointment(appointment?._id);
        fetchVitalsEligibility(appointment?._id);
        fetchRecentAppointments();
        toast.info('Đã tạo lịch hẹn — có thể ghi sinh hiệu ngay.');
      } else {
        toast.error(res.data?.error || 'Không tạo được lịch!');
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Lỗi tạo lịch walk-in!');
    } finally {
      setWalkinBusy(false);
    }
  };

  const handleSearch = async () => {
    const name = searchName.trim();
    if (!name) {
      toast.error('Vui lòng nhập tên bệnh nhân để tìm!');
      return;
    }
    try {
      const res = await axios.get('http://localhost:5000/api/nurse/appointments/search', {
        params: { name, date: searchDate },
      });
      setSearchResults(res.data?.results || []);
      setSelectedAppointment(null);
      setVitalsHistory([]);
      setVitalsEligibility(null);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Không thể tìm bệnh nhân!');
    }
  };

  const handleSelectAppointment = (apt) => {
    setSelectedAppointment(apt);
    setVitalsHistory([]);
    fetchHistoryByAppointment(apt?._id);
    fetchVitalsEligibility(apt?._id);
  };

  const handleSaveVitals = async (e) => {
    e.preventDefault();
    if (!selectedAppointment?._id) {
      toast.error('Vui lòng chọn bệnh nhân có lịch đang chờ!');
      return;
    }

    if (vitalsEligibility && vitalsEligibility.success === true && vitalsEligibility.allowed === false) {
      toast.info(vitalsEligibility.message || 'Chưa thể ghi sinh hiệu cho lịch này.');
      return;
    }

    const errors = validateVitalsFront(vitals);
    if (errors.length) {
      toast.info(errors.join('\n'));
      return;
    }

    setSavingVitals(true);
    try {
      const payload = {
        appointmentId: selectedAppointment._id,
        temperature: Number(vitals.temperature),
        bloodPressure: vitals.bloodPressure,
        heartRate: Number(vitals.heartRate),
        weight: Number(vitals.weight),
        spO2: Number(vitals.spO2),
        note: vitals.note || undefined,
        recordedBy: localStorage.getItem("userName") || "Y tá",
      };

      const res = await axios.post('http://localhost:5000/api/vitals/save-for-appointment', payload);
      if (res.data?.success) {
        toast.info('Đã lưu chỉ số sinh tồn!');
        resetVitals();
        handleSearch();
        fetchRecentAppointments();
        setSelectedAppointment(null);
        setVitalsHistory([]);
        setVitalsEligibility(null);
      } else {
        toast.error(res.data?.error || 'Không lưu được!');
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Lỗi khi lưu chỉ số!');
    } finally {
      setSavingVitals(false);
    }
  };

  const handleCancelAppointment = async (id) => {
    if (!id) return;
    const ok = window.confirm('Bạn muốn xóa lịch này? (Hệ thống sẽ chuyển sang trạng thái đã hủy)');
    if (!ok) return;
    try {
      const res = await axios.delete(`http://localhost:5000/api/nurse/appointments/${id}`);
      if (res.data?.success) {
        toast.info('Đã hủy lịch!');
        fetchRecentAppointments();
        if (tab === 'vitals') handleSearch();
      } else {
        toast.error(res.data?.error || 'Không thể hủy lịch');
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Lỗi khi hủy lịch');
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Lấy dấu sinh hiệu</h1>
          <p className="text-slate-500 text-sm mt-1">
            Tạo lịch hẹn và ghi sinh hiệu (theo quy định: đến đúng khung giờ hẹn, hoặc ngay sau khi tạo lịch hẹn)
          </p>
        </div>
      </div>

      <div className="flex gap-2">
          <button
            type="button"
            className={`px-4 py-2 rounded-xl font-semibold border transition-colors ${tab === 'list' ? 'bg-sky-600 text-white border-sky-600' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            onClick={() => setTab('list')}
          >
            Lịch hẹn trước
          </button>
          <button
            type="button"
            className={`px-4 py-2 rounded-xl font-semibold border transition-colors ${tab === 'walkin' ? 'bg-sky-600 text-white border-sky-600' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            onClick={() => setTab('walkin')}
          >
            Tạo lịch hẹn
          </button>
          <button
            type="button"
            className={`px-4 py-2 rounded-xl font-semibold border transition-colors ${tab === 'vitals' ? 'bg-sky-600 text-white border-sky-600' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            onClick={() => setTab('vitals')}
          >
            Tìm & ghi dấu hiệu
          </button>
      </div>

      {tab === 'list' && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-800">Lịch hẹn trước</h2>
            <button
              type="button"
              className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 font-semibold hover:bg-slate-50"
              onClick={fetchRecentAppointments}
            >
              Làm mới
            </button>
          </div>
          <div className="p-5">
            {recentLoading ? (
              <div className="text-sm text-slate-500">Đang tải lịch...</div>
            ) : recentAppointments.length === 0 ? (
              <div className="text-sm text-slate-500">Chưa có lịch nào.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="border-b border-slate-100 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="py-2 pr-3">Ngày</th>
                      <th className="py-2 pr-3">Bệnh nhân</th>
                      <th className="py-2 pr-3">Bác sĩ</th>
                      <th className="py-2 pr-3">Khung giờ</th>
                      <th className="py-2 pr-3">Trạng thái</th>
                      <th className="py-2">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentAppointments.map((apt) => (
                      <tr key={apt._id} className="border-b border-slate-50 text-sm">
                        <td className="py-2 pr-3">{apt.date || '-'}</td>
                        <td className="py-2 pr-3 font-semibold">{apt.patientName || '-'}</td>
                        <td className="py-2 pr-3">{apt.doctorName || '-'}</td>
                        <td className="py-2 pr-3">{apt.session || '-'} - {apt.timeSlot || '-'}</td>
                        <td className="py-2 pr-3">{apt.status || '-'}</td>
                        <td className="py-2 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleCancelAppointment(apt._id)}
                            disabled={['completed', 'Đã khám'].includes(apt.status)}
                            className="px-3 py-1 rounded-lg text-xs font-semibold bg-red-50 text-red-600 border border-red-100 hover:bg-red-100 disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            Xóa lịch
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'walkin' && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-800">Tạo lịch hẹn cho bệnh nhân</h2>
            <div className="text-xs text-slate-500">
              Auto-hủy: <span className="font-semibold">11:30</span> (sáng) & <span className="font-semibold">19:00</span> (chiều)
            </div>
          </div>

          <form onSubmit={handleWalkinSubmit} className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-slate-700 mb-1">Họ tên</label>
              <input
                className="w-full p-3 rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-none"
                value={walkin.name}
                onChange={(e) =>
                  setWalkin((p) => ({
                    ...p,
                    name: String(e.target.value)
                      .replace(/[0-9]/g, '')
                      .replace(/[^\p{L}\s]/gu, ''),
                  }))
                }
                placeholder="Ví dụ: Nguyễn Văn A"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Giới tính</label>
              <select
                className="w-full p-3 rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-none bg-white"
                value={walkin.gender}
                onChange={(e) => setWalkin((p) => ({ ...p, gender: e.target.value }))}
              >
                <option value="Nam">Nam</option>
                <option value="Nữ">Nữ</option>
                <option value="Khác">Khác</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Tuổi</label>
              <input
                type="number"
                min={0}
                max={120}
                className="w-full p-3 rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-none"
                value={walkin.age}
                onChange={(e) => setWalkin((p) => ({ ...p, age: e.target.value }))}
                placeholder="Ví dụ: 30"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                className="w-full p-3 rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-none"
                value={walkin.email}
                onChange={(e) => setWalkin((p) => ({ ...p, email: e.target.value }))}
                placeholder="patient@gmail.com"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Số điện thoại</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={10}
                pattern="\\d{10}"
                className="w-full p-3 rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-none"
                value={walkin.phone}
                onChange={(e) =>
                  setWalkin((p) => ({
                    ...p,
                    phone: String(e.target.value).replace(/\\D/g, '').slice(0, 10),
                  }))
                }
                placeholder="Ví dụ: 0901234567"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Mật khẩu (bệnh nhân đổi sau)</label>
              <input
                type="password"
                className="w-full p-3 rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-none"
                value={walkin.password}
                onChange={(e) => setWalkin((p) => ({ ...p, password: e.target.value }))}
                placeholder="Ví dụ: 123456"
                required
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-slate-700 mb-1">Địa chỉ</label>
              <input
                className="w-full p-3 rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-none"
                value={walkin.address}
                onChange={(e) => setWalkin((p) => ({ ...p, address: e.target.value }))}
                placeholder="Ví dụ: Hà Nội"
              />
            </div>

            <div className="md:col-span-1">
              <label className="block text-sm font-semibold text-slate-700 mb-1">CCCD</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={10}
                pattern="\\d{10}"
                className="w-full p-3 rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-none"
                value={walkin.cccd}
                onChange={(e) =>
                  setWalkin((p) => ({
                    ...p,
                    cccd: String(e.target.value).replace(/\\D/g, '').slice(0, 10),
                  }))
                }
                placeholder="Ví dụ: 123456789"
                required
              />
            </div>

            <div className="md:col-span-1">
              <label className="block text-sm font-semibold text-slate-700 mb-1">Ngày hẹn</label>
              <input
                type="date"
                className="w-full p-3 rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-none bg-white"
                min={todayStr}
                value={walkin.date}
                onChange={(e) => setWalkin((p) => ({ ...p, date: e.target.value }))}
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-slate-700 mb-1">Khung giờ</label>
              <select
                className="w-full p-3 rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-none bg-white cursor-pointer"
                value={walkin.timeSlot}
                onChange={(e) => setWalkin((p) => ({ ...p, timeSlot: e.target.value }))}
              >
                {SLOT_DEFS.map((s) => (
                  <option key={s.slot} value={s.slot}>
                    {s.session === 'morning' ? 'Sáng' : 'Chiều'} - {s.slot}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-slate-700 mb-1">Khoa</label>
              <select
                className="w-full p-3 rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-none bg-white cursor-pointer"
                value={walkin.department}
                onChange={(e) =>
                  setWalkin((p) => ({
                    ...p,
                    department: e.target.value,
                    doctorName: '',
                  }))
                }
                required
              >
                <option value="">-- Chọn khoa --</option>
                {uniqueDepartments.map((dep) => (
                  <option key={dep} value={dep}>
                    {dep}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-slate-700 mb-1">Bác sĩ tiếp nhận</label>
              <select
                className="w-full p-3 rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-none bg-white cursor-pointer disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
                value={walkin.doctorName}
                onChange={(e) => setWalkin((p) => ({ ...p, doctorName: e.target.value }))}
                disabled={!walkin.department}
                required
              >
                <option value="">-- Chọn bác sĩ --</option>
                {filteredDoctors.map((d) => (
                  <option key={d.email} value={d.name}>
                    BS. {d.name} {d.department ? `- ${d.department}` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2 flex gap-3 pt-2">
              <button
                type="button"
                className="flex-1 py-3 rounded-xl border border-slate-200 font-semibold text-slate-600 hover:bg-slate-50"
                onClick={() =>
                  setWalkin({
                    name: '',
                    gender: 'Nam',
                    age: '',
                    email: '',
                    password: '',
                    address: '',
                    phone: '',
                    cccd: '',
                    date: todayStr,
                    timeSlot: SLOT_DEFS[0].slot,
                    department: '',
                    doctorName: '',
                  })
                }
              >
                Làm mới
              </button>
              <button
                type="submit"
                disabled={walkinBusy}
                className="flex-1 py-3 rounded-xl bg-sky-600 text-white font-semibold hover:bg-sky-700 disabled:bg-sky-400"
              >
                {walkinBusy ? 'Đang tạo...' : 'Tạo lịch & tiếp nhận'}
              </button>
            </div>
          </form>
        </div>
      )}

      {tab === 'vitals' && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 bg-slate-50">
            <h2 className="text-lg font-bold text-slate-800">Tìm bệnh nhân & ghi sinh hiệu</h2>
            <p className="text-xs text-slate-500 mt-1">
              Lịch bệnh nhân tự đặt: chỉ cần đến đúng khung giờ hẹn để ghi sinh hiệu. Lịch hẹn: ghi được trong 24 giờ sau khi tạo.
            </p>
            <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-2">
                <label className="block text-sm font-semibold text-slate-700 mb-1">Tìm theo họ tên</label>
                <input
                  className="w-full p-3 rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-none"
                  value={searchName}
                  onChange={(e) => setSearchName(e.target.value)}
                  placeholder="Nhập tên bệnh nhân..."
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Ngày</label>
                <input
                  type="date"
                  className="w-full p-3 rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-none bg-white"
                  value={searchDate}
                  onChange={(e) => setSearchDate(e.target.value)}
                />
              </div>
            </div>
            <div className="mt-4 flex gap-3">
              <button
                type="button"
                className="px-5 py-2.5 bg-sky-600 text-white rounded-xl font-semibold hover:bg-sky-700"
                onClick={handleSearch}
              >
                Tìm lịch
              </button>
              <button
                type="button"
                className="px-5 py-2.5 bg-white text-slate-700 rounded-xl font-semibold border border-slate-200 hover:bg-slate-50"
                onClick={() => {
                  setSearchName('');
                  setSearchResults([]);
                  setSelectedAppointment(null);
                  setVitalsHistory([]);
                  setVitalsEligibility(null);
                }}
              >
                Xóa
              </button>
            </div>
          </div>

          <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1">
              <h3 className="font-bold text-slate-700 mb-3">Kết quả tìm kiếm</h3>
              <div className="space-y-2 max-h-[420px] overflow-auto pr-2">
                {searchResults.length === 0 ? (
                  <div className="text-sm text-slate-500 bg-slate-50 border border-slate-100 rounded-xl p-4">
                    Chưa có lịch đang chờ. Nếu cần lịch hẹn, hãy chuyển tab <strong>Tạo lịch hẹn</strong>.
                  </div>
                ) : (
                  searchResults.map((apt) => {
                    const active = selectedAppointment?._id === apt._id;
                    const isWalkIn = apt.appointmentSource === 'walk_in';
                    const isPending = ['pending', 'Chờ xác nhận'].includes(apt.status);
                    return (
                      <button
                        type="button"
                        key={apt._id}
                        onClick={() => handleSelectAppointment(apt)}
                        className={`w-full text-left rounded-xl border p-4 transition-colors ${active ? 'border-sky-400 bg-sky-50' : 'border-slate-200 bg-white hover:bg-slate-50'
                          }`}
                      >
                        <div className="font-bold text-slate-800">{apt.patientName}</div>
                        <div className="text-xs text-slate-500 mt-1">
                          {apt.session === 'morning' ? 'Sáng' : apt.session === 'evening' ? 'Chiều' : apt.session} - {apt.timeSlot || apt.slot}
                        </div>
                        <div className="text-xs text-slate-400 mt-1">Ngày: {apt.date || apt.appointmentDate}</div>
                        <div className="text-[10px] mt-2 font-bold uppercase tracking-wide">
                          {isWalkIn ? (
                            <span className="text-violet-600">Lịch hẹn</span>
                          ) : isPending ? (
                            <span className="text-amber-600">Chờ đến khung giờ</span>
                          ) : (
                            <span className="text-emerald-600">Đã xác nhận</span>
                          )}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            <div className="lg:col-span-2">
              {!selectedAppointment ? (
                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-6 text-slate-600">
                  Chọn 1 bệnh nhân từ danh sách bên trái để bắt đầu ghi dấu hiệu.
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                    <h3 className="text-lg font-bold text-slate-800 mb-3">Thông tin bệnh nhân (từ lịch)</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-4 rounded-xl bg-slate-50">
                        <div className="text-xs text-slate-500 uppercase font-medium">Họ tên</div>
                        <div className="font-semibold text-slate-800">{selectedAppointment.patientName}</div>
                      </div>
                      <div className="p-4 rounded-xl bg-slate-50">
                        <div className="text-xs text-slate-500 uppercase font-medium">Tuổi / Giới tính</div>
                        <div className="font-semibold text-slate-800">
                          {selectedAppointment.age ?? '-'} / {selectedAppointment.gender ?? '-'}
                        </div>
                      </div>
                      <div className="p-4 rounded-xl bg-slate-50">
                        <div className="text-xs text-slate-500 uppercase font-medium">Khung giờ</div>
                        <div className="font-semibold text-slate-800">
                          {selectedAppointment.session === 'morning'
                            ? 'Sáng'
                            : selectedAppointment.session === 'evening'
                              ? 'Chiều'
                              : selectedAppointment.session}{' '}
                          - {selectedAppointment.timeSlot || selectedAppointment.slot}
                        </div>
                      </div>
                      <div className="p-4 rounded-xl bg-slate-50">
                        <div className="text-xs text-slate-500 uppercase font-medium">Địa chỉ / CCCD</div>
                        <div className="font-semibold text-slate-800">
                          {selectedAppointment.address ?? '-'}
                          {selectedAppointment.cccd ? ` / ${selectedAppointment.cccd}` : ''}
                        </div>
                      </div>
                    </div>
                  </div>

                  <form onSubmit={handleSaveVitals} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                    <h3 className="text-lg font-bold text-slate-800 mb-3">Nhập sinh hiệu</h3>
                    <p className="text-xs text-slate-500 mb-4">
                      Không cần nhập tên bệnh nhân. Hệ thống lấy theo lịch đã chọn.
                    </p>

                    {vitalsEligLoading && (
                      <p className="text-sm text-slate-500 mb-4">Đang kiểm tra điều kiện ghi sinh hiệu...</p>
                    )}
                    {!vitalsEligLoading && vitalsEligibility?.success && (
                      <div
                        className={`mb-4 rounded-xl border px-4 py-3 text-sm ${vitalsEligibility.allowed ? 'bg-emerald-50 border-emerald-100 text-emerald-800' : 'bg-amber-50 border-amber-100 text-amber-900'
                          }`}
                      >
                        {vitalsEligibility.message}
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Nhiệt độ (°C)</label>
                        <input
                          type="number"
                          min={35}
                          max={42}
                          step="0.1"
                          value={vitals.temperature}
                          onChange={(e) => setVitals((p) => ({ ...p, temperature: e.target.value }))}
                          className="w-full p-3 rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-none"
                          placeholder="Ví dụ: 37.0"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Huyết áp (mmHg)</label>
                        <input
                          type="text"
                          value={vitals.bloodPressure}
                          onChange={(e) => setVitals((p) => ({ ...p, bloodPressure: e.target.value }))}
                          className="w-full p-3 rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-none"
                          placeholder="Ví dụ: 120/80"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Mạch (lần/phút)</label>
                        <input
                          type="number"
                          min={30}
                          max={220}
                          step="1"
                          value={vitals.heartRate}
                          onChange={(e) => setVitals((p) => ({ ...p, heartRate: e.target.value }))}
                          className="w-full p-3 rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-none"
                          placeholder="Ví dụ: 75"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Cân nặng (kg)</label>
                        <input
                          type="number"
                          min={0}
                          max={300}
                          step="0.1"
                          value={vitals.weight}
                          onChange={(e) => setVitals((p) => ({ ...p, weight: e.target.value }))}
                          className="w-full p-3 rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-none"
                          placeholder="Ví dụ: 60"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">SpO2 (%)</label>
                        <input
                          type="number"
                          min={50}
                          max={100}
                          step="1"
                          value={vitals.spO2}
                          onChange={(e) => setVitals((p) => ({ ...p, spO2: e.target.value }))}
                          className="w-full p-3 rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-none"
                          placeholder="Ví dụ: 98"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Ghi chú (tuỳ chọn)</label>
                        <textarea
                          value={vitals.note}
                          onChange={(e) => setVitals((p) => ({ ...p, note: e.target.value }))}
                          className="w-full p-3 rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-none min-h-[90px]"
                          placeholder="Ví dụ: mệt nhẹ, ho khan..."
                        />
                      </div>
                    </div>

                    <div className="flex gap-3 pt-5">
                      <button
                        type="button"
                        className="flex-1 py-3 rounded-xl border border-slate-200 font-semibold text-slate-600 hover:bg-slate-50"
                        onClick={() => resetVitals()}
                      >
                        Xoá dữ liệu
                      </button>
                      <button
                        type="submit"
                        disabled={
                          savingVitals ||
                          vitalsEligLoading ||
                          (vitalsEligibility?.success && vitalsEligibility.allowed === false)
                        }
                        className="flex-1 py-3 rounded-xl bg-sky-600 text-white font-semibold hover:bg-sky-700 disabled:bg-sky-400"
                      >
                        {savingVitals ? 'Đang lưu...' : 'Lưu dấu hiệu'}
                      </button>
                    </div>
                  </form>

                  <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                    <h3 className="text-lg font-bold text-slate-800 mb-3">Lịch sử đo gần nhất</h3>
                    {vitalsHistory.length === 0 ? (
                      <div className="text-sm text-slate-500">Chưa có dữ liệu cho lịch này.</div>
                    ) : (
                      <div className="space-y-3">
                        {vitalsHistory.slice(0, 10).map((item, idx) => (
                          <div
                            key={item._id || idx}
                            className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between gap-4"
                          >
                            <div>
                              <div className="font-bold text-slate-800">Lần đo #{vitalsHistory.length - idx}</div>
                              <div className="text-xs text-slate-500">{new Date(item.createdAt).toLocaleString()}</div>
                            </div>
                            <div className="text-sm font-bold text-slate-700 whitespace-nowrap">
                              <span className="text-slate-900">{item.temperature}°C</span> · {item.bloodPressure} ·{' '}
                              {item.heartRate} bpm · {item.weight} kg · SpO2 {item.spO2}%
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default NurseVitals;
