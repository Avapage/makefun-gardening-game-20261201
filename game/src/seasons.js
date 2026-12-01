// Sprout Rush — seasons and the calendar. One job: turn the day number
// into a season, name the season's bonus crop, and hand the calendar its
// twelve day cells.
import { SEASONS, SEASON_DAYS } from './config.js';

export function seasonOfDay(day) {
  for (const season of SEASONS) {
    if (season.days.includes(day)) return season;
  }
  return SEASONS[SEASONS.length - 1];
}

export function seasonName(day) {
  return seasonOfDay(day).name;
}

export function seasonCrop(day) {
  return seasonOfDay(day).crop;
}

export function seasonColor(day) {
  return seasonOfDay(day).color;
}

// The calendar the HUD draws: one cell per day of the season, each with
// its season colour, whether it is today, and whether it is already past.
export function calendarCells(currentDay) {
  const cells = [];
  for (let day = 1; day <= SEASON_DAYS; day++) {
    const season = seasonOfDay(day);
    cells.push({
      day,
      season: season.key,
      seasonName: season.name,
      color: season.color,
      dark: season.dark,
      isToday: day === currentDay,
      isPast: day < currentDay,
      bonusCrop: season.crop,
    });
  }
  return cells;
}

// Days left in the season, counting today.
export function daysLeft(currentDay) {
  return Math.max(0, SEASON_DAYS - currentDay + 1);
}
