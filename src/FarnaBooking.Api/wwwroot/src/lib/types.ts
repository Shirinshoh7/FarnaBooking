export interface ServiceLite {
  id: number; nameRu: string; nameTj: string; nameEn: string; durationMinutes: number;
  targetGender: 'male' | 'female' | null; categoryIds: number[];
}
export interface PublicDoctor {
  id: number; fullName: string; specialty: string; photoUrl: string | null;
  bioRu: string | null; bioTj: string | null; bioEn: string | null; services: ServiceLite[];
}
export interface Symptom {
  key: string; labelRu: string; labelTj: string; labelEn: string; specialty: string;
}
export interface ServiceCategory {
  id: number; nameRu: string; nameTj: string; nameEn: string;
  type: 'problem' | 'service';
}
export interface AdminServiceCategory extends ServiceCategory {
  isActive: boolean; order: number; createdAt: string;
  _count?: { problems: number; services: number };
}
export interface Problem {
  id: number; labelRu: string; labelTj: string; labelEn: string;
  targetGender: 'male' | 'female' | null; categoryId: number | null; doctorIds: number[];
}
export interface AdminProblem extends Problem {
  isActive: boolean; order: number;
}
export type SlotStatus = 'FREE' | 'BOOKED' | 'BLOCKED';
export interface Slot { time: string; status: SlotStatus; blockedId?: number; }
export interface Appointment {
  id: number; doctorId: number; clientName: string; clientPhone: string;
  serviceId: number | null; slotDate: string; slotTime: string;
  status: 'active' | 'cancelled' | 'completed'; createdBy: string; createdAt: string;
  doctor?: { id: number; fullName: string; specialty: string };
  service?: { id: number; nameRu: string } | null;
}
export interface AdminDoctor {
  id: number; fullName: string; specialty: string; photoUrl: string | null;
  phone: string | null; bioRu: string | null; bioTj: string | null; bioEn: string | null;
  isActive: boolean; workingHours: Record<string, { open: string; close: string } | null>;
  serviceIds: number[];
}
export interface AdminService {
  id: number; nameRu: string; nameTj: string; nameEn: string;
  durationMinutes: number; targetGender: 'male' | 'female' | null;
  isActive: boolean; categoryIds: number[]; doctorIds: number[];
}
export interface StaffUser {
  id: number; role: 'consultant' | 'doctor'; fullName: string;
  phone: string | null; login: string; doctorId: number | null; createdAt: string;
}
export interface SmsSetting { id: number; smsType: string; isEnabled: boolean; templateText: string; }
export interface SmsLogRow {
  id: number; recipientPhone: string; messageText: string;
  smsType: string; status: string; sentAt: string;
  sentByUserId?: number | null; sentByName?: string | null;
}
