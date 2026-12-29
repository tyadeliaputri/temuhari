export type AvatarStyle =
  | 'initials'
  | 'minimal'
  | 'glasses'
  | 'headphones'
  | 'cap'
  | 'geometric'
  | 'group';

export type SpaceIconId =
  | 'calendar'
  | 'user'
  | 'users'
  | 'graduation'
  | 'briefcase'
  | 'book'
  | 'compass'
  | 'layers'
  | 'target'
  | 'coffee';

export type CategoryId =
  | 'target'
  | 'belajar'
  | 'pertemuan'
  | 'kerjaan'
  | 'nongkrong'
  | 'pribadi';

export type ThemeId = 'sky' | 'matcha';

export type AppView = 'calendar' | 'milestones' | 'members';

export interface CalendarSpace {
  id: string;
  code: string;
  name: string;
  emoji: string; // stores SpaceIconId (clean icon key)
  description: string;
  is_personal: boolean;
  target_title: string;
  target_date: string;
  cheers: number;
  created_at?: string;
}

export interface SpaceMember {
  id: string;
  space_id: string;
  name: string;
  avatar: AvatarStyle;
  color: string;
  role?: string;
  created_at?: string;
}

export interface Activity {
  id: string;
  space_id: string;
  title: string;
  date: string;
  time: string;
  member_id: string; // SpaceMember.id or 'everyone'
  category: CategoryId;
  note?: string;
  done: boolean;
  created_at?: string;
}

export interface MilestoneItem {
  id: string;
  space_id: string;
  label: string;
  emoji: string; // stores SpaceIconId
  description: string;
  completed_by: string[];
  sort_order: number;
}

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  icon: SpaceIconId;
  bg: string;
  text: string;
}
