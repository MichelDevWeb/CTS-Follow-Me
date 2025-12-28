import { pgTable, uuid, text, timestamp, jsonb, boolean, doublePrecision, integer } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// User preferences type
export type UserPreferences = {
  avoidTolls: boolean;
  avoidHighways: boolean;
  preferredRouteType: 'fastest' | 'shortest' | 'safest';
  darkMode: boolean;
  units: 'metric' | 'imperial';
};

// Users table
export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  phone: text('phone'),
  preferences: jsonb('preferences').$type<UserPreferences>().default({
    avoidTolls: false,
    avoidHighways: false,
    preferredRouteType: 'fastest',
    darkMode: true,
    units: 'metric',
  }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Location type for routes
export type LocationData = {
  lat: number;
  lng: number;
  address: string;
  placeId?: string;
  name?: string;
};

// Routes table
export const routes = pgTable('routes', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id).notNull(),
  name: text('name'),
  startLocation: jsonb('start_location').$type<LocationData>().notNull(),
  endLocation: jsonb('end_location').$type<LocationData>().notNull(),
  waypoints: jsonb('waypoints').$type<LocationData[]>().default([]),
  routeType: text('route_type').$type<'fastest' | 'shortest' | 'safest'>().default('fastest'),
  distance: integer('distance'), // meters
  duration: integer('duration'), // seconds
  polyline: text('polyline'),
  isFavorite: boolean('is_favorite').default(false),
  usageCount: integer('usage_count').default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  lastUsedAt: timestamp('last_used_at'),
});

// Incidents table
export const incidents = pgTable('incidents', {
  id: uuid('id').primaryKey().defaultRandom(),
  type: text('type').$type<'accident' | 'closure' | 'hazard' | 'construction'>().notNull(),
  severity: text('severity').$type<'minor' | 'moderate' | 'major' | 'severe'>().notNull(),
  lat: doublePrecision('lat').notNull(),
  lng: doublePrecision('lng').notNull(),
  title: text('title').notNull(),
  description: text('description'),
  affectedRoads: jsonb('affected_roads').$type<string[]>().default([]),
  isActive: boolean('is_active').default(true),
  reportedBy: uuid('reported_by').references(() => users.id),
  verifiedCount: integer('verified_count').default(0),
  reportedAt: timestamp('reported_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  expiresAt: timestamp('expires_at'),
});

// Traffic predictions table
export const trafficPredictions = pgTable('traffic_predictions', {
  id: uuid('id').primaryKey().defaultRandom(),
  areaId: text('area_id').notNull(),
  predictedFlow: integer('predicted_flow').notNull(), // vehicles per hour
  confidence: doublePrecision('confidence').notNull(),
  timestamp: timestamp('timestamp').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// User feedback table
export const userFeedback = pgTable('user_feedback', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id).notNull(),
  routeId: uuid('route_id').references(() => routes.id),
  incidentId: uuid('incident_id').references(() => incidents.id),
  feedbackType: text('feedback_type').$type<'route_accuracy' | 'traffic_accuracy' | 'incident_report' | 'general'>().notNull(),
  rating: integer('rating'), // 1-5
  comment: text('comment'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  routes: many(routes),
  incidents: many(incidents),
  feedback: many(userFeedback),
}));

export const routesRelations = relations(routes, ({ one, many }) => ({
  user: one(users, {
    fields: [routes.userId],
    references: [users.id],
  }),
  feedback: many(userFeedback),
}));

export const incidentsRelations = relations(incidents, ({ one, many }) => ({
  reporter: one(users, {
    fields: [incidents.reportedBy],
    references: [users.id],
  }),
  feedback: many(userFeedback),
}));

export const userFeedbackRelations = relations(userFeedback, ({ one }) => ({
  user: one(users, {
    fields: [userFeedback.userId],
    references: [users.id],
  }),
  route: one(routes, {
    fields: [userFeedback.routeId],
    references: [routes.id],
  }),
  incident: one(incidents, {
    fields: [userFeedback.incidentId],
    references: [incidents.id],
  }),
}));

