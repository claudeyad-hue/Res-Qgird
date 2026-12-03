// Resource Service
// Implements business logic and boundary validation for resources.
import resourceRepository from '../repositories/resourceRepository.js';
import { validateCoordinates } from '../utils/geoUtils.js';
import { requireObjectPayload } from '../utils/requestValidation.js';

const RESOURCE_STATUSES = ['available', 'low', 'allocated', 'in-transit', 'depleted', 'unknown'];

class ResourceService {
  async getResources(query = {}) {
    return resourceRepository.findAll(query);
  }

  async getResourceById(id) {
    const resource = await resourceRepository.findById(id);
    if (!resource) {
      const err = new Error(`Resource with ID '${id}' not found.`);
      err.statusCode = 404;
      err.errorCode = 'RESOURCE_NOT_FOUND';
      throw err;
    }
    return resource;
  }

  async createResource(payload) {
    payload = requireObjectPayload(payload);
    if(!String(payload.name||'').trim()||String(payload.name).trim().length>120||!String(payload.type||'').trim()||String(payload.type).trim().length>100){const err=new Error('Resource name and type are required and must fit their field limits.');err.statusCode=400;err.errorCode='INVALID_RESOURCE_DETAILS';throw err;}
    const quantity = Number(payload.amount ?? payload.availableQuantity ?? payload.quantity);
    if (!Number.isFinite(quantity) || quantity < 0) {
      const err = new Error('A valid non-negative resource amount is required.');
      err.statusCode = 400;
      err.errorCode = 'INVALID_QUANTITY';
      throw err;
    }
    const totalQuantity = Number(payload.quantity ?? quantity);
    if (!Number.isFinite(totalQuantity) || totalQuantity < quantity) {
      const err = new Error('Available resource amount cannot exceed total quantity.');
      err.statusCode = 400;
      err.errorCode = 'INVALID_QUANTITY_RANGE';
      throw err;
    }
    if (payload.status !== undefined && !RESOURCE_STATUSES.includes(String(payload.status).toLowerCase())) {
      const err = new Error(`Resource status must be one of: ${RESOURCE_STATUSES.join(', ')}.`); err.statusCode = 400; err.errorCode = 'INVALID_STATUS'; throw err;
    }
    if ((payload.latitude === undefined) !== (payload.longitude === undefined)) {
      const err = new Error('Resource latitude and longitude must be supplied together.'); err.statusCode=400; err.errorCode='INCOMPLETE_COORDINATES'; throw err;
    }
    if (payload.latitude !== undefined && payload.longitude !== undefined) {
      const lat = parseFloat(payload.latitude);
      const lng = parseFloat(payload.longitude);
      const geoCheck = validateCoordinates({ latitude: lat, longitude: lng });
      if (!geoCheck.insideArea) {
        const err = new Error(geoCheck.error || 'Resource coordinates are outside the operational area (Ghaziabad).');
        err.statusCode = 400;
        err.errorCode = 'OUT_OF_OPERATIONAL_AREA';
        throw err;
      }
    }

    return resourceRepository.create({ ...payload, amount: quantity });
  }

