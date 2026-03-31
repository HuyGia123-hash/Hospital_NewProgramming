import express from 'express';
import { 
    getAllDoctors, 
    getDoctorProfile, 
    updateDoctorProfile,
    getDoctorSchedule,
    getAppointmentById,
    searchMedicines,
    savePrescription,
    addMedicine,
    getPatientHistory,
    getVitalsByAppointment,
    completeAppointment
} from '../controllers/doctorController.js';

const router = express.Router();

router.get('/', getAllDoctors);
router.get('/profile/:email', getDoctorProfile);
router.put('/update-profile', updateDoctorProfile);
router.get('/schedule', getDoctorSchedule);
router.get('/appointment/:id', getAppointmentById);
router.get('/medicines/search', searchMedicines);
router.post('/prescription/save', savePrescription);
router.post('/medicines/add', addMedicine);
router.get('/patient-history', getPatientHistory);
router.get('/vitals/appointment/:appointmentId', getVitalsByAppointment);
router.put('/appointment/complete', completeAppointment);

export default router;
