import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useT } from '../../i18n';
import { useBookingStore } from '../../store/booking';
import { formatPhone, canonicalPhone, isValidPhone } from '../../lib/phone';
import { useToast } from '../../components/ui/Toast';
import { Spinner } from '../../components/ui/Spinner';

export function StepContact() {
  const { t } = useT();
  const { show } = useToast();
  const { doctor, serviceId, date, time, name, phone, gender, setContact, setConfirmed } = useBookingStore();

  const [localName, setLocalName] = useState(name);
  const [localPhone, setLocalPhone] = useState(phone || '+992 ');
  const [localGender, setLocalGender] = useState<'male' | 'female' | null>(gender);
  const [errors, setErrors] = useState<{ name?: string; phone?: string; gender?: string }>({});

  const mutation = useMutation({
    mutationFn: () =>
      api.post('/appointments', {
        doctorId: doctor!.id, serviceId: serviceId ?? null,
        clientName: localName.trim(),
        clientPhone: canonicalPhone(localPhone),
        clientGender: localGender,
        slotDate: date!, slotTime: time!,
      }),
    onSuccess: (res) => { setContact(localName, localPhone, localGender!); setConfirmed(res.data.id); },
    onError: (e: any) => {
      const msg = e?.response?.status === 409 ? t.slotTaken : t.bookingFailed;
      show(msg, 'error');
    },
  });

  function submit() {
    const errs: typeof errors = {};
    if (!localName.trim()) errs.name = t.errNameRequired;
    if (!isValidPhone(localPhone)) errs.phone = t.errPhoneFormat;
    if (!localGender) errs.gender = t.errGenderRequired;
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setErrors({});
    mutation.mutate();
  }

  return (
    <div className="space-y-5">
      <h2 className="font-bold text-ink text-base">{t.yourData}</h2>

      <div className="space-y-4">
        {/* Name */}
        <div>
          <label htmlFor="contact-name" className="label">{t.name}</label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
              </svg>
            </span>
            <input
              id="contact-name"
              type="text"
              className={`input pl-10 ${errors.name ? 'input-error' : ''}`}
              placeholder={t.namePlaceholder}
              value={localName}
              autoComplete="name"
              autoCapitalize="words"
              aria-describedby={errors.name ? 'err-name' : undefined}
              aria-invalid={!!errors.name}
              onChange={(e) => setLocalName(e.target.value)}
            />
          </div>
          {errors.name && <p id="err-name" className="field-error" role="alert">{errors.name}</p>}
        </div>

        {/* Phone */}
        <div>
          <label htmlFor="contact-phone" className="label">{t.phone}</label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.65 3.49 2 2 0 0 1 3.62 1.27h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.4a16 16 0 0 0 5.68 5.68l.97-.97a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>
              </svg>
            </span>
            <input
              id="contact-phone"
              type="tel"
              className={`input pl-10 ${errors.phone ? 'input-error' : ''}`}
              value={localPhone}
              autoComplete="tel"
              inputMode="tel"
              aria-describedby={errors.phone ? 'err-phone' : undefined}
              aria-invalid={!!errors.phone}
              onChange={(e) => setLocalPhone(formatPhone(e.target.value))}
            />
          </div>
          {errors.phone && <p id="err-phone" className="field-error" role="alert">{errors.phone}</p>}
        </div>

        {/* Gender */}
        <div>
          <p className="label">{t.gender}</p>
          <div className="flex gap-3 mt-1">
            <button
              type="button"
              onClick={() => setLocalGender('male')}
              className={`flex-1 rounded-xl border-2 py-3 font-semibold text-sm transition-all duration-200 active:scale-95 ${
                localGender === 'male'
                  ? 'border-primary bg-gradient-to-br from-primary to-teal-400 text-white shadow-md shadow-primary/30'
                  : 'border-gray-100 bg-white text-ink hover:border-primary hover:bg-primary-light'
              }`}
            >
              {t.genderMale}
            </button>
            <button
              type="button"
              onClick={() => setLocalGender('female')}
              className={`flex-1 rounded-xl border-2 py-3 font-semibold text-sm transition-all duration-200 active:scale-95 ${
                localGender === 'female'
                  ? 'border-primary bg-gradient-to-br from-primary to-teal-400 text-white shadow-md shadow-primary/30'
                  : 'border-gray-100 bg-white text-ink hover:border-primary hover:bg-primary-light'
              }`}
            >
              {t.genderFemale}
            </button>
          </div>
          {errors.gender && <p className="field-error" role="alert">{errors.gender}</p>}
        </div>
      </div>

      <button
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-teal-400 py-3.5 font-semibold text-white shadow-lg shadow-primary/25 transition-all duration-200 hover:shadow-xl hover:shadow-primary/30 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        onClick={submit}
        disabled={mutation.isPending}
      >
        {mutation.isPending ? <Spinner /> : (
          <>
            {t.confirm}
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m9 18 6-6-6-6"/>
            </svg>
          </>
        )}
      </button>
    </div>
  );
}
