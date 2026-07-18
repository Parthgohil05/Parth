// Data-layer facade. Screens import from here.
// Uses the real Supabase backend, or an in-memory demo backend when VITE_DEMO=1
// (so the whole app can be previewed with sample data before Supabase is set up).
import * as real from './api.impl.js'
import * as demo from './demo.js'

const impl = import.meta.env.VITE_DEMO === '1' ? demo : real

export const getPricingDefaults = (...a) => impl.getPricingDefaults(...a)
export const updatePricingDefault = (...a) => impl.updatePricingDefault(...a)
export const listDailyPrices = (...a) => impl.listDailyPrices(...a)
export const upsertDailyPrice = (...a) => impl.upsertDailyPrice(...a)
export const deleteDailyPrice = (...a) => impl.deleteDailyPrice(...a)
export const getEffectivePrice = (...a) => impl.getEffectivePrice(...a)
export const getSummaryRange = (...a) => impl.getSummaryRange(...a)
export const getDailySummary = (...a) => impl.getDailySummary(...a)
export const get7DayRevenue = (...a) => impl.get7DayRevenue(...a)
export const getWeeklyRevenue = (...a) => impl.getWeeklyRevenue(...a)
export const getRecentEntries = (...a) => impl.getRecentEntries(...a)
export const listEntries = (...a) => impl.listEntries(...a)
export const getEntry = (...a) => impl.getEntry(...a)
export const createEntry = (...a) => impl.createEntry(...a)
export const updateEntry = (...a) => impl.updateEntry(...a)
export const voidEntry = (...a) => impl.voidEntry(...a)
export const unvoidEntry = (...a) => impl.unvoidEntry(...a)
