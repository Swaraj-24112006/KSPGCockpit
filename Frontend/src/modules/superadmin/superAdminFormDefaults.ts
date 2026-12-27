
export interface SuperAdminCreateFormState {
  username: string;
  employee_id: string;
  password: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  plant: string;
  area: string;
  mini_factory: string;
  kaizen_role: string;
  ppsr_role: string;
  mps_role: string;
  checklist_role: string;
  safety_desk_role: string;
  redflag_role: string;
  daily_md_role: string;
  daily_md_mf: string;
  daily_md_shift: string;
  ncm_role: string;
  fives_role: string;
  fives_mf: string;
  fives_shift: string;
}

export interface SuperAdminEditFormState {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  plant: string;
  area: string;
  mini_factory: string;
  role_name: string;
  kaizen_role: string;
  ppsr_role: string;
  mps_role: string;
  checklist_role: string;
  safety_desk_role: string;
  redflag_role: string;
  daily_md_role: string;
  daily_md_mf: string;
  daily_md_shift: string;
  ncm_role: string;
  fives_role: string;
  fives_mf: string;
  fives_shift: string;
}

export const INITIAL_CREATE_FORM: SuperAdminCreateFormState = {
  username: '',
  employee_id: '',
  password: '',
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
  department: '',
  designation: '',
  plant: '',
  area: '',
  mini_factory: '',
  kaizen_role: 'none',
  ppsr_role: 'none',
  mps_role: 'none',
  checklist_role: 'none',
  safety_desk_role: 'none',
  redflag_role: 'none',
  daily_md_role: 'none',
  daily_md_mf: 'MF1',
  daily_md_shift: 'A',
  ncm_role: 'none',
  fives_role: 'none',
  fives_mf: 'MF1',
  fives_shift: 'A',
};

export const INITIAL_EDIT_FORM: SuperAdminEditFormState = {
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
  department: '',
  designation: '',
  plant: '',
  area: '',
  mini_factory: '',
  role_name: '',
  kaizen_role: 'none',
  ppsr_role: 'none',
  mps_role: 'none',
  checklist_role: 'none',
  safety_desk_role: 'none',
  redflag_role: 'none',
  daily_md_role: 'none',
  daily_md_mf: 'MF1',
  daily_md_shift: 'ALL',
  ncm_role: 'none',
  fives_role: 'none',
  fives_mf: 'MF1',
  fives_shift: 'ALL',
};
