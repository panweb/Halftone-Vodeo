const cities = [
    // US Cities
    { name: 'New York', region: 'United States, NY', zone: 'America/New_York' },
    { name: 'Chicago', region: 'United States, IL', zone: 'America/Chicago' },
    { name: 'Denver', region: 'United States, CO', zone: 'America/Denver' },
    { name: 'Phoenix', region: 'United States, AZ', zone: 'America/Phoenix' },
    { name: 'Los Angeles', region: 'United States, CA', zone: 'America/Los_Angeles' },
    { name: 'Anchorage', region: 'United States, AK', zone: 'America/Anchorage' },
    { name: 'Honolulu', region: 'United States, HI', zone: 'Pacific/Honolulu' },
    // EU Capitals
    { name: 'London', region: 'United Kingdom', zone: 'Europe/London' },
    { name: 'Paris', region: 'France', zone: 'Europe/Paris' },
    { name: 'Berlin', region: 'Germany', zone: 'Europe/Berlin' },
    { name: 'Tokyo', region: 'Japan', zone: 'Asia/Tokyo' }, // Added for good measure
    { name: 'Sydney', region: 'Australia', zone: 'Australia/Sydney' }
];

const citySelect = document.getElementById('city-select');

// DOM Elements
const elCityName = document.getElementById('city-name');
const elLocationSub = document.getElementById('location-sub');
const elTimeDisplay = document.getElementById('time-display');
const elDateDisplay = document.getElementById('date-display');
const elOffsetTag = document.getElementById('offset-tag');
const elTimezoneTag = document.getElementById('timezone-tag');
const elWeatherIcon = document.getElementById('weather-icon');

// Icons
const ICON_SUN = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>`;
const ICON_MOON = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`;

// Populate city selector
cities.forEach(city => {
    const option = document.createElement('option');
    option.value = city.zone;
    option.textContent = city.name;
    citySelect.appendChild(option);
});

// Default
citySelect.value = 'America/New_York';

function getAbbreviation(timeZone) {
    // This is hard to get reliably in pure JS without libraries like moment-timezone.
    // However, Intl.DateTimeFormat with timeZoneName: 'short' often returns "EDT" or "GMT-4".
    try {
        const parts = new Intl.DateTimeFormat('en-US', {
            timeZone: timeZone,
            timeZoneName: 'short'
        }).formatToParts(new Date());
        const zonePart = parts.find(p => p.type === 'timeZoneName');
        return zonePart ? zonePart.value : 'LOC';
    } catch (e) {
        return 'LOC';
    }
}

function updateClock() {
    const timeZone = citySelect.value;
    const selectedCity = cities.find(c => c.zone === timeZone);
    const now = new Date();

    // 1. Time Display
    const timeOptions = {
        timeZone: timeZone,
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    };
    const timeFormatter = new Intl.DateTimeFormat('en-US', timeOptions);
    // Remove spaces in AM/PM if needed to match design "04:41am" (lowercase, no space)
    // Default is "04:41 PM". Let's process it.
    let timeString = timeFormatter.format(now);
    // Format to "04:41am" style
    timeString = timeString.replace(' ', '').toLowerCase();

    // 2. Date Display
    const dateOptions = {
        timeZone: timeZone,
        weekday: 'short',
        month: 'short',
        day: 'numeric'
    };
    const dateString = new Intl.DateTimeFormat('en-US', dateOptions).format(now);

    // 3. Offset Calculation (Relative to User)
    // We get the hour in the target zone and the hour in the local zone
    // Ideally, we compare UTC offsets.
    // Helper to get offset in minutes for a timezone
    const getOffsetMinutes = (tz) => {
        const dateStr = new Date().toLocaleString("en-US", { timeZone: tz });
        const dateInTz = new Date(dateStr);
        // We need accurate diff. This approach is tricky due to parsing.
        // Better:
        // Use the formatToParts to reconstruct the date in UTC context
        // OR simply display offsets is generally complex. 
        // Let's use a robust approximation:
        // now is a Date object (UTC). 
        // We want (TargetTZ_Offset) - (Local_Offset)
        // Actually, let's just show Hour Difference roughly?
        // No, let's try to be precise.
        return getTimezoneOffset(tz, now);
    };

    const targetOffset = getOffsetMinutes(timeZone);
    const localOffset = now.getTimezoneOffset() * -1; // native returns inverse minutes (e.g. +300 for EST)
    // Wait, getTimezoneOffset returns minutes BEHIND UTC. So UTC-5 is 300. 
    // So -300 is +5 offset? No.
    // MDN: "return value is positive if the local selection is behind UTC" -> NYC (UTC-5) returns 300.
    // So LocalOffsetVal = -(now.getTimezoneOffset())

    // Let's rely on a helper that doesn't use getTimezoneOffset inverted logic confusion
    // Target time - Local time
    const diffHours = (targetOffset - localOffset) / 60;

    const sign = diffHours >= 0 ? '+' : ''; // - is automatic
    // Round to 1 decimal or integer
    const diffString = `${sign}${Math.round(diffHours)}`;

    // 4. Update DOM
    elCityName.textContent = selectedCity.name;
    elLocationSub.textContent = selectedCity.region;
    elTimeDisplay.textContent = timeString;
    elDateDisplay.textContent = dateString;
    elOffsetTag.textContent = diffString;
    elTimezoneTag.textContent = getAbbreviation(timeZone);

    // 5. Day/Night Icon
    // Get hour 0-23
    const hourFormatter = new Intl.DateTimeFormat('en-US', {
        timeZone: timeZone,
        hour: 'numeric',
        hour12: false
    });
    const hour = parseInt(hourFormatter.format(now));
    const isDay = hour >= 6 && hour < 18; // Simple 6am-6pm logic

    // Color logic for icon? Design shows Sun is Black (on white).
    elWeatherIcon.innerHTML = isDay ? ICON_SUN : ICON_MOON;
}

// Helper to get offset (in minutes) of a timezone relative to UTC
function getTimezoneOffset(timeZone, date = new Date()) {
    const tzDate = new Date(date.toLocaleString("en-US", { timeZone }));
    const utcDate = new Date(date.toLocaleString("en-US", { timeZone: "UTC" }));
    return (tzDate.getTime() - utcDate.getTime()) / 60000;
}

// Init
updateClock();
setInterval(updateClock, 1000);
citySelect.addEventListener('change', updateClock);

