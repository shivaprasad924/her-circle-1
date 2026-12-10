import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Search,
  ShieldCheck,
  Stethoscope,
  Video,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { DOCTOR_DIRECTORY } from '../data/catalog.ts';
import { getTodayDateStr, type DoctorProfile, type DoctorSpecialization } from '../types.ts';

interface DoctorCareModuleProps {
  initialSpecialization?: string;
}

const SPECIALIZATIONS: Array<'All' | DoctorSpecialization> = [
  'All',
  'Gynaecologist',
  'General Physician',
  'Dermatologist',
  'Endocrinologist',
];

export function DoctorCareModule({ initialSpecialization }: DoctorCareModuleProps) {
  const { profile, appointments, bookAppointment, cancelAppointment } = useAuth();

  const [specFilter, setSpecFilter] = useState<'All' | DoctorSpecialization>(
    SPECIALIZATIONS.includes(initialSpecialization as DoctorSpecialization)
      ? (initialSpecialization as DoctorSpecialization)
      : 'All'
  );
  const [genderFilter, setGenderFilter] = useState<'All' | 'Female' | 'Male'>('All');
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<'doctors' | 'appointments'>('doctors');

  // Booking Modal State
  const [bookingDoctor, setBookingDoctor] = useState<DoctorProfile | null>(null);
  const [consultType, setConsultType] = useState<
    'Video Consultation (Demo)' | 'In-Clinic Visit (Demo)'
  >('Video Consultation (Demo)');
  const [apptDate, setApptDate] = useState(getTodayDateStr());
  const [timeSlot, setTimeSlot] = useState('');
  const [shareSummary, setShareSummary] = useState(Boolean(profile?.doctorSummaryConsent));
  const [notes, setNotes] = useState('');
  const [bookingBusy, setBookingBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [activeDemoVideoId, setActiveDemoVideoId] = useState<string | null>(null);

  const filteredDoctors = useMemo(() => {
    return DOCTOR_DIRECTORY.filter((doc) => {
      if (specFilter !== 'All' && doc.specialization !== specFilter) return false;
      if (genderFilter !== 'All' && doc.gender !== genderFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          doc.name.toLowerCase().includes(q) ||
          doc.specialization.toLowerCase().includes(q) ||
          doc.bio.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [specFilter, genderFilter, search]);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingDoctor) return;
    const chosenSlot = timeSlot || bookingDoctor.slots[0];
    setBookingBusy(true);
    try {
      await bookAppointment({
        doctorId: bookingDoctor.id,
        doctorName: bookingDoctor.name,
        specialization: bookingDoctor.specialization,
        consultationType: consultType,
        appointmentDate: apptDate,
        timeSlot: chosenSlot,
        fee: bookingDoctor.fee,
        status: 'upcoming',
        sharedSummaryConsent: shareSummary,
        notes: notes.trim(),
      });
      setBookingDoctor(null);
      setNotes('');
      setTab('appointments');
      setNotice(
        `Demo appointment booked with ${bookingDoctor.name} for ${apptDate} at ${chosenSlot}.`
      );
    } finally {
      setBookingBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#5E7C68] mb-1">Qualified Medical Care</p>
          <h1 className="font-display text-3xl font-semibold text-[#2A1829]">
            Doctor Consultation
          </h1>
          <p className="text-sm text-[#5E4B5C] mt-1 max-w-2xl">
            Connect with Gynaecologists, General Physicians, Dermatologists, and Endocrinologists.
            Consultation fees apply separately from Basic or Premium plans.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F5EDF2] rounded-xl self-start">
          <button
            type="button"
            onClick={() => setTab('doctors')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium ${
              tab === 'doctors' ? 'bg-white text-[#4A1D42] shadow-xs' : 'text-[#5E4B5C]'
            }`}
          >
            Find Specialists
          </button>
          <button
            type="button"
            onClick={() => setTab('appointments')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium tabular-nums ${
              tab === 'appointments' ? 'bg-white text-[#4A1D42] shadow-xs' : 'text-[#5E4B5C]'
            }`}
          >
            My Appointments ({appointments.length})
          </button>
        </div>
      </div>

      {/* Explicit Demo Integration Notice */}
      <div className="bg-[#FAF5FC] border border-[#E4D8EE] rounded-2xl p-4 flex items-start gap-3 text-xs text-[#4A1D42]">
        <Stethoscope className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          <strong>Clinical Boundary & Demo Booking Notice:</strong> Professional diagnosis and
          prescriptions belong solely to qualified clinicians. External hospital scheduling & live
          telehealth video links are simulated as <strong>Demo Functionality</strong> in this MVP.
        </span>
      </div>

      {notice && (
        <div className="p-4 rounded-2xl bg-[#EBF2ED] border border-[#C6DBC9] text-sm text-[#2B5937] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {tab === 'doctors' ? (
        <>
          {/* Filters */}
          <div className="bg-white border border-[#EADCE4] rounded-2xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#7D687A] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search doctor name, PCOS, acne, thyroid..."
                  className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#DFCED8] text-sm"
                />
              </div>

              <div className="flex items-center gap-1 p-1 bg-[#F5EDF2] rounded-xl">
                {(['All', 'Female', 'Male'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGenderFilter(g)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                      genderFilter === g ? 'bg-white text-[#4A1D42] shadow-xs' : 'text-[#5E4B5C]'
                    }`}
                  >
                    {g === 'All' ? 'Any Doctor' : `${g} Doctor`}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {SPECIALIZATIONS.map((spec) => (
                <button
                  key={spec}
                  type="button"
                  onClick={() => setSpecFilter(spec)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                    specFilter === spec
                      ? 'bg-[#4A1D42] text-white'
                      : 'bg-[#F8F3F6] text-[#5E4B5C] hover:bg-[#EFE4EB]'
                  }`}
                >
                  {spec}
                </button>
              ))}
            </div>
          </div>

          {/* Doctor Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredDoctors.map((doc) => (
              <div
                key={doc.id}
                className="bg-white border border-[#EADCE4] rounded-2xl p-6 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  {doc.imageUrl ? (
                    <img
                      src={doc.imageUrl}
                      alt={doc.name}
                      referrerPolicy="no-referrer"
                      className="w-20 h-20 rounded-2xl object-cover border border-[#EADCE4] shrink-0"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-2xl bg-[#F3EBF1] border border-[#E4D3DE] flex items-center justify-center font-display text-xl font-semibold text-[#4A1D42] shrink-0">
                      {doc.name
                        .split(' ')
                        .slice(1, 3)
                        .map((n) => n[0])
                        .join('')}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-[#5E7C68]">
                      {doc.specialization} · {doc.gender} Doctor
                    </p>
                    <h3 className="font-display text-lg font-semibold text-[#2A1829] mt-0.5">
                      {doc.name}
                    </h3>
                    <p className="text-xs text-[#5E4B5C]">
                      {doc.qualifications} · {doc.experienceYears} yrs experience
                    </p>
                    <p className="text-xs text-[#7D687A] mt-1">
                      Languages: {doc.languages.join(', ')}
                    </p>
                  </div>
                </div>

                <p className="text-xs text-[#5E4B5C] leading-relaxed">{doc.bio}</p>

                <div className="pt-3 border-t border-[#F3EAF0] flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-[#5E4B5C] space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#4A1D42]" />
                      <span>{doc.availableTimings}</span>
                    </div>
                    <p className="font-medium text-[#2A1829] tabular-nums">
                      Next slot: {doc.nextAvailable} · Fee: ₹{doc.fee}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setBookingDoctor(doc);
                      setTimeSlot(doc.slots[0]);
                      setShareSummary(Boolean(profile?.doctorSummaryConsent));
                    }}
                    className="px-4 py-2 rounded-xl bg-[#4A1D42] text-white text-xs font-medium hover:bg-[#381432] transition-colors"
                  >
                    Book Consultation
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="bg-white border border-[#EADCE4] rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#2A1829]">
            Appointment History & Online Room (Demo)
          </h2>
          {appointments.length === 0 ? (
            <p className="text-sm text-[#7D687A] py-8 text-center">
              No appointments booked yet. Browse specialists to schedule a consultation.
            </p>
          ) : (
            <div className="space-y-4">
              {appointments.map((appt) => (
                <div
                  key={appt.id}
                  className="p-5 rounded-2xl border border-[#EADCE4] bg-[#FDFBFC] space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-[#5E7C68]">
                        {appt.specialization} · {appt.consultationType}
                      </p>
                      <h3 className="font-display text-lg font-semibold text-[#2A1829]">
                        {appt.doctorName}
                      </h3>
                      <p className="text-xs text-[#5E4B5C] tabular-nums mt-0.5">
                        {appt.appointmentDate} at {appt.timeSlot} · Fee: ₹{appt.fee}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-semibold capitalize ${
                        appt.status === 'upcoming'
                          ? 'text-[#5E7C68]'
                          : appt.status === 'cancelled'
                            ? 'text-[#8C2B2B]'
                            : 'text-[#5E4B5C]'
                      }`}
                    >
                      {appt.status}
                    </span>
                  </div>

                  {appt.notes && <p className="text-xs text-[#5E4B5C]">Notes: {appt.notes}</p>}

                  {appt.status === 'upcoming' && (
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveDemoVideoId((prev) => (prev === appt.id ? null : appt.id))
                        }
                        className="px-3.5 py-2 rounded-xl bg-[#4A1D42] text-white text-xs font-medium inline-flex items-center gap-1.5"
                      >
                        <Video className="w-3.5 h-3.5" />
                        {activeDemoVideoId === appt.id
                          ? 'Close Video Preview'
                          : 'Join Video Room (Demo)'}
                      </button>
                      <button
                        type="button"
                        onClick={() => cancelAppointment(appt.id)}
                        className="px-3.5 py-2 rounded-xl border border-[#DFCED8] text-xs font-medium text-[#8C2B2B] hover:bg-[#FDF2F2]"
                      >
                        Cancel Appointment
                      </button>
                    </div>
                  )}

                  {activeDemoVideoId === appt.id && (
                    <div className="p-4 rounded-xl bg-[#2A1829] text-white text-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">
                          Encrypted Telehealth Room (Demo Simulation)
                        </span>
                        <span>Waiting for {appt.doctorName}</span>
                      </div>
                      <p className="text-[#EADCE4]">
                        In production, this connects to a HIPAA/telehealth WebRTC provider. Health
                        summary sharing is currently{' '}
                        <strong>{appt.sharedSummaryConsent ? 'Enabled' : 'Disabled'}</strong>.
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Booking Modal */}
      {bookingDoctor && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleBook}
            className="bg-white rounded-2xl max-w-md w-full p-6 border border-[#EADCE4] space-y-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-[#5E7C68]">{bookingDoctor.specialization}</p>
                <h3 className="font-display text-xl font-semibold text-[#2A1829]">
                  Book with {bookingDoctor.name}
                </h3>
                <p className="text-xs text-[#5E4B5C] tabular-nums">
                  Consultation Fee: ₹{bookingDoctor.fee} (Demo Booking)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBookingDoctor(null)}
                className="p-1 text-[#5E4B5C]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A1D42] mb-1">
                Consultation Type
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['Video Consultation (Demo)', 'In-Clinic Visit (Demo)'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setConsultType(t)}
                    className={`py-2 px-2.5 rounded-xl text-xs font-medium border ${
                      consultType === t
                        ? 'bg-[#4A1D42] text-white border-[#4A1D42]'
                        : 'bg-[#FAF7F9] text-[#2A1829] border-[#EADCE4]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A1D42] mb-1">Date</label>
                <input
                  type="date"
                  value={apptDate}
                  min={getTodayDateStr()}
                  onChange={(e) => setApptDate(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-[#DFCED8] text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A1D42] mb-1">Time Slot</label>
                <select
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#DFCED8] text-xs bg-white tabular-nums"
                >
                  {bookingDoctor.slots.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F4F0FA] border border-[#DDD4EE] text-xs text-[#2A1829] cursor-pointer">
              <input
                type="checkbox"
                checked={shareSummary}
                onChange={(e) => setShareSummary(e.target.checked)}
                className="mt-0.5 accent-[#4A1D42]"
              />
              <span>
                <ShieldCheck className="w-3.5 h-3.5 inline mr-1 text-[#4A1D42]" />
                Share my cycle & symptom summary with this doctor for this appointment.
              </span>
            </label>

            <div>
              <label className="block text-xs font-medium text-[#4A1D42] mb-1">
                Reason / Questions for Doctor
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Briefly describe what you'd like to discuss..."
                className="w-full px-3 py-2 rounded-xl border border-[#DFCED8] text-xs resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={bookingBusy}
              className="w-full py-2.5 rounded-xl bg-[#4A1D42] text-white text-sm font-medium hover:bg-[#381432] disabled:opacity-50 inline-flex items-center justify-center gap-2"
            >
              <Calendar className="w-4 h-4" />
              {bookingBusy ? 'Confirming...' : 'Confirm Demo Appointment'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
