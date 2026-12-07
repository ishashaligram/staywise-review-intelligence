import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(here, '..');
const samplePath = path.join(projectRoot, 'data', 'reviews_sample.csv');

export const TAXONOMY = {
  'Staff & service': ['staff', 'service', 'helpful', 'friendly', 'rude', 'manager', 'employees', 'employee', 'personnel', 'desk', 'bellman', 'waiter', 'attentive', 'unhelpful'],
  'Room & cleanliness': ['room', 'rooms', 'bedroom', 'bedrooms', 'clean', 'dirty', 'bed', 'beds', 'comfortable', 'bathroom', 'bathrooms', 'smell', 'noise', 'noisy', 'pillow', 'housekeeping'],
  'Location & access': ['location', 'walking distance', 'near', 'nearby', 'airport', 'beach', 'downtown', 'midtown', 'manhattan', 'neighborhood', 'transport', 'parking', 'accessible'],
  'Food & breakfast': ['breakfast', 'food', 'restaurant', 'dinner', 'lunch', 'meal', 'buffet', 'coffee', 'bar', 'menu'],
  'Value & booking': ['price', 'prices', 'value', 'expensive', 'overpriced', 'save money', 'charge', 'fee', 'cost', 'costs', 'booking', 'reservation', 'reservations', 'advertised', 'rate', 'refund', 'worth cent paid', 'worth the price'],
  'Facilities & amenities': ['pool', 'pools', 'wifi', 'wi-fi', 'wi fi', 'wireless internet', 'internet access', 'gym', 'elevator', 'elevators', 'amenities', 'facilities', 'air conditioning', 'air-conditioning', 'air conditioner', 'air-conditioned', 'a/c', 'ac', 'parking', 'lobby', 'hurricane', 'safety', 'structural', 'maintenance', 'maintance', 'building work', 'switches'],
};

function includesPhrase(text, phrase) {
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
  return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i').test(text);
}

export function parseCsv(text) {
  const records = [];
  let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { field += '"'; i += 1; }
      else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"') quoted = true;
    else if (char === ',') { row.push(field); field = ''; }
    else if (char === '\n') { row.push(field.replace(/\r$/, '')); records.push(row); row = []; field = ''; }
    else field += char;
  }
  if (field.length || row.length) { row.push(field.replace(/\r$/, '')); records.push(row); }
  return records;
}

export function classify(review) {
  const text = review.toLowerCase();
  const matched = Object.entries(TAXONOMY)
    .filter(([theme, terms]) => {
      if (theme === 'Food & breakfast') {
        const foodTerms = terms.filter((term) => term !== 'restaurant');
        const explicitDining = ['breakfast', 'food', 'meal', 'buffet', 'coffee', 'bar', 'menu', 'ate', 'eating', 'dining']
          .some((term) => includesPhrase(text, term));
        const mealMention = ['dinner', 'lunch'].some((term) => includesPhrase(text, term)) && !includesPhrase(text, 'dinner reservations') && !includesPhrase(text, 'dinner reservation') && !includesPhrase(text, 'lunch reservations') && !includesPhrase(text, 'lunch reservation');
        const hotelRestaurant = includesPhrase(text, 'restaurant') && (explicitDining || mealMention);
        return foodTerms.filter((term) => term !== 'dinner' && term !== 'lunch').some((term) => includesPhrase(text, term)) || mealMention || explicitDining || hotelRestaurant;
      }
      return terms.some((term) => includesPhrase(text, term));
    })
    .map(([theme]) => theme);
  return matched.length ? matched : ['General experience'];
}

export function ratingBand(rating) {
  return rating >= 4 ? 'Positive' : rating === 3 ? 'Mixed' : 'Critical';
}

export function makeReply(review) {
  if (review.rating >= 4) return 'Thank you for your kind review. We’re glad you chose to stay with us and appreciate you sharing what stood out. We hope to welcome you back.';
  if (review.rating === 3) return 'Thank you for your candid feedback. We’re sorry your experience had both positive and disappointing moments. We’ve noted your comments for our team to review and appreciate the opportunity to improve.';
  const area = (review.themes?.[0] || 'experience').toLowerCase();
  return `Thank you for letting us know about your stay. We’re sorry we fell short of your expectations, especially regarding ${area}. Your feedback has been shared for our team to review. We appreciate you bringing this to our attention.`;
}

function loadReviews() {
  const rows = parseCsv(fs.readFileSync(samplePath, 'utf8'));
  const [header, ...data] = rows;
  const index = Object.fromEntries(header.map((name, position) => [name, position]));
  return data.filter((row) => row.length >= 3).map((row) => {
    const review = { id: row[index.source_id], text: row[index.review], rating: Number(row[index.rating]) };
    review.themes = classify(review.text);
    review.sentiment = ratingBand(review.rating);
    return review;
  });
}

export const reviews = loadReviews();

export function getSummary(list = reviews) {
  const themeCounts = Object.fromEntries([...new Set(list.flatMap((item) => item.themes))]
    .sort().map((theme) => [theme, list.filter((item) => item.themes.includes(theme)).length]));
  const ratingCounts = Object.fromEntries([1, 2, 3, 4, 5].map((rating) => [rating, list.filter((item) => item.rating === rating).length]));
  const bandCounts = Object.fromEntries(['Positive', 'Mixed', 'Critical'].map((band) => [band, list.filter((item) => item.sentiment === band).length]));
  const average = list.length ? list.reduce((sum, item) => sum + item.rating, 0) / list.length : 0;
  return { total: list.length, average: Number(average.toFixed(2)), positive: bandCounts.Positive, ratingCounts, bandCounts, themeCounts };
}

export function filterReviews(searchParams) {
  let result = reviews;
  const rating = Number(searchParams.get('rating'));
  const theme = searchParams.get('theme');
  const query = searchParams.get('search')?.trim().toLowerCase();
  if (rating >= 1 && rating <= 5) result = result.filter((item) => item.rating === rating);
  if (theme) result = result.filter((item) => item.themes.includes(theme));
  if (query) result = result.filter((item) => item.text.toLowerCase().includes(query) || item.id.toLowerCase().includes(query));
  return result;
}
