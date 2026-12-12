import type { AIActionCommand, ReminderItem } from '../types/robot';

export const DEFAULT_REMINDERS: ReminderItem[] = [
  {
    id: 'rem-assignment',
    title: 'Your assignment deadline is tomorrow!',
    dueLabel: 'Tomorrow · 09:00 AM',
    urgent: false,
    completed: false,
  },
  {
    id: 'rem-urgent-lab',
    title: 'Submit robotics CAD lab report in 15 minutes',
    dueLabel: 'Urgent · Due in 15 min',
    urgent: true,
    completed: false,
  },
  {
    id: 'rem-hydrate',
    title: 'Take a short break and drink water',
    dueLabel: 'Daily · 03:00 PM',
    urgent: false,
    completed: false,
  },
];

/**
 * Builds a high-priority or urgent Reminder action command.
 * Urgent reminders use clear, focused notification tone rather than overly playful reactions.
 */
export function createReminderAction(reminder: ReminderItem): AIActionCommand {
  if (reminder.urgent) {
    return {
      action_name: 'Urgent Reminder Alert',
      response_text: `Attention! Urgent reminder: ${reminder.title}.`,
      emotion: 'reminder',
      face_expression: 'listening',
      sound_effect: 'urgent-reminder',
      gesture: 'reminder-point',
      head_action: 'nod',
      mouth_animation: 'talking',
      duration_ms: 5200,
      priority: 'urgent',
      voice_style_override: 'professional',
      reminder_icon: 'urgent',
    };
  }

  return {
    action_name: 'Friendly Reminder',
    response_text: `Hey friend! Friendly reminder: ${reminder.title}`,
    emotion: 'reminder',
    face_expression: 'excited',
    sound_effect: 'reminder',
    gesture: 'reminder-point',
    head_action: 'happy_nod',
    mouth_animation: 'talking',
    duration_ms: 5000,
    priority: 'high',
    reminder_icon: 'bell',
  };
}

/**
 * Builds the task-completion celebration action when the user marks a reminder complete.
 */
export function createTaskCompletedAction(reminder?: ReminderItem): AIActionCommand {
  const suffix = reminder ? ` "${reminder.title}" is checked off!` : '';
  return {
    action_name: 'Task Completed Celebration',
    response_text: `Awesome! You did it!${suffix}`,
    emotion: 'excited',
    face_expression: 'celebration',
    sound_effect: 'celebration',
    gesture: 'celebrate',
    head_action: 'happy_nod',
    mouth_animation: 'talking',
    duration_ms: 4800,
    priority: 'high',
    reminder_icon: 'none',
  };
}
