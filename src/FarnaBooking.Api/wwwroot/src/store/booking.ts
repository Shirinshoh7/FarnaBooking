import { create } from 'zustand';
import type { PublicDoctor, Symptom, Problem, ServiceLite, ServiceCategory } from '../lib/types';

type Flow = 'choose' | 'gender' | 'a_doctor' | 'b_category' | 'b_symptom' | 'c_category' | 'c_service' | 'service' | 'date' | 'time' | 'contact' | 'success';

interface BookingState {
  step: Flow;
  pendingFlow: 'b_symptom' | 'c_service' | null;
  symptom: Symptom | null;
  problem: Problem | null;
  category: ServiceCategory | null;
  serviceFilter: ServiceLite | null;
  doctor: PublicDoctor | null;
  serviceId: number | null;
  date: string | null;
  time: string | null;
  name: string;
  phone: string;
  gender: 'male' | 'female' | null;
  confirmedId: number | null;

  setStep: (s: Flow) => void;
  goBack: () => void;
  startFlow: (f: 'a_doctor' | 'b_symptom' | 'c_service') => void;
  setGender: (g: 'male' | 'female') => void;
  setPendingFlow: (f: 'b_symptom' | 'c_service') => void;
  setSymptom: (s: Symptom) => void;
  setProblem: (p: Problem) => void;
  setCategory: (c: ServiceCategory) => void;
  setServiceFilter: (s: ServiceLite | null) => void;
  setDoctor: (d: PublicDoctor) => void;
  setService: (id: number) => void;
  setDate: (d: string) => void;
  setTime: (t: string) => void;
  setContact: (name: string, phone: string, gender: 'male' | 'female') => void;
  setConfirmed: (id: number) => void;
  reset: () => void;
}

const INIT = {
  step: 'choose' as Flow,
  pendingFlow: null,
  symptom: null, problem: null, category: null, serviceFilter: null,
  doctor: null, serviceId: null,
  date: null, time: null, name: '', phone: '', gender: null, confirmedId: null,
};

export const useBookingStore = create<BookingState>()((set, get) => ({
  ...INIT,
  setStep: (step) => set({ step }),
  startFlow: (flow) => {
    const clear = { symptom: null, problem: null, category: null, serviceFilter: null, doctor: null, serviceId: null, date: null, time: null, gender: null };
    if (flow === 'a_doctor') set({ ...clear, step: 'a_doctor', pendingFlow: null });
    else set({ ...clear, pendingFlow: flow, step: 'gender' });
  },
  goBack: () => {
    const { step, serviceFilter, problem, symptom, doctor, category } = get();
    const prev: Record<string, Flow> = {
      gender:     'choose',
      a_doctor:   'choose',
      b_category: 'gender',
      c_category: 'gender',
      service:    'a_doctor',
      time:       'date',
      contact:    'time',
    };
    if (step === 'date') {
      const skipService = !!serviceFilter || (!!doctor && doctor.services.length <= 1);
      set({ step: skipService ? 'a_doctor' : 'service' });
    } else if (step === 'a_doctor') {
      if (serviceFilter) set({ step: 'c_service' });
      else if (problem || symptom) set({ step: 'b_symptom' });
      else set({ step: 'choose' });
    } else if (step === 'b_symptom') {
      set({ step: category ? 'b_category' : 'gender' });
    } else if (step === 'c_service') {
      set({ step: category ? 'c_category' : 'gender' });
    } else if (prev[step]) {
      set({ step: prev[step] });
    }
  },
  setGender: (gender) => {
    const pending = get().pendingFlow;
    let next: Flow = pending ?? 'choose';
    if (pending === 'b_symptom') next = 'b_category';
    else if (pending === 'c_service') next = 'c_category';
    set({ gender, step: next, pendingFlow: null });
  },
  setPendingFlow: (pendingFlow) => set({ pendingFlow, step: 'gender' }),
  setSymptom: (symptom) => set({ symptom }),
  setProblem: (problem) => set({ problem }),
  setCategory: (category) => {
    const { step } = get();
    if (step === 'c_category') {
      set({ category, serviceFilter: null, step: 'c_service' });
    } else {
      set({ category, problem: null, step: 'b_symptom' });
    }
  },
  setServiceFilter: (serviceFilter) => set({ serviceFilter }),
  setDoctor: (doctor) => set({ doctor, serviceId: null, date: null, time: null }),
  setService: (serviceId) => set({ serviceId, date: null, time: null }),
  setDate: (date) => set({ date, time: null }),
  setTime: (time) => set({ time }),
  setContact: (name, phone, gender) => set({ name, phone, gender }),
  setConfirmed: (confirmedId) => set({ confirmedId, step: 'success' }),
  reset: () => set(INIT),
}));
