export interface Task {
  id: string;
  title: string;
  assignee?: string;
  deadline?: string;
  completed: boolean;
}

export interface MeetingMinutes {
  summary: string;
  tasks: Task[];
  participants: string[];
  meetingTitle: string;
  date: string;
}

export interface ProcessMeetingRequest {
  transcript?: string;
  audioBase64?: string;
  participants?: string[];
  meetingTitle?: string;
}

export interface SendEmailRequest {
  to: string[];
  subject: string;
  meetingMinutes: MeetingMinutes;
}
