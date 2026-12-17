/* ==================================================================
   YOUR WEDDING DETAILS
   Edit only this file to change what the invitation says.
   Everything is shown exactly as you type it.
   ================================================================== */

export const WEDDING = {
  /** Initials on the gold wax seal and the big monogram */
  first: "R",
  second: "S",

  /** Full names shown when the card first opens */
  firstName: "Rabeeh",
  secondName: "Sana",

  /** Parents' line shown in small letters under each name on the first page */
  firstParents: "S/O Mr Rufaid & Mrs Raseena Rufaid",
  secondParents: "D/O Mr Manzoor Khalid & Mrs Sumina Manzoor",

  /** Nikkah line shown on the first page, under the parents' names */
  nikkah: "Nikkah on the same day at 11:30 AM",

  weekday: "Monday",
  day: "18",
  month: "January",
  year: "2027",
  /** Small date shown when the card first opens */
  shortDate: "18 · 01 · 2027",

  /** Name of the event, shown above the date card and on the venue page */
  eventName: "Wedding Ceremony",

  /** Start and end time, shown under the date card */
  startTime: "11:30",
  startPeriod: "AM",
  endTime: "3:00",
  endPeriod: "PM",

  /**
   * Used by the countdown timer and "Add to Calendar":
   * "YYYY-MM-DDTHH:MM:SS" (local time). Keep these in step with the times above.
   */
  startsAt: "2027-01-18T11:30:00",
  endsAt: "2027-01-18T15:00:00",
  timeZone: "Asia/Kolkata",

  venue: "Cacatte Convention Centre",
  /** Short place name shown under the date card */
  place: "Mahe, Puducherry",
  address: "Near Mahe Boathouse, Boulevard Road, Manjakkal Mahe, Puducherry",

  /** Who signs the closing page, under "With love" */
  signedBy: "Family & Friends",

  /**
   * Optional Google Maps link for "Get Directions".
   * Leave empty ("") to search Maps for the venue name and address instead.
   */
  mapLink: "",

  /**
   * Nasheed that starts playing when the envelope is opened.
   * Put the audio file in public/audio/ and give its path here
   * (MP3 works on every phone). Leave empty ("") for no music.
   */
  music: "/audio/nasheed.mp3",
  /** Music loudness, from 0 (silent) to 1 (full) */
  musicVolume: 0.6,
};
