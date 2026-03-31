import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api/doctors';

const doctorService = {
    // Get list of all doctors
    getAllDoctors: async () => {
        const res = await axios.get(`${API_BASE_URL}`);
        return res.data;
    },

    // Get doctor profile by email
    getProfile: async (email) => {
        const res = await axios.get(`${API_BASE_URL}/profile/${email}`);
        return res.data;
    },

    // Update doctor profile
    updateProfile: async (data) => {
        const res = await axios.put(`${API_BASE_URL}/update-profile`, data);
        return res.data;
    },

    // Get doctor's appointment schedule
    getSchedule: async (doctorName) => {
        const res = await axios.get(`${API_BASE_URL}/schedule?doctorName=${encodeURIComponent(doctorName || 'undefined')}&t=${Date.now()}`);
        return res.data;
    },

    // Get specific appointment details
    getAppointmentById: async (id) => {
        const res = await axios.get(`${API_BASE_URL}/appointment/${id}`);
        return res.data;
    },

    // Medicine search
    searchMedicines: async (query) => {
        const res = await axios.get(`${API_BASE_URL}/medicines/search?name=${encodeURIComponent(query || '')}`);
        return res.data;
    },

    // Add new medicine record
    addMedicine: async (data) => {
        const res = await axios.post(`${API_BASE_URL}/medicines/add`, data);
        return res.data;
    },

    // Save examination prescription
    savePrescription: async (data) => {
        const res = await axios.post(`${API_BASE_URL}/prescription/save`, data);
        return res.data;
    },

    // Get patient history (prescriptions)
    getPatientHistory: async (patientName) => {
        const res = await axios.get(`${API_BASE_URL}/patient-history?patientName=${encodeURIComponent(patientName)}`);
        return res.data;
    },

    getVitals: async (appointmentId) => {
        const res = await axios.get(`${API_BASE_URL}/vitals/appointment/${appointmentId}`);
        return res.data;
    },

    completeAppointment: async (id) => {
        const res = await axios.put(`${API_BASE_URL}/appointment/complete`, { id });
        return res.data;
    }
};

export default doctorService;
