import sosService from '../services/sosService.js';
import { successResponse,paginatedResponse } from '../utils/apiResponse.js';
export async function create(req,res,next){try{return successResponse(res,{statusCode:201,message:'SOS request received.',data:await sosService.create(req.body,req.user)});}catch(e){next(e);}}
export async function list(req,res,next){try{const r=await sosService.list(req.query);return paginatedResponse(res,{statusCode:200,message:'SOS requests fetched.',data:r.data,page:r.page,limit:r.limit,total:r.total});}catch(e){next(e);}}
export async function get(req,res,next){try{return successResponse(res,{message:'SOS request fetched.',data:await sosService.get(req.params.id)});}catch(e){next(e);}}
export async function updateStatus(req,res,next){try{return successResponse(res,{message:'SOS request status updated.',data:await sosService.updateStatus(req.params.id,req.body.status,req.user)});}catch(e){next(e);}}
export async function nearby(req,res,next){try{return successResponse(res,{message:'Nearby SOS requests fetched.',data:await sosService.nearby(req.query)});}catch(e){next(e);}}
