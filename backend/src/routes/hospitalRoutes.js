import { Router } from 'express';
import {
  getHospitals,
  getNearestHospital,
  getNearbyHospitals,
  getHospitalById,
  createHospital,
  updateHospital,
  updateHospitalStatus,
  updateHospitalAvailability,
  deleteHospital,
} from '../controllers/hospitalController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';
import env from '../config/env.js';

const router = Router();

function requireHospitalAuth(req, res, next) {
  if (process.env.REQUIRE_AUTH_FOR_HOSPITALS === 'true' || env.isProduction) {
    return protect(req, res, () => {
      authorize('admin', 'medical', 'government_authority')(req, res, next);
    });
  }

  if (req.headers.authorization) {
    return protect(req, res, () => {
      authorize('admin', 'medical', 'government_authority')(req, res, next);
    });
  }

  next();
}

router.get('/', getHospitals);
router.get('/nearby', getNearbyHospitals);
router.get('/nearest', getNearestHospital); // Phase G: Nearest eligible hospital
router.get('/:id', getHospitalById);
router.patch('/:id/availability', protect, authorize('admin', 'hospital_admin', 'medical', 'government_authority'), updateHospitalAvailability);
router.post('/', requireHospitalAuth, createHospital);
router.put('/:id', requireHospitalAuth, updateHospital);
router.patch('/:id/status', protect, authorize('hospital_admin'), updateHospitalStatus);
router.patch('/:id', requireHospitalAuth, updateHospital);
router.delete('/:id', protect, authorize('admin'), deleteHospital);

export default router;
