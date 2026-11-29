import bcrypt from 'bcryptjs';
import { query } from '../config/database.js';
import { generateToken } from '../utils/generateToken.js';

const publicUser=(u)=>({id:u.id,name:u.name,email:u.email,role:u.role,phone:u.phone,organization:u.organization,isActive:u.is_active,createdAt:u.created_at});
function httpError(status,code,message){const e=new Error(message);e.statusCode=status;e.errorCode=code;return e;}
class AuthService{
async registerUser({name,email,password,phone='',organization='Disaster Management Authority'}){
const normalizedEmail=String(email||'').trim().toLowerCase();
if(!String(name||'').trim()||String(name).trim().length>100||!/^\S+@\S+\.\S+$/.test(normalizedEmail)||typeof password!=='string'||password.length<10||password.length>200)throw httpError(400,'INVALID_REGISTRATION','A name, valid email address, and password of 10 to 200 characters are required.');
const hash=await bcrypt.hash(password,12);let r;
try{r=await query('INSERT INTO users(name,email,password_hash,role,phone,organization) VALUES($1,$2,$3,$4,$5,$6) RETURNING *',[name.trim(),normalizedEmail,hash,'viewer',String(phone||'').slice(0,50),String(organization||'Disaster Management Authority').slice(0,200)]);}catch(e){if(e.code==='23505')throw httpError(409,'USER_EXISTS','An account with this email address already exists.');throw e;}
const u=publicUser(r.rows[0]);return {user:u,token:generateToken({id:u.id,role:u.role})};
}
async loginUser({email,password}){if(!email||!password)throw httpError(400,'INVALID_CREDENTIALS','Please provide both email and password.');const r=await query('SELECT * FROM users WHERE email=$1',[String(email).trim().toLowerCase()]);const u=r.rows[0];if(!u||!await bcrypt.compare(password,u.password_hash))throw httpError(401,'INVALID_CREDENTIALS','Invalid email or password.');if(!u.is_active)throw httpError(401,'ACCOUNT_DEACTIVATED','Your account is deactivated. Contact an administrator.');const user=publicUser(u);return {user,token:generateToken({id:user.id,role:user.role})};}
async getCurrentUser(id){const r=await query('SELECT * FROM users WHERE id::text=$1',[String(id)]);if(!r.rows[0])throw httpError(404,'USER_NOT_FOUND','User not found.');const user=publicUser(r.rows[0]);const a=await query('SELECT h.hospital_code FROM user_hospital_assignments uha JOIN hospitals h ON h.id=uha.hospital_id WHERE uha.user_id=$1',[user.id]);user.hospitalIds=a.rows.map(x=>x.hospital_code);return user;}
async assignHospitalFacilities(userId,hospitalIds){const u=await this.getCurrentUser(userId);if(!u)throw httpError(404,'USER_NOT_FOUND','User account was not found.');const ids=[];for(const code of hospitalIds){const r=await query('SELECT id FROM hospitals WHERE hospital_code=$1 OR id::text=$1',[code]);if(!r.rows[0])throw httpError(404,'HOSPITAL_NOT_FOUND',`Hospital '${code}' was not found.`);ids.push(r.rows[0].id);}await query('DELETE FROM user_hospital_assignments WHERE user_id=$1',[userId]);for(const id of ids)await query('INSERT INTO user_hospital_assignments(user_id,hospital_id) VALUES($1,$2) ON CONFLICT DO NOTHING',[userId,id]);if(u.role!=='admin')await query('UPDATE users SET role=$1,updated_at=now() WHERE id=$2',[ids.length?'hospital_admin':'viewer',userId]);return this.getCurrentUser(userId);}
}
export const authService=new AuthService();export default authService;
