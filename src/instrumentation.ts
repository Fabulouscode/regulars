// Restaurant days, campaign hours and message times are in the restaurant's local time.
export function register() {
  process.env.TZ = process.env.APP_TIMEZONE ?? 'Africa/Lagos';
}
