import React, { useState } from 'react';
import { Button, Card, Checkbox, Dialog, Field, Input, Select, Textarea } from '../../../../ui';
import { AccidentReport, AccidentWitness } from '../../types';

export function AccidentDoctorModal({
  open,
  onClose,
  onAddAccident,
}: {
  open: boolean;
  onClose: () => void;
  onAddAccident: (data: Partial<AccidentReport>) => Promise<void>;
}) {
  const [docDivision, setDocDivision] = useState('Pierburg');
  const [docAccidentDate, setDocAccidentDate] = useState(() =>
    new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
  );
  const [docAccidentRepDate] = useState(() =>
    new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
  );
  const [docDepartment, setDocDepartment] = useState('Pierburg (Module line 1)');
  const [docAccidentTime, setDocAccidentTime] = useState('08:40 PM');
  const [docLeadingActivities, setDocLeadingActivities] = useState<string[]>(['M/c. Operation']);
  const [docBriefDescription, setDocBriefDescription] = useState('CUT INJURY ON LEFT HAND THUMB');
  const [docImmediateActions] = useState('Send to 1st aid in company dispensary');

  const [docInjuredName, setDocInjuredName] = useState('');
  const [docTicketNo, setDocTicketNo] = useState('');
  const [docDivDept] = useState('PIERBURG');
  const [docAgeGender, setDocAgeGender] = useState('25/M');
  const [docShift, setDocShift] = useState<'FIRST SHIFT' | 'SECOND SHIFT' | 'THIRD SHIFT' | 'GENERAL SHIFT'>('SECOND SHIFT');
  const [docAgency, setDocAgency] = useState('Cut injury on left hand thumb');
  const [docExactSite, setDocExactSite] = useState('PIERBURG - MODULE LINE 1');
  const [docDutyStartTime, setDocDutyStartTime] = useState('04:00 PM');
  const [docResAddress] = useState('Talegaon, Pune');

  const [docWitness1Name] = useState('Vishwajit Patil');
  const [docWitness1Address] = useState('Talegoan');
  const [docWitness1Ticket] = useState('696');
  const [docWitness2Name] = useState('Mr.Nitesh Patil');
  const [docWitness2Address] = useState('Kanhe');
  const [docWitness2Ticket] = useState('6330');

  const [docManagerName] = useState('Sunil More');
  const [docManagerExtn] = useState('4210');
  const [docPlantHeadName] = useState('Rajesh Kulkarni');

  const [docBodyPartInjured, setDocBodyPartInjured] = useState('LEFT HAND THUMB');
  const [docNatureOfInjury, setDocNatureOfInjury] = useState('CUT INJURY');
  const [docTreatmentGivenOHC, setDocTreatmentGivenOHC] = useState('CLEANING & DRESSING');
  const [docHospitalSent, setDocHospitalSent] = useState('N/A (Dispensary OHC First-Aid)');
  const [docResumedDutyDate, setDocResumedDutyDate] = useState('JOINED AFTER OPD, SAME SHIFT');
  const [docMandaysLost, setDocMandaysLost] = useState<number>(0);
  const [docDoctorName, setDocDoctorName] = useState('Dr. ARJUN CHOUDHARY');
  const [docDoctorSign, setDocDoctorSign] = useState('Dr. A. Choudhary (MBBS / EHS Physician)');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const toggleLeadingActivity = (act: string) => {
    setDocLeadingActivities((prev) => (prev.includes(act) ? prev.filter((a) => a !== act) : [...prev, act]));
  };

  const handleDoctorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docInjuredName.trim() || !docBriefDescription.trim() || !docDoctorName.trim()) {
      alert('Please fill Name of Injured, Brief Description, and Doctor Name.');
      return;
    }
    setIsSubmitting(true);
    try {
      const witnesses: AccidentWitness[] = [];
      if (docWitness1Name.trim()) {
        witnesses.push({ name: docWitness1Name, address: docWitness1Address, ticketNo: docWitness1Ticket, sign: 'Signed' });
      }
      if (docWitness2Name.trim()) {
        witnesses.push({ name: docWitness2Name, address: docWitness2Address, ticketNo: docWitness2Ticket, sign: 'Signed' });
      }

      await onAddAccident({
        division: docDivision,
        accidentDate: docAccidentDate,
        accidentRepDate: docAccidentRepDate,
        department: docDepartment,
        accidentTime: docAccidentTime,
        leadingActivity: docLeadingActivities,
        leadingActivityOther: '',
        briefDescription: docBriefDescription,
        immediateCorrectiveActions: docImmediateActions,
        nameOfInjured: docInjuredName,
        ticketNo: docTicketNo,
        divDepartment: docDivDept,
        ageGender: docAgeGender,
        shift: docShift,
        agency: docAgency,
        exactSite: docExactSite,
        dutyStartTime: docDutyStartTime,
        resAddressInjured: docResAddress,
        witnesses,
        managerName: docManagerName,
        managerExtn: docManagerExtn,
        plantHeadName: docPlantHeadName,
        bodyPartInjured: docBodyPartInjured,
        natureOfInjury: docNatureOfInjury,
        treatmentGivenOHC: docTreatmentGivenOHC,
        injuredSentHospital: docHospitalSent,
        resumedDutyDate: docResumedDutyDate,
        mandaysLost: docMandaysLost,
        medicalOfficerName: docDoctorName,
        medicalOfficerSign: docDoctorSign,
        medicalReportDate: docAccidentRepDate,
        status: 'Reported by Doctor',
        ishikawaCauses: {
          ppe: ['Operator not wear handgloves'],
          environmental: [],
          machineEquipment: ['Sharp edge/oily/odd size material'],
          injuredPerson: ['Operator Negligence'],
          management: [],
          jobProcedure: [],
        },
        why1: 'Operator suffered an injury while operating machinery without full protective gear.',
        why2: 'Protective gear was not worn at the active workstation.',
        why3: 'Operator found gloves cumbersome during high-precision manipulation.',
        why4: 'Station SOP did not enforce ergonomic light-dexterity safety gloves.',
        why5: 'Task risk assessment lacked ergonomic dexterity evaluation.',
        rootCauseDescription: 'Absence of ergonomic dexterity-rated safety gloves and lack of supervisor enforcement.',
      });

      onClose();
      setDocInjuredName('');
      setDocTicketNo('');
      alert('Accident Report successfully submitted by Medical Officer! Forwarded to Safety Coordinator for 5-Why Investigation and Corrective Actions.');
    } catch (err) {
      console.error(err);
      alert('Failed to submit accident report.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} title="Raise accident report (KSPG/EHS Page 01)" size="lg">
      <form onSubmit={handleDoctorSubmit} className="space-y-5 text-xs">
        <div className="space-y-3">
          <div className="text-sm font-semibold text-ink border-b border-line pb-1">
            1. Incident &amp; shift information (within 08 hrs of accident)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Division" required>
              <Input type="text" value={docDivision} onChange={(e) => setDocDivision(e.target.value)} required />
            </Field>
            <Field label="Accident date" required>
              <Input type="text" value={docAccidentDate} onChange={(e) => setDocAccidentDate(e.target.value)} required />
            </Field>
            <Field label="Accident time" required>
              <Input type="text" value={docAccidentTime} onChange={(e) => setDocAccidentTime(e.target.value)} required />
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Department" required>
              <Input type="text" value={docDepartment} onChange={(e) => setDocDepartment(e.target.value)} required />
            </Field>
            <Field label="Exact site of accident" required>
              <Input type="text" value={docExactSite} onChange={(e) => setDocExactSite(e.target.value)} required />
            </Field>
          </div>
          <div>
            <div className="font-medium text-ink mb-1.5">Leading activity</div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {['M/c. Operation', 'Matl. Handling', 'Maintenance', 'Office work', 'Driving', 'Other'].map((act) => (
                <label key={act} className="flex items-center gap-1.5 cursor-pointer">
                  <Checkbox checked={docLeadingActivities.includes(act)} onChange={() => toggleLeadingActivity(act)} />
                  <span>{act}</span>
                </label>
              ))}
            </div>
          </div>
          <Field label="Brief description of accident" required>
            <Textarea rows={2} value={docBriefDescription} onChange={(e) => setDocBriefDescription(e.target.value)} required />
          </Field>
        </div>

        <div className="space-y-3 pt-2 border-t border-line">
          <div className="text-sm font-semibold text-ink border-b border-line pb-1">2. Injured person details</div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <Field label="Name of injured" required>
                <Input type="text" placeholder="e.g. PRINCE YADAV" value={docInjuredName} onChange={(e) => setDocInjuredName(e.target.value)} required />
              </Field>
            </div>
            <Field label="Ticket no." required>
              <Input type="text" placeholder="e.g. TS262" value={docTicketNo} onChange={(e) => setDocTicketNo(e.target.value)} required />
            </Field>
            <Field label="Age / Gender">
              <Input type="text" placeholder="e.g. 24/M" value={docAgeGender} onChange={(e) => setDocAgeGender(e.target.value)} />
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Shift">
              <Select value={docShift} onChange={(e) => setDocShift(e.target.value as any)}>
                <option value="FIRST SHIFT">First shift</option>
                <option value="SECOND SHIFT">Second shift</option>
                <option value="THIRD SHIFT">Third shift</option>
                <option value="GENERAL SHIFT">General shift</option>
              </Select>
            </Field>
            <Field label="Duty start time">
              <Input type="text" value={docDutyStartTime} onChange={(e) => setDocDutyStartTime(e.target.value)} />
            </Field>
            <Field label="Agency (caused injury)">
              <Input type="text" value={docAgency} onChange={(e) => setDocAgency(e.target.value)} />
            </Field>
          </div>
        </div>

        <Card className="p-4 space-y-3" stripe="danger">
          <div className="text-sm font-semibold text-ink border-b border-line pb-1">
            3. Medical Officer (Doctor) assessment
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Body part injured" required>
              <Input type="text" placeholder="e.g. LEFT HAND THUMB" value={docBodyPartInjured} onChange={(e) => setDocBodyPartInjured(e.target.value)} required />
            </Field>
            <Field label="Nature of injury" required>
              <Input type="text" placeholder="e.g. CUT INJURY" value={docNatureOfInjury} onChange={(e) => setDocNatureOfInjury(e.target.value)} required />
            </Field>
          </div>
          <Field label="Treatment given at OHC" required>
            <Input type="text" placeholder="e.g. CLEANING & DRESSING" value={docTreatmentGivenOHC} onChange={(e) => setDocTreatmentGivenOHC(e.target.value)} required />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Hospital sent">
              <Input type="text" value={docHospitalSent} onChange={(e) => setDocHospitalSent(e.target.value)} />
            </Field>
            <Field label="Resumed duty date">
              <Input type="text" value={docResumedDutyDate} onChange={(e) => setDocResumedDutyDate(e.target.value)} />
            </Field>
            <Field label="Mandays lost">
              <Input type="number" min={0} value={docMandaysLost} onChange={(e) => setDocMandaysLost(Number(e.target.value) || 0)} />
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Medical officer name" required>
              <Input type="text" placeholder="e.g. Dr. ARJUN CHOUDHARY" value={docDoctorName} onChange={(e) => setDocDoctorName(e.target.value)} required />
            </Field>
            <Field label="Credential / signature">
              <Input type="text" value={docDoctorSign} onChange={(e) => setDocDoctorSign(e.target.value)} />
            </Field>
          </div>
        </Card>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-line">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isSubmitting} loading={isSubmitting}>
            {isSubmitting ? 'Submitting form...' : 'Submit doctor report'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
