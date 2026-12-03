import { Router } from 'express';
import { getAmbulances, getNearbyAmbulances, getAmbulance, createAmbulance, updateAmbulance, updateVerification, deleteAmbulance } from '../controllers/ambulanceController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = Router();
router.get('/', getAmbulances);
router.get('/nearby', getNearbyAmbulances);
router.get('/:id', getAmbulance);
router.post('/', protect, authorize('admin', 'medical', 'government_authority'), createAmbulance);
router.put('/:id', protect, authorize('admin', 'medical', 'government_authority'), updateAmbulance);
router.patch('/:id', protect, authorize('admin', 'medical', 'government_authority'), updateAmbulance);
router.patch('/:id/verification', protect, authorize('admin', 'government_authority'), updateVerification);
router.delete('/:id', protect, authorize('admin'), deleteAmbulance);
export default router;
