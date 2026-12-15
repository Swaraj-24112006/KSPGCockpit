import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { Banner, Button, CameraModal, Card, Checkbox, Field, Input, Select, Textarea } from '../../../../ui';
import { accidentPresets } from '../../../../lib/safetyPresets';
import { AccidentReport } from '../../types';
import AccidentDoctorClinicalSection from './AccidentDoctorClinicalSection';
import SafetyPhotoCaptureGrid from './SafetyPhotoCaptureGrid';

interface AccidentDoctorFormProps {
  onAddAccident: (acc: Partial<AccidentReport>) => Promise<void>;
  onCancel: () => void;
  onSuccess?: () => void;
}

export default function AccidentDoctorForm({ onAddAccident, onCancel, onSuccess }: AccidentDoctorFormProps) {
  const [division, setDivision] = useState('Pierburg');
  const [department, setDepartment] = useState('Pierburg (Module line 1)');
  const [accidentDate, setAccidentDate] = useState(new Date().toISOString().split('T')[0]);
  const [accidentTime, setAccidentTime] = useState('20:40');
  const [accidentRepDate, setAccidentRepDate] = useState(new Date().toISOString().split('T')[0]);
  const [leadingActivity, setLeadingActivity] = useState<string[]>(['M/c. Operation']);
  const [otherActivity] = useState('');
  const [exactSite, setExactSite] = useState('PIERBURG - MODULE LINE 1');
  const [briefDescription, setBriefDescription] = useState('CUT INJURY ON LEFT HAND THUMB');
  const [immediateActions, setImmediateActions] = useState('Send to 1st aid in company dispensary');

  const [injuredName, setInjuredName] = useState('PRINCE YADAV');
  const [ticketNo, setTicketNo] = useState('TS262');
  const [ageYrs, setAgeYrs] = useState('24/M');
  const [shift, setShift] = useState<'1st' | '2nd' | '3rd' | 'General'>('2nd');
  const [agency, setAgency] = useState('Cut injury on left hand thumb');
  const [dutyStartTime, setDutyStartTime] = useState('16:00');
  const [witnessName1, setWitnessName1] = useState('Vishwajit Patil');
  const [witnessName2, setWitnessName2] = useState('Mr. Nitesh Patil');
  const [managerName, setManagerName] = useState('Gunaji Parab');

  const [bodyPartInjured, setBodyPartInjured] = useState('LEFT HAND THUMB');
  const [natureOfInjury, setNatureOfInjury] = useState('CUT INJURY');
  const [treatmentGiven, setTreatmentGiven] = useState('CLEANING & DRESSING');
  const [injuredSentHospital, setInjuredSentHospital] = useState('N/A (Treated at Plant OHC)');
  const [resumedDutyDate, setResumedDutyDate] = useState('JOINED AFTER OPD, SAME SHIFT');
  const [mandaysLost, setMandaysLost] = useState<number>(0);
  const [medicalOfficerName, setMedicalOfficerName] = useState('Dr. Arjun Choudhary');

  const [photoBefore, setPhotoBefore] = useState(accidentPresets.genericBefore);
  const [photoAfter, setPhotoAfter] = useState(accidentPresets.genericAfter);
  const [cameraTarget, setCameraTarget] = useState<'before' | 'after' | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>, target: 'before' | 'after') => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        if (target === 'before') setPhotoBefore(reader.result);
        else setPhotoAfter(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleActivity = (activity: string) => {
    setLeadingActivity((prev) => (prev.includes(activity) ? prev.filter((a) => a !== activity) : [...prev, activity]));
  };

  const loadPreset = (type: 'thumb' | 'ankle') => {
    if (type === 'thumb') {
      setPhotoBefore(accidentPresets.thumbCutBefore);
      setPhotoAfter(accidentPresets.thumbCutAfter);
      setDivision('Pierburg');
      setDepartment('Pierburg (Module line 1)');
      setAccidentDate('2025-01-11');
      setAccidentTime('20:40');
      setAccidentRepDate('2025-01-11');
      setLeadingActivity(['M/c. Operation']);
      setExactSite('PIERBURG - MODULE LINE 1');
      setBriefDescription('CUT INJURY ON LEFT HAND THUMB. While deburring aluminum casing, sharp edge slipped into glove thumb seam.');
      setImmediateActions('Send to 1st aid in company dispensary. Replaced deburring tool.');
      setInjuredName('PRINCE YADAV');
      setTicketNo('TS262');
      setAgeYrs('24/M');
      setShift('2nd');
      setAgency('Cut injury on left hand thumb');
      setDutyStartTime('16:00');
      setWitnessName1('Vishwajit Patil');
      setWitnessName2('Mr. Nitesh Patil');
      setManagerName('Gunaji Parab');
      setBodyPartInjured('LEFT HAND THUMB');
      setNatureOfInjury('CUT INJURY');
      setTreatmentGiven('CLEANING & DRESSING');
      setInjuredSentHospital('N/A (Treated at Plant OHC)');
      setResumedDutyDate('JOINED AFTER OPD, SAME SHIFT');
      setMandaysLost(0);
      setMedicalOfficerName('Dr. Arjun Choudhary');
    } else {
      setPhotoBefore(accidentPresets.ankleSprainBefore);
      setPhotoAfter(accidentPresets.ankleSprainAfter);
      setDivision('Pierburg');
      setDepartment('Machining Cell 3');
      setAccidentDate('2025-02-14');
      setAccidentTime('14:20');
      setAccidentRepDate('2025-02-14');
      setLeadingActivity(['Matl. Handling']);
      setExactSite('MACHINING CELL 3 GANGWAY');
      setBriefDescription('Right ankle twisted when walking across puddle of hydraulic coolant during tote box transfer.');
      setImmediateActions('First aid applied. Cold ice pack compression administered. Absorbent granules spread on coolant spill.');
      setInjuredName('RAJESH KADAM');
      setTicketNo('MK104');
      setAgeYrs('32/M');
      setShift('1st');
      setAgency('Slip and ankle twist on oily surface');
      setDutyStartTime('07:00');
      setWitnessName1('Suresh More');
      setWitnessName2('Pramod Shinde');
      setManagerName('Amey Kanjale');
      setBodyPartInjured('RIGHT ANKLE');
      setNatureOfInjury('SOFT TISSUE SPRAIN');
      setTreatmentGiven('ICE COMPRESSION, ANALGESIC OINTMENT, CREPE BANDAGE');
      setInjuredSentHospital('City Ortho Clinic (X-Ray cleared)');
      setResumedDutyDate('2025-02-16');
      setMandaysLost(1);
      setMedicalOfficerName('Dr. Meena Rao');
    }
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!injuredName.trim()) {
      setError('Enter the name of the injured person before submitting.');
      return;
    }
    if (!medicalOfficerName.trim()) {
      setError('Enter the Medical Officer / Doctor name before submitting.');
      return;
    }
    if (!natureOfInjury.trim() || !bodyPartInjured.trim()) {
      setError('Fill both Body part injured and Nature of injury.');
      return;
    }

    const isBeforePhotoMissing = !photoBefore || photoBefore === accidentPresets.genericBefore;
    const isAfterPhotoMissing = !photoAfter || photoAfter === accidentPresets.genericAfter;

    if (isBeforePhotoMissing && isAfterPhotoMissing) {
      setError('Attach both before (injury/site) and after (medical treatment) photos, or load a preset.');
      return;
    }
    if (isBeforePhotoMissing) {
      setError('Attach the before photo documenting the injury or site.');
      return;
    }
    if (isAfterPhotoMissing) {
      setError('Attach the after / medical treatment photo.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const shiftMapped: 'FIRST SHIFT' | 'SECOND SHIFT' | 'THIRD SHIFT' | 'GENERAL SHIFT' =
      shift === '1st' ? 'FIRST SHIFT' : shift === '2nd' ? 'SECOND SHIFT' : shift === '3rd' ? 'THIRD SHIFT' : 'GENERAL SHIFT';

    try {
      await onAddAccident({
        division,
        department,
        accidentDate,
        accidentTime,
        accidentRepDate,
        leadingActivity,
        leadingActivityOther: otherActivity,
        briefDescription,
        immediateCorrectiveActions: immediateActions,
        nameOfInjured: injuredName,
        ticketNo,
        divDepartment: department,
        ageGender: ageYrs,
        shift: shiftMapped,
        agency,
        exactSite,
        dutyStartTime,
        witnesses: [
          { name: witnessName1, address: 'Talegaon', ticketNo: '696', sign: 'Yes' },
          { name: witnessName2, address: 'Kanhe', ticketNo: '6330', sign: 'Yes' },
        ],
        managerName,
        plantHeadName: 'Plant Head (Pune)',
        bodyPartInjured,
        natureOfInjury,
        treatmentGivenOHC: treatmentGiven,
        injuredSentHospital,
        resumedDutyDate,
        mandaysLost: Number(mandaysLost) || 0,
        medicalOfficerName,
        medicalReportDate: accidentRepDate,
        photoBefore,
        photoAfter,
        status: 'Reported by Doctor',
        ishikawaCauses: {
          ppe: [],
          environmental: [],
          machineEquipment: [],
          injuredPerson: [],
          management: [],
          jobProcedure: [],
        },
        why1: '',
        why2: '',
        why3: '',
        why4: '',
        why5: '',
        rootCauseDescription: '',
        correctiveActions: [],
        investigators: [],
      });

      if (onSuccess) onSuccess();
    } catch (err: any) {
      setError(err?.message || 'Could not submit accident report. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div data-density="touch" className="max-w-5xl mx-auto">
      <Card>
        <div className="px-6 py-4 border-b border-line flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <span className="text-xs text-ink-muted">Submodule 03 • OHC Medical Officer initiation (Page 01 of 02)</span>
            <h2 className="text-base font-semibold text-ink">KSPG / EHS accident report</h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-ink-muted">Sample presets:</span>
            <Button type="button" size="sm" variant="secondary" onClick={() => loadPreset('thumb')}>
              Thumb cut (Pierburg)
            </Button>
            <Button type="button" size="sm" variant="secondary" onClick={() => loadPreset('ankle')}>
              Ankle sprain (Machining)
            </Button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <Banner
              tone="danger"
              title="Cannot submit accident report"
              action={
                <Button type="button" size="sm" variant="ghost" onClick={() => setError(null)}>
                  Dismiss
                </Button>
              }
            >
              {error}
            </Banner>
          )}

          <div className="bg-sunken border border-line rounded-lg p-4 space-y-4">
            <div className="text-sm font-semibold text-ink">1. Accident general information</div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Field label="Division" required>
                <Input type="text" value={division} onChange={(e) => setDivision(e.target.value)} required />
              </Field>
              <Field label="Department" required>
                <Input type="text" value={department} onChange={(e) => setDepartment(e.target.value)} required />
              </Field>
              <Field label="Accident date" required>
                <Input type="date" value={accidentDate} onChange={(e) => setAccidentDate(e.target.value)} required />
              </Field>
              <Field label="Accident time" required>
                <Input type="time" value={accidentTime} onChange={(e) => setAccidentTime(e.target.value)} required />
              </Field>
            </div>

            <div className="pt-2 border-t border-line">
              <div className="text-xs font-medium text-ink mb-2">Leading activity</div>
              <div className="flex flex-wrap gap-4 text-xs text-ink">
                {['M/c. Operation', 'Matl. Handling', 'Maintenance', 'Office work', 'Driving', 'Other'].map((act) => (
                  <label key={act} className="flex items-center gap-2 cursor-pointer">
                    <Checkbox checked={leadingActivity.includes(act)} onChange={() => toggleActivity(act)} />
                    <span>{act}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="p-4 space-y-3">
              <div className="text-sm font-semibold text-ink">2. Injured person details</div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Name of injured" required>
                  <Input type="text" value={injuredName} onChange={(e) => setInjuredName(e.target.value)} required />
                </Field>
                <Field label="Ticket no." required>
                  <Input type="text" value={ticketNo} onChange={(e) => setTicketNo(e.target.value)} required />
                </Field>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <Field label="Age / Gender">
                  <Input type="text" value={ageYrs} onChange={(e) => setAgeYrs(e.target.value)} placeholder="e.g. 24/M" />
                </Field>
                <Field label="Shift">
                  <Select value={shift} onChange={(e) => setShift(e.target.value as any)}>
                    <option value="1st">1st Shift</option>
                    <option value="2nd">2nd Shift</option>
                    <option value="3rd">3rd Shift</option>
                    <option value="General">General</option>
                  </Select>
                </Field>
                <Field label="Duty start time">
                  <Input type="time" value={dutyStartTime} onChange={(e) => setDutyStartTime(e.target.value)} />
                </Field>
              </div>
              <Field label="Agency (what caused injury?)">
                <Input
                  type="text"
                  value={agency}
                  onChange={(e) => setAgency(e.target.value)}
                  placeholder="e.g. Cut injury on left hand thumb from casing flash"
                />
              </Field>
              <Field label="Exact site of accident">
                <Input type="text" value={exactSite} onChange={(e) => setExactSite(e.target.value)} />
              </Field>
            </Card>

            <Card className="p-4 space-y-3">
              <div className="text-sm font-semibold text-ink">3. Description and immediate action</div>
              <Field label="Brief description of accident" required>
                <Textarea
                  value={briefDescription}
                  onChange={(e) => setBriefDescription(e.target.value)}
                  rows={3}
                  placeholder="Explain what happened, when, and how..."
                  required
                />
              </Field>
              <Field label="Immediate corrective actions">
                <Textarea
                  value={immediateActions}
                  onChange={(e) => setImmediateActions(e.target.value)}
                  rows={2}
                  placeholder="e.g. Sent to OHC dispensary, machine stopped..."
                />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Witness 1">
                  <Input type="text" value={witnessName1} onChange={(e) => setWitnessName1(e.target.value)} placeholder="Witness name" />
                </Field>
                <Field label="Witness 2">
                  <Input type="text" value={witnessName2} onChange={(e) => setWitnessName2(e.target.value)} placeholder="Witness name" />
                </Field>
              </div>
            </Card>
          </div>

          <AccidentDoctorClinicalSection
            bodyPartInjured={bodyPartInjured}
            setBodyPartInjured={setBodyPartInjured}
            natureOfInjury={natureOfInjury}
            setNatureOfInjury={setNatureOfInjury}
            treatmentGiven={treatmentGiven}
            setTreatmentGiven={setTreatmentGiven}
            injuredSentHospital={injuredSentHospital}
            setInjuredSentHospital={setInjuredSentHospital}
            resumedDutyDate={resumedDutyDate}
            setResumedDutyDate={setResumedDutyDate}
            mandaysLost={mandaysLost}
            setMandaysLost={setMandaysLost}
            medicalOfficerName={medicalOfficerName}
            setMedicalOfficerName={setMedicalOfficerName}
          />

          <SafetyPhotoCaptureGrid
            title="Before and after visual proof documentation"
            showCompulsoryBadge
            beforeLabel="Before (injury / incident site)"
            afterLabel="After (medical treatment / guard)"
            beforeAlt="Accident injury / site before"
            afterAlt="Medical treatment after"
            photoBefore={photoBefore}
            photoAfter={photoAfter}
            defaultBefore={accidentPresets.genericBefore}
            defaultAfter={accidentPresets.genericAfter}
            onOpenCamera={setCameraTarget}
            onPhotoUpload={handlePhotoUpload}
          />

          <div className="flex flex-col sm:flex-row items-center justify-between pt-4 border-t border-line gap-3">
            <Button type="button" variant="ghost" onClick={onCancel}>
              Cancel and return
            </Button>
            <Button type="submit" variant="primary" icon={Check} disabled={isSubmitting} loading={isSubmitting}>
              {isSubmitting ? 'Routing to safety coordinator...' : 'Submit doctor accident report'}
            </Button>
          </div>
        </form>
      </Card>

      {cameraTarget && (
        <CameraModal
          isOpen={true}
          title={`Capture ${cameraTarget === 'before' ? 'before (injury / incident)' : 'after (treatment / safe)'} photo`}
          onCapture={(dataUrl) => {
            if (cameraTarget === 'before') setPhotoBefore(dataUrl);
            else setPhotoAfter(dataUrl);
            setCameraTarget(null);
          }}
          onClose={() => setCameraTarget(null)}
        />
      )}
    </div>
  );
}