  async updateResource(id, payload) {
    payload = requireObjectPayload(payload);
    const current = await this.getResourceById(id);

    const amount = payload.amount ?? payload.availableQuantity;
    if (amount !== undefined && (!Number.isFinite(Number(amount)) || Number(amount) < 0)) {
      const err = new Error('Resource amount must be a valid non-negative number.');
      err.statusCode = 400;
      err.errorCode = 'INVALID_QUANTITY';
      throw err;
    }

    // Legacy console clients call the available quantity `amount`.
    const updates = { ...payload };
    if (updates.amount !== undefined && updates.availableQuantity === undefined) {
      updates.availableQuantity = Number(updates.amount);
    }
    const available = Number(updates.availableQuantity ?? current.availableQuantity ?? current.amount);
    const total = Number(updates.quantity ?? current.quantity);
    if (!Number.isFinite(available) || !Number.isFinite(total) || available > total) {
      const err = new Error('Available quantity must be a non-negative number no greater than total quantity.'); err.statusCode = 400; err.errorCode = 'INVALID_QUANTITY_RANGE'; throw err;
    }
    if (updates.status !== undefined && !RESOURCE_STATUSES.includes(String(updates.status).toLowerCase())) {
      const err = new Error(`Resource status must be one of: ${RESOURCE_STATUSES.join(', ')}.`); err.statusCode = 400; err.errorCode = 'INVALID_STATUS'; throw err;
    }

    if (updates.latitude !== undefined || updates.longitude !== undefined) {
      const current=await this.getResourceById(id);
      if ((updates.latitude===undefined&&current.latitude==null)||(updates.longitude===undefined&&current.longitude==null)||(updates.latitude==null)||(updates.longitude==null)) { const err=new Error('Both valid resource coordinates are required to update a mapped location.');err.statusCode=400;err.errorCode='INVALID_COORDINATES';throw err; }
      const lat = Number(updates.latitude ?? current.latitude);
      const lng = Number(updates.longitude ?? current.longitude);
      const geoCheck = validateCoordinates({ latitude: lat, longitude: lng });
      if (!geoCheck.insideArea) {
        const err = new Error(geoCheck.error || 'Updated coordinates are outside the operational area (Ghaziabad).');
        err.statusCode = 400;
        err.errorCode = 'OUT_OF_OPERATIONAL_AREA';
        throw err;
      }
    }

    if (amount !== undefined) updates.amount = Number(amount);
    return resourceRepository.update(id, updates);
  }

  async updateResourceStatus(id, status) {
    if (!status) {
      const err = new Error('Status field is required.');
      err.statusCode = 400;
      err.errorCode = 'MISSING_STATUS';
      throw err;
    }
    return this.updateResource(id, { status });
  }

  async allocateResource(id, payload, user) {
    payload = requireObjectPayload(payload);
    const amount = Number(payload.amount);
    const destination = String(payload.destination || '').trim();
    const priority = String(payload.priority || 'medium').toLowerCase();
    if (!Number.isFinite(amount) || amount <= 0) {
      const error = new Error('Allocation quantity must be a positive number.');
      error.statusCode = 400;
      error.errorCode = 'INVALID_ALLOCATION_AMOUNT';
      throw error;
    }
    if (!destination || destination.length > 200) {
      const error = new Error('Allocation destination is required and must be 200 characters or fewer.');
      error.statusCode = 400;
      error.errorCode = 'INVALID_ALLOCATION_DESTINATION';
      throw error;
    }
    if (!['critical', 'high', 'medium', 'low'].includes(priority)) {
      const error = new Error('Priority must be critical, high, medium or low.');
      error.statusCode = 400;
      error.errorCode = 'INVALID_ALLOCATION_PRIORITY';
      throw error;
    }
    const allocation = {
      amount,
      destination,
      priority,
      allocatedById: user?.id || null,
    };
    const result = await resourceRepository.allocate(id, allocation);
    if (!result) {
      const error = new Error(`Resource with ID '${id}' was not found.`);
      error.statusCode = 404;
      error.errorCode = 'RESOURCE_NOT_FOUND';
      throw error;
    }
    if (result.insufficient) {
      const error = new Error(`Only ${result.resource.amount ?? result.resource.availableQuantity} units are currently available.`);
      error.statusCode = 409;
      error.errorCode = 'INSUFFICIENT_RESOURCE_QUANTITY';
      throw error;
    }
    return result;
  }

  async deleteResource(id) {
    await this.getResourceById(id);
    const deleted = await resourceRepository.delete(id);
    if (!deleted) {
      const err = new Error(`Could not delete resource '${id}'.`);
      err.statusCode = 500;
      throw err;
    }
    return { id, message: `Resource '${id}' deleted successfully.` };
  }
}

export const resourceService = new ResourceService();
export default resourceService;
