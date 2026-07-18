import DashboardPage from './pages/DashboardPage.jsx'
import RecordsPage from './pages/RecordsPage.jsx'
import EntryFormPage from './pages/EntryFormPage.jsx'
import PricingPage from './pages/PricingPage.jsx'
import SettingsPage from './pages/SettingsPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'

export default [
  { path: '/', component: DashboardPage },
  { path: '/records/', component: RecordsPage },
  { path: '/add/', component: EntryFormPage },
  // Add with a preselected vehicle type (from the dashboard quick actions).
  { path: '/add/:vehicle/', component: EntryFormPage },
  // Edit reuses the same form page; pushed inside a view's stack.
  { path: '/entry/:id/edit/', component: EntryFormPage },
  { path: '/pricing/', component: PricingPage },
  { path: '/settings/', component: SettingsPage },
  { path: '(.*)', component: NotFoundPage },
]
