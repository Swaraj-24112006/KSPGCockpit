import React from 'react';
import { HeartPulse } from 'lucide-react';
import { Badge, Card, Field, Input } from '../../../../ui';

interface AccidentDoctorClinicalSectionProps {
  bodyPartInjured: string;
  setBodyPartInjured: (v: string) => void;
  natureOfInjury: string;
  setNatureOfInjury: (v: string) => void;
  treatmentGiven: string;
  setTreatmentGiven: (v: string) => void;
  injuredSentHospital: string;
  setInjuredSentHospital: (v: string) => void;
  resumedDutyDate: string;
  setResumedDutyDate: (v: string) => void;
  mandaysLost: number;
  setMandaysLost: (v: number) => void;
  medicalOfficerName: string;
  setMedicalOfficerName: (v: string) => void;
}

export default function AccidentDoctorClinicalSection({
  bodyPartInjured,
  setBodyPartInjured,
  natureOfInjury,
  setNatureOfInjury,
  treatmentGiven,
  setTreatmentGiven,
  injuredSentHospital,
  setInjuredSentHospital,
  resumedDutyDate,
  setResumedDutyDate,
  mandaysLost,
  setMandaysLost,
  medicalOfficerName,
  setMedicalOfficerName,
}: AccidentDoctorClinicalSectionProps) {
  return (
    <Card className="p-5 space-y-4" stripe="danger">
      <div className="flex flex-wrap items-center justify-between border-b border-line pb-2 gap-2">
        <div className="flex items-center gap-2">
          <HeartPulse className="w-4 h-4 text-danger" />
          <h3 className="text-sm font-semibold text-ink">Medical Officer (Doctor / OHC) assessment</h3>
        </div>
        <Badge tone="danger">Doctor required section</Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Field label="Body part injured" required>
          <Input
            type="text"
            value={bodyPartInjured}
            onChange={(e) => setBodyPartInjured(e.target.value)}
            placeholder="e.g. LEFT HAND THUMB"
            required
          />
        </Field>
        <Field label="Nature of injury" required>
          <Input
            type="text"
            value={natureOfInjury}
            onChange={(e) => setNatureOfInjury(e.target.value)}
            placeholder="e.g. CUT INJURY, SPRAIN, BURN"
            required
          />
        </Field>
        <Field label="Treatment given at OHC">
          <Input
            type="text"
            value={treatmentGiven}
            onChange={(e) => setTreatmentGiven(e.target.value)}
            placeholder="e.g. CLEANING & DRESSING, TETANUS"
          />
        </Field>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Field label="Injured sent to hospital?">
          <Input
            type="text"
            value={injuredSentHospital}
            onChange={(e) => setInjuredSentHospital(e.target.value)}
            placeholder="Hospital name or N/A"
          />
        </Field>
        <Field label="Resumed duty date">
          <Input
            type="text"
            value={resumedDutyDate}
            onChange={(e) => setResumedDutyDate(e.target.value)}
            placeholder="e.g. Joined same shift"
          />
        </Field>
        <Field label="Mandays lost">
          <Input
            type="number"
            min="0"
            value={mandaysLost}
            onChange={(e) => setMandaysLost(parseInt(e.target.value, 10) || 0)}
          />
        </Field>
        <Field label="Doctor name" required>
          <Input
            type="text"
            value={medicalOfficerName}
            onChange={(e) => setMedicalOfficerName(e.target.value)}
            placeholder="Dr. Arjun Choudhary"
            required
          />
        </Field>
      </div>
    </Card>
  );
}
