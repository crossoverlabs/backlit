import { defineEnum } from './define_enum.ts'

export const agentRole = defineEnum('agent_role', [
  { value: 'admin', label: 'Admin', tone: 'info' },
  { value: 'agent', label: 'Agent', tone: 'neutral' },
])

export const contactKind = defineEnum('contact_kind', [
  { value: 'person', label: 'Person' },
  { value: 'company', label: 'Company' },
])

export const leadSource = defineEnum('lead_source', [
  { value: 'website', label: 'Website' },
  { value: 'portal', label: 'Property portal' },
  { value: 'referral', label: 'Referral' },
  { value: 'walk_in', label: 'Walk-in' },
  { value: 'phone', label: 'Phone call' },
  { value: 'social', label: 'Social media' },
  { value: 'sign_board', label: 'Sign board' },
])

export const leadIntent = defineEnum('lead_intent', [
  { value: 'buy', label: 'Buy' },
  { value: 'rent', label: 'Rent' },
  { value: 'sell', label: 'Sell' },
  { value: 'let', label: 'Let' },
])

export const leadStatus = defineEnum('lead_status', [
  { value: 'new', label: 'New', tone: 'info' },
  { value: 'contacted', label: 'Contacted', tone: 'info' },
  { value: 'qualified', label: 'Qualified', tone: 'success' },
  { value: 'unqualified', label: 'Unqualified', tone: 'neutral' },
  { value: 'converted', label: 'Converted', tone: 'success' },
])

export const propertyType = defineEnum('property_type', [
  { value: 'apartment', label: 'Apartment' },
  { value: 'builder_floor', label: 'Builder floor' },
  { value: 'house', label: 'Independent house' },
  { value: 'villa', label: 'Villa' },
  { value: 'townhouse', label: 'Townhouse' },
  { value: 'plot', label: 'Plot' },
  { value: 'office', label: 'Office' },
  { value: 'retail', label: 'Retail' },
  { value: 'warehouse', label: 'Warehouse' },
])

export const listingType = defineEnum('listing_type', [
  { value: 'sale', label: 'For sale' },
  { value: 'rent', label: 'For rent' },
])

export const propertyStatus = defineEnum('property_status', [
  { value: 'draft', label: 'Draft', tone: 'neutral' },
  { value: 'active', label: 'Active', tone: 'success' },
  { value: 'under_offer', label: 'Under offer', tone: 'warning' },
  { value: 'sold', label: 'Sold', tone: 'info' },
  { value: 'let', label: 'Let', tone: 'info' },
  { value: 'withdrawn', label: 'Withdrawn', tone: 'danger' },
])

export const furnishing = defineEnum('furnishing', [
  { value: 'unfurnished', label: 'Unfurnished' },
  { value: 'semi_furnished', label: 'Semi-furnished' },
  { value: 'furnished', label: 'Fully furnished' },
])

export const amenity = defineEnum('amenity', [
  { value: 'parking', label: 'Parking' },
  { value: 'pool', label: 'Swimming pool' },
  { value: 'gym', label: 'Gym' },
  { value: 'garden', label: 'Garden' },
  { value: 'balcony', label: 'Balcony' },
  { value: 'elevator', label: 'Lift' },
  { value: 'security', label: '24x7 security' },
  { value: 'storage', label: 'Store room' },
  { value: 'pet_friendly', label: 'Pet friendly' },
  { value: 'power_backup', label: 'Power backup' },
  { value: 'club_house', label: 'Club house' },
])

export const mediaKind = defineEnum('media_kind', [
  { value: 'photo', label: 'Photo' },
  { value: 'floor_plan', label: 'Floor plan' },
  { value: 'document', label: 'Document' },
])

export const dealStage = defineEnum('deal_stage', [
  { value: 'inquiry', label: 'Inquiry', tone: 'neutral' },
  { value: 'viewing', label: 'Viewing', tone: 'info' },
  { value: 'offer', label: 'Offer', tone: 'info' },
  { value: 'negotiation', label: 'Negotiation', tone: 'warning' },
  { value: 'agreement', label: 'Agreement', tone: 'warning' },
  { value: 'closed_won', label: 'Closed won', tone: 'success' },
  { value: 'closed_lost', label: 'Closed lost', tone: 'danger' },
])

