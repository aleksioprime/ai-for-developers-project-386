import { randomUUID } from "node:crypto";
import type { Meeting } from "../web/sdk/types.gen.ts";

export class CalendarError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

function text(value: unknown, label: string, max: number) {
  if (typeof value !== "string" || !value.trim() || Array.from(value).length > max) {
    throw new CalendarError(`${label} — от 1 до ${max} символов`);
  }
  return value.trim();
}

export function calendar() {
  const meetings: Meeting[] = [];
  function createMeeting(input: unknown): Meeting {
    if (
      !input ||
      typeof input !== "object" ||
      !("title" in input) ||
      !("description" in input) ||
      !("duration" in input)
    ) {
      throw new CalendarError("Заполните все поля типа встречи");
    }
    const title = text(input.title, "Название", 80);
    const description = text(input.description, "Описание", 400);
    const duration = input.duration;
    if (
      typeof duration !== "number" ||
      !Number.isInteger(duration) ||
      duration < 1 ||
      duration > 540
    ) {
      throw new CalendarError("Укажите целое число минут от 1 до 540");
    }
    const meeting = { id: randomUUID(), title, description, duration };
    meetings.push(meeting);
    return meeting;
  }
  return { createMeeting, listMeetings: () => meetings.slice() };
}
