/*
 * Small hand-written sets: tags, lost reasons, and the sentences the seed
 * puts on leads, viewings, activities, offers, and tasks.
 */

export const tagFixtures = [
  { name: 'NRI', tone: 'info' },
  { name: 'Investor', tone: 'success' },
  { name: 'First-time buyer', tone: 'neutral' },
  { name: 'Hot', tone: 'danger' },
  { name: 'Corporate lease', tone: 'info' },
  { name: 'Repeat client', tone: 'success' },
  { name: 'Referral source', tone: 'neutral' },
  { name: 'Home loan pending', tone: 'warning' },
] as const

export const lostReasonFixtures = [
  'Budget too low',
  'Bought through another broker',
  'Chose a different locality',
  'Home loan rejected',
  'Postponed the decision',
  'Owner withdrew the property',
  'Price not agreed',
  'Went with a builder directly',
  'Property sold to another buyer',
] as const

export const leadMessages = [
  'Looking for a 3 BHK with a park facing balcony. Ready to move in.',
  'Need an office for a 20 person team near Cyber City. Lease of 3 years.',
  'Interested in the listing I saw on the portal. Is the price negotiable?',
  'We are relocating from Bangalore in two months. Need a furnished 2 BHK.',
  'Want to sell my builder floor in Sushant Lok. What is the current rate?',
  'Looking for a plot in a HUDA sector for self construction.',
  'NRI buyer, will visit in December. Please share options on Golf Course Road.',
  'Need a 4 BHK with servant room and two covered car parks.',
  'Want to let out my apartment to a corporate tenant only.',
  'Budget is flexible for the right society. Prefer a high floor.',
  'Looking for a retail shop on the ground floor with main road frontage.',
  'Need a house with a garden for elderly parents. Lift is a must.',
] as const

export const viewingFeedback = {
  high: [
    'Loved the layout and the view. Wants to bring the family this weekend.',
    'Very keen. Asked about the society maintenance and the possession date.',
    'Liked the location. Asked us to share the floor plan and the price history.',
    'Ready to make an offer if the parking issue is sorted.',
  ],
  medium: [
    'Liked the flat but found the kitchen small. Will think about it.',
    'Good location but wants to compare two more options first.',
    'Interested, but the budget is a little tight for this one.',
    'Asked about the loan process. Not in a hurry.',
  ],
  low: [
    'Found the road noise too much. Not for them.',
    'Wanted a park facing unit. This one faces the internal road.',
    'Too far from the office. Wants to stay closer to Golf Course Road.',
    'The building is older than expected. Not interested.',
  ],
} as const

export const offerConditions = [
  'Subject to home loan approval within 30 days.',
  'Registration cost to be shared equally.',
  'Includes the modular kitchen and the wardrobes.',
  'Possession within 45 days of the agreement.',
  'Token amount of 2 lakh on acceptance.',
  'Owner to clear the society dues before registration.',
] as const

export const activitySummaries = {
  call: [
    'Called to introduce the agency and understand the requirement.',
    'Follow-up call. Discussed the budget and the preferred localities.',
    'Called to confirm the viewing time.',
    'Called after the viewing to take feedback.',
    'Called to discuss the offer. Owner is thinking about it.',
    'Missed call. Left a message on WhatsApp.',
  ],
  email: [
    'Sent the shortlisted properties with photos and prices.',
    'Sent the floor plan and the society brochure.',
    'Shared the draft agreement for review.',
    'Sent the loan checklist and the bank contact.',
  ],
  note: [
    'Prefers a high floor and an east facing unit.',
    'Has a pet dog. Society must allow pets.',
    'Wife works in Cyber City. Commute is the deciding factor.',
    'Paying rent of 55k now. Wants EMI close to that.',
    'Owner is abroad. Registration only after the 15th.',
    'Wants the deal closed before the school session starts.',
  ],
  meeting: [
    'Met at the office to go through the options on the map.',
    'Met the owner to discuss the listing price.',
    'Site visit with the buyer and the interior designer.',
    'Met at the bank for the loan documentation.',
  ],
} as const

export const taskTitles = [
  'Call back about the shortlisted options',
  'Send the floor plan and the price',
  'Confirm the viewing for tomorrow',
  'Collect the owner documents',
  'Follow up on the loan sanction',
  'Share the draft agreement',
  'Get the society NOC',
  'Take the professional photos',
  'Renew the portal listing',
  'Ask for the feedback after the viewing',
  'Negotiate the final price with the owner',
  'Schedule the registration appointment',
] as const

export const propertyDescriptions = [
  'Well maintained {type} in {project}, {area}. {bedrooms} bedrooms with attached bathrooms, a modular kitchen, and a {facing} facing living room. Reserved parking and power backup.',
  'Spacious {type} on a high floor in {project}, {area}. Bright interiors, wooden flooring in the bedrooms, and a wide balcony. The society has a club house, a gym, and 24x7 security.',
  'Rare {type} in {project}, {area}. Vastu compliant layout, {bedrooms} bedrooms, a servant room, and two covered car parks. Close to the metro and the schools.',
  'Ready to move {type} in {area}. Freshly painted, {bedrooms} bedrooms, and a {facing} facing terrace. Gated street with a park in front.',
] as const

export const facings = ['east', 'west', 'north', 'south', 'park', 'road'] as const
