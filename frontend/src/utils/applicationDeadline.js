const deadlineFormatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC'
});

function parseApplicationDeadline(value) {
  if (typeof value !== 'string' || !value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  const calendarDay = value.match(/^(\d{4}-\d{2}-\d{2})(?:T|$)/)?.[1];
  if (calendarDay && new Date(calendarDay).toISOString().slice(0, 10) !== calendarDay) return null;
  return date;
}

export function applicationDeadlineInputValue(value) {
  return parseApplicationDeadline(value)?.toISOString().slice(0, 10) ?? '';
}

export function formatApplicationDeadline(value) {
  const date = parseApplicationDeadline(value);
  return date ? deadlineFormatter.format(date) : '-';
}
