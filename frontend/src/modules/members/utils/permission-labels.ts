import type { Permission } from '@shigjetademy/shared/auth'
import { localized } from '#/lib/i18n'

type PermissionGroup = {
  title: string
  permissions: { value: Permission; label: string; hint: string }[]
}

// Grouped the way an owner thinks about a school, not in enum order
const PERMISSION_COPY = localized({
  en: {
    groups: [
      { title: 'Organization', permissions: [{ value: 'MANAGE_ACADEMIC_PERIODS', label: 'Academic periods', hint: 'School years, terms and holidays' }] },
      {
        title: 'People',
        permissions: [
          { value: 'MANAGE_STUDENTS', label: 'Students', hint: 'Enrol, edit and withdraw students' },
          { value: 'MANAGE_LECTURERS', label: 'Lecturers', hint: 'Invite and manage teachers' },
          { value: 'MANAGE_GUARDIANS', label: 'Parents and guardians', hint: 'Link families to students' },
        ],
      },
      {
        title: 'Teaching',
        permissions: [
          { value: 'MANAGE_COURSES', label: 'Courses and groups', hint: 'Create classes and student groups' },
          { value: 'MANAGE_SCHEDULES', label: 'Timetable', hint: 'Plan lessons and rooms' },
          { value: 'MANAGE_ATTENDANCE', label: 'Attendance', hint: 'Take and correct registers' },
          { value: 'MANAGE_MATERIALS', label: 'Learning materials', hint: 'Share files and lessons' },
          { value: 'MANAGE_TESTS', label: 'Tests', hint: 'Create and mark tests' },
          { value: 'MANAGE_GRADES', label: 'Grades', hint: 'Record grades and report cards' },
        ],
      },
      { title: 'Money', permissions: [{ value: 'MANAGE_PAYMENTS', label: 'Payments', hint: 'See invoices and payments, and void unpaid invoices' }] },
      {
        title: 'Reports',
        permissions: [
          { value: 'VIEW_PERFORMANCE', label: 'Performance', hint: 'Follow how students are doing' },
          { value: 'VIEW_REPORTS', label: 'Operational reports', hint: 'Attendance and enrolment reports' },
        ],
      },
    ] satisfies PermissionGroup[],
  },
  sq: {
    groups: [
      { title: 'Organizata', permissions: [{ value: 'MANAGE_ACADEMIC_PERIODS', label: 'Periudhat akademike', hint: 'Vitet shkollore, semestrat dhe pushimet' }] },
      {
        title: 'Njerëzit',
        permissions: [
          { value: 'MANAGE_STUDENTS', label: 'Nxënësit', hint: 'Regjistroni, ndryshoni dhe tërhiqni nxënës' },
          { value: 'MANAGE_LECTURERS', label: 'Ligjëruesit', hint: 'Ftoni dhe menaxhoni mësuesit' },
          { value: 'MANAGE_GUARDIANS', label: 'Prindërit dhe kujdestarët', hint: 'Lidhni familjet me nxënësit' },
        ],
      },
      {
        title: 'Mësimdhënia',
        permissions: [
          { value: 'MANAGE_COURSES', label: 'Kurset dhe grupet', hint: 'Krijoni klasa dhe grupe nxënësish' },
          { value: 'MANAGE_SCHEDULES', label: 'Orari', hint: 'Planifikoni orët dhe sallat' },
          { value: 'MANAGE_ATTENDANCE', label: 'Prezenca', hint: 'Merrni dhe korrigjoni regjistrat' },
          { value: 'MANAGE_MATERIALS', label: 'Materialet mësimore', hint: 'Ndani skedarë dhe mësime' },
          { value: 'MANAGE_TESTS', label: 'Testet', hint: 'Krijoni dhe vlerësoni teste' },
          { value: 'MANAGE_GRADES', label: 'Notat', hint: 'Regjistroni nota dhe dëftesa' },
        ],
      },
      { title: 'Paratë', permissions: [{ value: 'MANAGE_PAYMENTS', label: 'Pagesat', hint: 'Shihni faturat dhe pagesat, dhe anuloni faturat e papaguara' }] },
      {
        title: 'Raportet',
        permissions: [
          { value: 'VIEW_PERFORMANCE', label: 'Performanca', hint: 'Ndiqni si po ecin nxënësit' },
          { value: 'VIEW_REPORTS', label: 'Raporte operacionale', hint: 'Raporte prezence dhe regjistrimi' },
        ],
      },
    ],
  },
})

/** The permission groups in the current language; read during render */
export const getPermissionGroups = (): PermissionGroup[] => PERMISSION_COPY.groups

const toPermissionLabels = (groups: PermissionGroup[]) =>
  Object.fromEntries(groups.flatMap((group) => group.permissions.map((permission) => [permission.value, permission.label]))) satisfies Partial<Record<Permission, string>>

/** Each permission's name in the current language; read during render */
export const getPermissionLabels = () => toPermissionLabels(PERMISSION_COPY.groups)