export const partyRole = defineEnum('party_role', [
  { value: 'buyer', label: 'Buyer' },
  { value: 'seller', label: 'Seller' },
  { value: 'tenant', label: 'Tenant' },
  { value: 'landlord', label: 'Landlord' },
  { value: 'lawyer', label: 'Lawyer' },
  { value: 'co_agent', label: 'Co-agent' },
])

export const offerStatus = defineEnum('offer_status', [
  { value: 'submitted', label: 'Submitted', tone: 'info' },
  { value: 'countered', label: 'Countered', tone: 'warning' },
  { value: 'accepted', label: 'Accepted', tone: 'success' },
  { value: 'rejected', label: 'Rejected', tone: 'danger' },
  { value: 'withdrawn', label: 'Withdrawn', tone: 'neutral' },
  { value: 'expired', label: 'Expired', tone: 'neutral' },
])

export const offerSide = defineEnum('offer_side', [
  { value: 'buyer', label: 'Buyer' },
  { value: 'seller', label: 'Seller' },
])

export const viewingStatus = defineEnum('viewing_status', [
  { value: 'scheduled', label: 'Scheduled', tone: 'info' },
  { value: 'completed', label: 'Completed', tone: 'success' },
  { value: 'cancelled', label: 'Cancelled', tone: 'neutral' },
  { value: 'no_show', label: 'No show', tone: 'danger' },
])

export const interestLevel = defineEnum('interest_level', [
  { value: 'low', label: 'Low', tone: 'neutral' },
  { value: 'medium', label: 'Medium', tone: 'warning' },
  { value: 'high', label: 'High', tone: 'success' },
])

export const activityKind = defineEnum('activity_kind', [
  { value: 'call', label: 'Call' },
  { value: 'email', label: 'Email' },
  { value: 'note', label: 'Note' },
  { value: 'meeting', label: 'Meeting' },
  { value: 'stage_change', label: 'Stage change' },
  { value: 'system', label: 'System' },
])

export const taskPriority = defineEnum('task_priority', [
  { value: 'low', label: 'Low', tone: 'neutral' },
  { value: 'normal', label: 'Normal', tone: 'info' },
  { value: 'high', label: 'High', tone: 'danger' },
])

export const taskStatus = defineEnum('task_status', [
  { value: 'open', label: 'Open', tone: 'info' },
  { value: 'done', label: 'Done', tone: 'success' },
])

export const notificationKind = defineEnum('notification_kind', [
  { value: 'lead_assigned', label: 'Lead assigned' },
  { value: 'lead_replied', label: 'Lead replied' },
  { value: 'deal_stage_changed', label: 'Stage changed' },
  { value: 'offer_received', label: 'Offer received' },
  { value: 'viewing_scheduled', label: 'Viewing scheduled' },
  { value: 'viewing_cancelled', label: 'Viewing cancelled' },
  { value: 'task_assigned', label: 'Task assigned' },
  { value: 'task_due', label: 'Task due' },
])

/** What one entry of a record's timeline came from. Not stored; the timeline service sets it. */
export const timelineEntryKind = defineEnum('timeline_entry_kind', [
  { value: 'activity', label: 'Activity', tone: 'info' },
  { value: 'viewing', label: 'Viewing', tone: 'success' },
  { value: 'offer', label: 'Offer', tone: 'warning' },
  { value: 'task', label: 'Task', tone: 'neutral' },
])

/** Who did the thing a notification is about. */
export const actorType = defineEnum('actor_type', [
  { value: 'agent', label: 'Agent' },
  { value: 'contact', label: 'Contact' },
  { value: 'system', label: 'System' },
])

/** What a notification is about. */
export const subjectType = defineEnum('subject_type', [
  { value: 'lead', label: 'Lead' },
  { value: 'deal', label: 'Deal' },
  { value: 'viewing', label: 'Viewing' },
  { value: 'task', label: 'Task' },
  { value: 'property', label: 'Property' },
  { value: 'contact', label: 'Contact' },
])
