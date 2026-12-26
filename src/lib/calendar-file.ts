/** Builds an .ics file of all-day events, which every calendar app can open. */
export function calendarFile(name: string, events: { date: string; title: string; notes: string }[]): string {
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CompanyHub//Interview plan//EN",
    `X-WR-CALNAME:${escape(name)}`,
    ...events.flatMap((e) => [
      "BEGIN:VEVENT",
      `UID:${e.date}-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}@companyhub.fun`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${e.date.replace(/-/g, "")}`,
      `SUMMARY:${escape(e.title)}`,
      `DESCRIPTION:${escape(e.notes)}`,
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}

const escape = (s: string) => s.replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n");

/** The format allows 75 bytes a line; longer ones continue after a space. */
function fold(line: string): string {
  const parts: string[] = [];
  let part = "";
  let bytes = 0;
  for (const ch of line) {
    const size = new TextEncoder().encode(ch).length;
    if (bytes + size > 73) {
      parts.push(part);
      part = "";
      bytes = 0;
    }
    part += ch;
    bytes += size;
  }
  return [...parts, part].join("\r\n ");
}
