import React from "react";
import { Link } from "react-router-dom";

const PatientHome = () => {
  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-800">
          Xin chào, <span className="text-sky-600">Bệnh nhân</span>
        </h1>
        <p className="text-slate-500 text-sm mt-1">
          Chọn một trong các mục bên trái để đặt lịch hoặc xem lịch hẹn của bạn.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-10">
        <Link
          to="/patient/booking"
          className="flex items-center gap-4 p-6 bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md hover:border-sky-200 transition-all group"
        >
          <div className="p-3 rounded-xl bg-sky-100 text-sky-600 group-hover:bg-sky-200 transition-colors">
            <div className="w-7 h-7"></div>
          </div>
          <div className="flex-1">
            <h2 className="font-semibold text-slate-800">Đặt lịch hẹn</h2>
            <p className="text-sm text-slate-500">Đặt lịch khám với bác sĩ</p>
          </div>
          <div className="w-5 h-5 text-slate-300 transition-all group-hover:text-sky-500 group-hover:translate-x-1"></div>
        </Link>

        <Link
          to="/patient/appointments"
          className="flex items-center gap-4 p-6 bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md hover:border-sky-200 transition-all group"
        >
          <div className="p-3 rounded-xl bg-sky-100 text-sky-600 group-hover:bg-sky-200 transition-colors">
            <div className="w-7 h-7"></div>
          </div>
          <div className="flex-1">
            <h2 className="font-semibold text-slate-800">Xem lịch hẹn</h2>
            <p className="text-sm text-slate-500">Lịch khám đã đặt</p>
          </div>
          <div className="w-5 h-5 text-slate-300 transition-all group-hover:text-sky-500 group-hover:translate-x-1"></div>
        </Link>

        <Link
          to="/patient/history"
          className="flex items-center gap-4 p-6 bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md hover:border-emerald-200 transition-all group lg:col-span-2"
        >
          <div className="p-3 rounded-xl bg-emerald-100 text-emerald-600 group-hover:bg-emerald-200 transition-colors">
            <div className="w-7 h-7 flex items-center justify-center font-bold">📋</div>
          </div>
          <div className="flex-1">
            <h2 className="font-semibold text-slate-800">Lịch sử khám bệnh</h2>
            <p className="text-sm text-slate-500">Xem lại toàn bộ kết quả, dấu hiệu y tá và đơn thuốc</p>
          </div>
          <div className="w-5 h-5 text-slate-300 transition-all group-hover:text-emerald-500 group-hover:translate-x-1"></div>
        </Link>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 shadow-sm">
        <h3 className="text-lg font-bold text-amber-800 mb-3 flex items-center gap-2">
          <span>⚠️</span> Lưu ý quan trọng khi đi khám
        </h3>
        <ul className="space-y-3 text-amber-900/80 text-sm">
          <li className="flex items-start gap-3">
            <span className="text-amber-500 mt-0.5">📌</span>
            <p><strong>Mang theo CCCD/CMND:</strong> Bắt buộc mang theo Căn cước công dân hoặc giấy tờ tùy thân có dán ảnh để đối chiếu khi làm thủ tục khám bệnh.</p>
          </li>
          <li className="flex items-start gap-3">
            <span className="text-amber-500 mt-0.5">📂</span>
            <p><strong>Giấy tờ y tế:</strong> Vui lòng chuẩn bị sẵn thẻ BHYT (nếu có), sổ khám bệnh cũ, các kết quả xét nghiệm, đơn thuốc gần nhất để bác sĩ theo dõi.</p>
          </li>
          <li className="flex items-start gap-3">
            <span className="text-amber-500 mt-0.5">💰</span>
            <p><strong>Bảo vệ tài sản cá nhân:</strong> Bệnh viện là khu vực đông người, quý khách vui lòng tự bảo quản cẩn thận tiền bạc, điện thoại và các vật dụng có giá trị khác để phòng ngừa kẻ gian.</p>
          </li>
        </ul>
      </div>
    </div>
  );
};

export default PatientHome;
